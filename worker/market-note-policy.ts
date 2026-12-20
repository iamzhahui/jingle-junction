// Server only. Keep in sync for the public site and dedicated WeChat Worker.
// A narrow baseline for this public game board, not a general political-content classifier.
const blockedCjk = [
  "操你妈", "操你媽", "草泥马", "草泥馬", "傻逼", "傻比", "煞笔", "煞筆", "妈卖批", "媽賣批", "婊子",
  "推翻中国政府", "推翻中國政府", "暴力颠覆国家政权", "暴力顛覆國家政權",
  "六四天安门事件", "六四天安門事件", "八九民运", "八九民運", "台独建国", "台獨建國",
  "法轮功", "法輪功", "加入恐怖组织", "加入恐怖組織",
];
const blockedLatin = [
  "fuck", "fucker", "fuckers", "fucking", "motherfucker", "motherfuckers", "motherfucking",
  "shit", "shitty", "bullshit", "bitch", "bitches", "bitching", "asshole", "assholes", "cunt",
  "nigger", "niggers", "faggot", "faggots",
  "tiananmen massacre", "june fourth incident", "falun gong", "overthrow the chinese government",
];
const tokens = (value: string) => value.normalize("NFKC").toLowerCase()
  .replace(/\p{Default_Ignorable_Code_Point}/gu, "")
  .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const compact = (value: string) => tokens(value).join("");
const cjkKeys = blockedCjk.map(compact);
const latinKeys = new Set(blockedLatin.map(compact));
const baseLimit = Math.max(...[...latinKeys].map(word => word.length));
const han = /\p{Script=Han}/u;
type ExtraPolicy = { cjk: string[]; latin: Set<string>; limit: number };
let extraCache: { raw: string; policy: ExtraPolicy } | undefined;
function extraPolicy(raw?: string): ExtraPolicy | undefined {
  if (!raw) return;
  if (extraCache?.raw === raw) return extraCache.policy;
  const cjk = new Set<string>(), latin = new Set<string>();
  // Literal, one term per line. Bound work independently of note length.
  for (const line of raw.slice(0, 8192).split(/\r?\n/u).slice(0, 200)) {
    const key = compact(line);
    if (key.length < 2 || key.length > 64) continue;
    if (han.test(key)) cjk.add(key);
    else if (/^[a-z0-9]+$/u.test(key)) latin.add(key);
  }
  const policy = { cjk: [...cjk], latin, limit: Math.max(baseLimit, ...[...latin].map(word => word.length)) };
  extraCache = { raw, policy };
  return policy;
}

// Checking a compact window between lexical boundaries catches spaced or
// punctuated profanity, but doesn't match substrings of ordinary words.
export function rejectsMarketNoteField(value: string, extraTerms?: string) {
  const extra = extraPolicy(extraTerms);
  const words = tokens(value);
  const joined = words.join("");
  if (cjkKeys.some(key => joined.includes(key)) || extra?.cjk.some(key => joined.includes(key))) return true;
  // Separate Latin runs at script changes, e.g. a Latin slur adjacent to Chinese.
  const runs = value.normalize("NFKC").toLowerCase().replace(/\p{Default_Ignorable_Code_Point}/gu, "")
    .match(/[a-z0-9\p{M}]+/gu) ?? [];
  for (let start = 0; start < runs.length; start++) {
    let candidate = "";
    for (let end = start; end < runs.length; end++) {
      candidate += runs[end];
      if (candidate.length > (extra?.limit ?? baseLimit)) break;
      if (latinKeys.has(candidate) || extra?.latin.has(candidate)) return true;
    }
  }
  return false;
}
