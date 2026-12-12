import { Buffer } from "node:buffer";

type User = { id: string; name: string; admin: boolean };
type FileRow = { id: string; name: string; mime: string; size: number; created_at: string };
type Chunk = { part: number; data: string };

const endpoint = "/api/v1/platform-feedback/attachments";
const idPattern = /^ima_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const maxBytes = 20 * 1024 * 1024;
// D1 transports binary parameters as arrays of JSON numbers. Base64 keeps each
// persisted row at 1 MiB or less and limits the transient memory of each call.
const chunkBytes = 768 * 1024;
const batchSize = 3;
const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

class FileError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const initialized = new WeakSet<D1Database>();
async function ensureStorage(db: D1Database) {
  if (initialized.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ticket_files (
      id TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, name TEXT NOT NULL,
      mime TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL,
      ready INTEGER NOT NULL DEFAULT 0 CHECK (ready IN (0,1)))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ticket_file_parts (
      file_id TEXT NOT NULL REFERENCES ticket_files(id) ON DELETE CASCADE,
      part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (file_id,part))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ticket_file_claims (
      file_id TEXT PRIMARY KEY NOT NULL REFERENCES ticket_files(id) ON DELETE CASCADE,
      issue_id TEXT NOT NULL)`),
  ]);
  initialized.add(db);
}

function metadata(row: FileRow) {
  return {
    id: row.id, name: row.name, mediaType: row.mime, size: row.size,
    image: row.mime.startsWith("image/"), url: `${endpoint}/${row.id}/content`,
    createdAt: row.created_at,
  };
}

function checkedIds(ids: string[]) {
  if (!Array.isArray(ids) || ids.length > 20 || ids.some(id => typeof id !== "string" || !idPattern.test(id))) {
    throw new FileError(400, "INVALID_ID", "无效的工单附件编号或数量");
  }
  return [...new Set(ids)];
}

// Stage 1 only prepares metadata. New targets, screenshots and comment files
// are published by the final INSERT in the same D1 batch as the issue change.
export async function claimAttachments(db: D1Database, user: User, ids: string[]) {
  const unique = checkedIds(ids);
  if (!unique.length) return [];
  await ensureStorage(db);
  const { results } = await db.prepare(`SELECT id,name,mime,size,created_at
    FROM ticket_files f WHERE id IN (SELECT value FROM json_each(?))
      AND ready=1 AND (owner_id=? OR ?=1)
      AND NOT EXISTS (SELECT 1 FROM ticket_file_claims c WHERE c.file_id=f.id)`)
    .bind(JSON.stringify(unique), user.id, Number(user.admin)).all<FileRow>();
  const files = new Map(results.map(row => [row.id, metadata(row)]));
  return unique.map(id => {
    const file = files.get(id);
    if (!file) throw new FileError(409, "ATTACHMENT_UNAVAILABLE", "附件不可用，请重新上传");
    return file;
  });
}

export function claimStatement(db: D1Database, user: User, ids: string[], issueId: string, revision: string) {
  const unique = checkedIds(ids);
  if (!unique.length) return db.prepare("SELECT 1");
  // A stale CAS matches no revision. A concurrent claim violates the unique
  // key, and a missing or foreign file violates NOT NULL. Both roll back the
  // entire D1 batch, including the write to the issue document.
  return db.prepare(`INSERT INTO ticket_file_claims(file_id,issue_id)
    SELECT (SELECT id FROM ticket_files WHERE id=item.value AND ready=1 AND (owner_id=? OR ?=1)), ?
      FROM json_each(?) AS item
      WHERE EXISTS (SELECT 1 FROM ticket_issues WHERE id=? AND revision=?)`)
    .bind(user.id, Number(user.admin), issueId, JSON.stringify(unique), issueId, revision);
}

const tooLarge = () => new FileError(413, "FILE_TOO_LARGE", "附件超过 20 MB 上限");
const unsupported = () => new FileError(415, "UNSUPPORTED_TYPE", "请上传有效的 PNG、JPEG、WebP、GIF 或 PDF 文件");
const empty = () => new FileError(400, "INVALID_INPUT", "附件内容为空");

async function readLimited(req: Request, limit: number) {
  const length = Number(req.headers.get("content-length"));
  if (length > limit) throw tooLarge();
  if (!req.body) throw empty();
  const reader = req.body.getReader();
  let bytes = Buffer.alloc(Number.isSafeInteger(length) && length > 0 ? length : 65536);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > limit) {
        await reader.cancel();
        throw tooLarge();
      }
      if (size + value.byteLength > bytes.length) {
        const next = Buffer.alloc(Math.min(limit, Math.max(size + value.byteLength, bytes.length * 2)));
        next.set(bytes);
        bytes = next;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  if (!size) throw empty();
  return bytes.subarray(0, size);
}

function detect(bytes: Buffer) {
  const prefix = bytes.toString("latin1", 0, 16);
  if (bytes.length >= 45 && prefix.startsWith("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR")
      && bytes.toString("latin1", bytes.length-8, bytes.length-4) === "IEND") return "image/png";
  if (bytes.length >= 12 && bytes.readUIntBE(0, 3) === 0xffd8ff && bytes.readUInt16BE(bytes.length-2) === 0xffd9) return "image/jpeg";
  if (bytes.length >= 20 && prefix.startsWith("RIFF") && prefix.slice(8,15) === "WEBPVP8"
      && " XL".includes(prefix[15]) && bytes.readUInt32LE(4)+8 === bytes.length) return "image/webp";
  if (bytes.length >= 14 && /^GIF8[79]a/.test(prefix) && bytes.at(-1) === 0x3b) return "image/gif";
  if (/^%PDF-[12][.][0-9]/.test(prefix) && /%%EOF\s*$/.test(bytes.toString("latin1", Math.max(0,bytes.length-1024)))) return "application/pdf";
  throw unsupported();
}

function cleanName(raw: string, mime: string) {
  const ext = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
  const base = (raw.split(/[\\/]/).pop() || "").normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}"<>:|?*]/gu, "_").trim();
  const stem = base.replace(/\.[^.]*$/, "").replace(/^\.+|[. ]+$/g, "");
  return (Array.from(stem).slice(0, 165).join("") || "attachment") + "." + ext;
}

async function readUpload(req: Request, url: URL) {
  const headerType = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  let declared = url.searchParams.get("type") || headerType;
  let name = url.searchParams.get("name") || "";
  let bytes: Buffer;
  if (headerType === "application/json") {
    const encoded = await readLimited(req, Math.ceil(maxBytes / 3) * 4 + 8192);
    let payload;
    try {
      payload = JSON.parse(encoded.toString("utf8"));
    } catch {
      throw new FileError(400, "INVALID_JSON", "附件数据格式错误");
    }
    const data = payload?.contentBase64;
    if (typeof data !== "string" || data.length % 4 !== 0 || !/^[a-zA-Z0-9+/]*={0,2}$/.test(data)) {
      throw new FileError(400, "INVALID_BASE64", "附件 Base64 解码失败");
    }
    name = typeof payload.fileName === "string" ? payload.fileName : "";
    declared = typeof payload.mediaType === "string" ? payload.mediaType : "";
    bytes = Buffer.from(data, "base64");
  } else {
    bytes = await readLimited(req, maxBytes);
  }
  if (bytes.length === 0) throw empty();
  if (bytes.length > maxBytes) throw tooLarge();
  const mime = detect(bytes);
  const type = declared.split(";")[0].trim().toLowerCase();
  if (type && type !== "application/octet-stream" && type !== mime) throw unsupported();
  return { name: cleanName(name, mime), bytes, mime };
}

async function save(req: Request, url: URL, db: D1Database, user: User) {
  const { name, bytes, mime } = await readUpload(req, url);
  const id = "ima_" + crypto.randomUUID();
  const created_at = new Date().toISOString();
  const row = { id, name, mime, size: bytes.length, created_at };
  await ensureStorage(db);
  await db.prepare(`INSERT INTO ticket_files (id,owner_id,name,mime,size,created_at)
    VALUES (?,?,?,?,?,?)`).bind(id,user.id,name,mime,bytes.length,created_at).run();
  try {
    const parts = Math.ceil(bytes.length / chunkBytes);
    for (let i=0; i<parts; i+=batchSize) {
      const writes: D1PreparedStatement[] = [];
      for (let j=i; j<Math.min(i+batchSize,parts); j++) {
        writes.push(db.prepare("INSERT INTO ticket_file_parts (file_id,part,data) VALUES (?,?,?)")
          .bind(id, j, bytes.toString("base64", j*chunkBytes, (j+1)*chunkBytes)));
      }
      if (i + batchSize >= parts) writes.push(db.prepare("UPDATE ticket_files SET ready=1 WHERE id=?").bind(id));
      await db.batch(writes);
    }
  } catch (error) {
    await db.prepare("DELETE FROM ticket_files WHERE id=? AND ready=0").bind(id).run().catch(() => {});
    throw error;
  }
  return Response.json({ protocolVersion: 1, file: metadata(row) }, { status: 201, headers: noStore });
}

const missing = () => new FileError(404, "NOT_FOUND", "附件不存在");

async function download(request: Request, url: URL, db: D1Database, user: User, id: string) {
  if (!idPattern.test(id)) throw missing();
  await ensureStorage(db);
  const file = await db.prepare(`SELECT f.id,f.owner_id,f.name,f.mime,f.size,f.created_at,c.issue_id
    FROM ticket_files f LEFT JOIN ticket_file_claims c ON c.file_id=f.id
    WHERE f.id=? AND f.ready=1`)
    .bind(id).first<FileRow & { owner_id: string; issue_id: string | null }>();
  if (!file) throw missing();
  if (file.issue_id !== null) {
    // A deleted issue or removed comment no longer grants read access.
    const referenced = await db.prepare(`SELECT 1 FROM ticket_issues i
      WHERE i.id=? AND EXISTS (SELECT 1 FROM json_each(i.doc,'$.fileIds') f WHERE f.value=?)`)
      .bind(file.issue_id, id).first();
    if (!referenced) throw missing();
  } else if (file.owner_id !== user.id && !user.admin) {
    throw missing();
  }

  const inline = file.mime.startsWith("image/") && url.searchParams.get("download") !== "1";
  const encoded = encodeURIComponent(file.name).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16));
  const headers = {
    ...noStore,
    "Content-Length": String(file.size),
    "Content-Type": inline ? file.mime : "application/octet-stream",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encoded}`,
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Referrer-Policy": "no-referrer",
  };
  if (request.method === "HEAD") return new Response(null, { headers });

  let part = 0;
  const count = Math.ceil(file.size/chunkBytes);
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { results } = await db.prepare(`SELECT part,data FROM ticket_file_parts
        WHERE file_id=? AND part>=? ORDER BY part LIMIT ?`).bind(id,part,batchSize).all<Chunk>();
      if (!results.length) throw missing();
      for (const row of results) {
        const bytes = Buffer.from(row.data, "base64");
        if (row.part !== part || bytes.length !== Math.min(chunkBytes,file.size-part*chunkBytes)) throw missing();
        controller.enqueue(bytes);
        part++;
      }
      if (part === count) controller.close();
    },
  });
  return new Response(stream, { headers });
}

export async function handleTicketFiles(request: Request, db: D1Database, user: User): Promise<Response> {
  const url = new URL(request.url);
  try {
    if (!user?.id) throw new FileError(401,"UNAUTHENTICATED","请先登录");
    if (url.pathname === endpoint && request.method === "POST") return await save(request,url,db,user);
    const match = /^\/api\/v1\/platform-feedback\/attachments\/([^/]+)\/content$/.exec(url.pathname);
    if (match && (request.method === "GET" || request.method === "HEAD")) {
      return await download(request,url,db,user,match[1]);
    }
    if (!match && url.pathname !== endpoint) throw missing();
    throw new FileError(405, "METHOD_NOT_ALLOWED", "不支持该操作");
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    return Response.json({code:error.code, message:error.message}, {status:error.status,headers:noStore});
  }
}
