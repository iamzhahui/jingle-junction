#!/usr/bin/env python3
"""Local SQLite review server for Jingle Junction. Keep on loopback."""
from __future__ import annotations

import argparse
from contextlib import contextmanager, closing
from collections.abc import Iterator
import base64
import datetime
import gzip
import hashlib
import json
import mimetypes
import os
import re
import shutil
import sqlite3
import threading
import uuid
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from socketserver import ThreadingMixIn, UnixStreamServer
from typing import Any
from urllib.parse import parse_qs, quote, unquote, urlsplit

ROOT = Path(__file__).resolve().parent
PLUGIN_DIR = ROOT.parent / "public" / "__m0-ticket"
BOARD_DIR = ROOT / "board"

MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024
MAX_JSON_BYTES = 28 * 1024 * 1024
MAX_TITLE_LEN = 120
MAX_DESC_LEN = 8000
MAX_COMMENT_LEN = 8000

VALID_STATUSES = {"open", "closed"}
VALID_STAGES = {"unclaimed", "repairing", "planned", "closed"}
STAGE_ALIASES = {"in_progress": "repairing"}
VALID_CLAIM_INTENTS = {"handle", "evaluate"}
VALID_CATEGORIES = {"bug", "feature", "suggestion", "question", "plan", "other"}
VALID_URGENCIES = {"normal", "urgent"}
VALID_IMPORTANCES = {"normal", "important"}
VALID_MODULES = {'overview', 'n6', 'n1', 'other', 'n4', 'n8', 'n5'}


STAGE_LABELS = {
    "unclaimed": "待认领",
    "repairing": "正在修复",
    "planned": "未来计划",
    "closed": "已关闭",
}
CATEGORY_LABELS = {
    "bug": "缺陷",
    "feature": "新功能",
    "suggestion": "体验建议",
    "question": "疑问确认",
    "plan": "未来计划",
    "other": "其他",
}
MODULE_LABELS = {
    "overview": "总览",
    "n1": "角色与动作",
    "n5": "建筑与摊位",
    "n4": "游乐设施",
    "n6": "光影与场景",
    "n8": "聊天与互动",
    "other": "其他"
}
URGENCY_LABELS = {"normal": "普通", "urgent": "紧急"}
IMPORTANCE_LABELS = {"normal": "普通", "important": "重要"}

DEFAULT_PEOPLE = []

ALLOWED_MEDIA_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "image/svg+xml",
    "application/pdf",
    "text/plain",
    "text/html",
    "text/markdown",
    "text/csv",
    "application/json",
    "application/zip",
    "application/x-zip-compressed",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/octet-stream",
}

WIDGET_VERSION = "20261203-m0-v21"
INJECT_SNIPPET = (
    "\n<!-- m0-ticket-widget -->\n"
    f'<link rel="stylesheet" href="/__m0-ticket/widget.css?v={WIDGET_VERSION}">\n'
    f'<script src="/__m0-ticket/widget.js?v={WIDGET_VERSION}" defer></script>\n'
)

PAGE_COMMENTS_RE = re.compile(r"<!-- page-comments-begin -->[\s\S]*?<!-- page-comments-end -->")
CONTENTEDITABLE_RE = re.compile(r'\scontenteditable="true"', re.IGNORECASE)
DATA_EDIT_RE = re.compile(r'\sdata-edit="[^"]*"', re.IGNORECASE)
MENTION_RE = re.compile(r"@([\u4e00-\u9fffA-Za-z0-9._-]{1,32})")


def now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")


def clean_filename(name: str) -> str:
    base = Path(name or "attachment.bin").name
    cleaned = re.sub(r"[\r\n\t\\/\x00-\x1f]", "_", base).strip()
    return (cleaned or "attachment.bin")[:180]


def detect_media_type(name: str, declared: str | None) -> str:
    candidate = (declared or "").split(";")[0].strip().lower()
    if candidate in ALLOWED_MEDIA_TYPES:
        return candidate
    guessed, _ = mimetypes.guess_type(name)
    if guessed and guessed.lower() in ALLOWED_MEDIA_TYPES:
        return guessed.lower()
    return "application/octet-stream"


def make_auto_title(description: str, targets: list[dict[str, Any]]) -> str:
    first_line = next((line.strip() for line in description.splitlines() if line.strip()), "")
    if first_line:
        return first_line[:60]
    for t in targets:
        comment = str(t.get("comment") or "").strip()
        if comment:
            return comment[:60]
    for t in targets:
        text = str(t.get("text") or "").strip()
        if text:
            return f"关于「{text[:30]}」的修改建议"
    return "评审修订建议"


def normalize_stage(raw: str | None) -> str:
    val = str(raw or "").strip()
    val = STAGE_ALIASES.get(val, val)
    return val if val in VALID_STAGES else ""


def derive_stage(status: str, stage: str | None, category: str, assignee: str) -> str:
    if status == "closed":
        return "closed"
    norm = normalize_stage(stage)
    if norm and norm != "closed":
        return norm
    if category == "plan":
        return "planned"
    return "repairing" if (assignee or "").strip() else "unclaimed"


def extract_mentions(text: str, explicit: list[str] | None = None) -> list[str]:
    found: list[str] = []
    if explicit:
        for item in explicit:
            name = str(item or "").strip().lstrip("@")[:64]
            if name and name not in found:
                found.append(name)
    for match in MENTION_RE.finditer(text or ""):
        name = match.group(1).strip()[:64]
        if name and name not in found:
            found.append(name)
    return found[:30]


def clean_name_list(raw: Any, limit: int = 30) -> list[str]:
    if not isinstance(raw, list):
        return []
    out: list[str] = []
    for item in raw:
        name = str(item or "").strip()[:64]
        if name and name not in out:
            out.append(name)
        if len(out) >= limit:
            break
    return out


def default_follow_up() -> dict[str, Any]:
    return {
        "revision": 0,
        "reminders": {},
        "observation": None,
        "evolution": None,
    }


def parse_follow_up(raw_json: str | None) -> dict[str, Any]:
    try:
        data = json.loads(raw_json or "{}")
    except Exception:
        data = {}
    if not isinstance(data, dict):
        data = {}
    return {
        "revision": int(data.get("revision") or 0),
        "reminders": data.get("reminders") if isinstance(data.get("reminders"), dict) else {},
        "observation": data.get("observation") if isinstance(data.get("observation"), dict) else None,
        "evolution": data.get("evolution") if isinstance(data.get("evolution"), dict) else None,
    }


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


class TicketStore:
    def __init__(self, data_dir: Path):
        self.data_dir = data_dir
        self.uploads_dir = data_dir / "uploads"
        self.backups_dir = data_dir / "backups"
        self.db_path = data_dir / "tickets.sqlite3"
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        self.backups_dir.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._backup_lock = threading.Lock()
        self._init_db()

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, timeout=25)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=25000")
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self.connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS improvement_issues (
                    id TEXT PRIMARY KEY,
                    number INTEGER NOT NULL UNIQUE,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'open',
                    stage TEXT NOT NULL DEFAULT 'unclaimed',
                    claim_intent TEXT NOT NULL DEFAULT 'handle',
                    category TEXT NOT NULL DEFAULT 'suggestion',
                    urgency TEXT NOT NULL DEFAULT 'normal',
                    importance TEXT NOT NULL DEFAULT 'normal',
                    module TEXT NOT NULL DEFAULT 'other',
                    author_name TEXT NOT NULL DEFAULT '访客',
                    author_account TEXT NOT NULL DEFAULT '',
                    assignee_name TEXT NOT NULL DEFAULT '',
                    stakeholders_json TEXT NOT NULL DEFAULT '[]',
                    watchers_json TEXT NOT NULL DEFAULT '[]',
                    follow_up_json TEXT NOT NULL DEFAULT '{}',
                    targets_json TEXT NOT NULL DEFAULT '[]',
                    attachments_json TEXT NOT NULL DEFAULT '[]',
                    page_url TEXT NOT NULL DEFAULT '/',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    claimed_at TEXT,
                    closed_at TEXT
                );

                CREATE TABLE IF NOT EXISTS improvement_comments (
                    id TEXT PRIMARY KEY,
                    issue_id TEXT NOT NULL REFERENCES improvement_issues(id) ON DELETE CASCADE,
                    author_name TEXT NOT NULL DEFAULT '访客',
                    author_account TEXT NOT NULL DEFAULT '',
                    body TEXT NOT NULL DEFAULT '',
                    reply_to_id TEXT,
                    mentions_json TEXT NOT NULL DEFAULT '[]',
                    attachments_json TEXT NOT NULL DEFAULT '[]',
                    created_at TEXT NOT NULL,
                    edited_at TEXT
                );

                CREATE TABLE IF NOT EXISTS improvement_reactions (
                    id TEXT PRIMARY KEY,
                    target_type TEXT NOT NULL,
                    target_id TEXT NOT NULL,
                    emoji TEXT NOT NULL,
                    author_name TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    UNIQUE(target_type, target_id, emoji, author_name)
                );

                CREATE TABLE IF NOT EXISTS improvement_attachments (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    media_type TEXT NOT NULL,
                    size INTEGER NOT NULL,
                    sha256 TEXT NOT NULL,
                    stored_name TEXT NOT NULL,
                    is_image INTEGER NOT NULL DEFAULT 0,
                    author_name TEXT NOT NULL DEFAULT '访客',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS improvement_activity (
                    id TEXT PRIMARY KEY,
                    issue_id TEXT NOT NULL REFERENCES improvement_issues(id) ON DELETE CASCADE,
                    actor_name TEXT NOT NULL,
                    action TEXT NOT NULL,
                    detail_json TEXT NOT NULL DEFAULT '{}',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS improvement_notifications (
                    id TEXT PRIMARY KEY,
                    recipient_name TEXT NOT NULL,
                    actor_name TEXT NOT NULL,
                    issue_id TEXT NOT NULL REFERENCES improvement_issues(id) ON DELETE CASCADE,
                    issue_number INTEGER NOT NULL,
                    issue_title TEXT NOT NULL,
                    comment_id TEXT,
                    kind TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    is_read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_issues_status_updated
                    ON improvement_issues(status, updated_at DESC);
                CREATE INDEX IF NOT EXISTS idx_comments_issue
                    ON improvement_comments(issue_id, created_at ASC);
                CREATE INDEX IF NOT EXISTS idx_reactions_target
                    ON improvement_reactions(target_type, target_id);
                CREATE INDEX IF NOT EXISTS idx_activity_issue
                    ON improvement_activity(issue_id, created_at ASC);
                CREATE INDEX IF NOT EXISTS idx_notifications_recipient
                    ON improvement_notifications(recipient_name, is_read, created_at DESC);
                """
            )
            issue_cols = {r[1] for r in conn.execute("PRAGMA table_info(improvement_issues)")}
            migrations_issues = [
                ("author_account", "TEXT NOT NULL DEFAULT ''"),
                ("stage", "TEXT NOT NULL DEFAULT ''"),
                ("claim_intent", "TEXT NOT NULL DEFAULT 'handle'"),
                ("importance", "TEXT NOT NULL DEFAULT 'normal'"),
                ("stakeholders_json", "TEXT NOT NULL DEFAULT '[]'"),
                ("watchers_json", "TEXT NOT NULL DEFAULT '[]'"),
                ("follow_up_json", "TEXT NOT NULL DEFAULT '{}'"),
                ("claimed_at", "TEXT"),
            ]
            for col, ddl in migrations_issues:
                if col not in issue_cols:
                    conn.execute(f"ALTER TABLE improvement_issues ADD COLUMN {col} {ddl}")

            # Backfill empty stage for legacy rows
            legacy_rows = conn.execute(
                "SELECT id, status, stage, category, assignee_name FROM improvement_issues WHERE stage = '' OR stage IS NULL"
            ).fetchall()
            for lr in legacy_rows:
                st = derive_stage(lr["status"], lr["stage"], lr["category"], lr["assignee_name"])
                conn.execute("UPDATE improvement_issues SET stage=? WHERE id=?", (st, lr["id"]))

            comment_cols = {r[1] for r in conn.execute("PRAGMA table_info(improvement_comments)")}
            migrations_comments = [
                ("author_account", "TEXT NOT NULL DEFAULT ''"),
                ("reply_to_id", "TEXT"),
                ("mentions_json", "TEXT NOT NULL DEFAULT '[]'"),
                ("edited_at", "TEXT"),
            ]
            for col, ddl in migrations_comments:
                if col not in comment_cols:
                    conn.execute(f"ALTER TABLE improvement_comments ADD COLUMN {col} {ddl}")

            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_issues_stage_updated ON improvement_issues(stage, updated_at DESC)"
            )
        try:
            os.chmod(self.db_path, 0o600)
        except OSError:
            pass

    def backup_snapshot(self) -> None:
        def _run() -> None:
            if not self._backup_lock.acquire(blocking=False):
                return
            try:
                tmp = self.backups_dir / "latest.tmp"
                dest = self.backups_dir / "latest.sqlite3"
                with self.connect() as src, closing(sqlite3.connect(tmp)) as dst:
                    src.backup(dst)
                os.replace(tmp, dest)
                day_file = self.backups_dir / f"{datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')}.sqlite3"
                if not day_file.exists():
                    shutil.copyfile(dest, day_file)
            except Exception:
                pass
            finally:
                self._backup_lock.release()

        threading.Thread(target=_run, daemon=True).start()

    def _emit_notification(
        self,
        conn: sqlite3.Connection,
        recipient: str,
        actor: str,
        issue_id: str,
        issue_number: int,
        issue_title: str,
        kind: str,
        summary: str,
        ts: str,
        comment_id: str | None = None,
    ) -> None:
        rec = (recipient or "").strip()
        act = (actor or "").strip()
        if not rec or rec == act or rec in ("访客", "系统"):
            return
        conn.execute(
            """
            INSERT INTO improvement_notifications(
                id, recipient_name, actor_name, issue_id, issue_number, issue_title,
                comment_id, kind, summary, is_read, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,0,?)
            """,
            (
                f"imn_{uuid.uuid4()}",
                rec,
                act or "成员",
                issue_id,
                issue_number,
                issue_title[:MAX_TITLE_LEN],
                comment_id,
                kind,
                summary[:240],
                ts,
            ),
        )

    def _attachment_meta_map(self, conn: sqlite3.Connection, ids: list[str]) -> dict[str, dict[str, Any]]:
        unique = [aid for aid in dict.fromkeys(ids) if aid]
        if not unique:
            return {}
        placeholders = ",".join("?" for _ in unique)
        rows = conn.execute(
            f"SELECT id, name, media_type, size, is_image, created_at FROM improvement_attachments WHERE id IN ({placeholders})",
            unique,
        ).fetchall()
        result: dict[str, dict[str, Any]] = {}
        for r in rows:
            result[r["id"]] = {
                "id": r["id"],
                "name": r["name"],
                "mediaType": r["media_type"],
                "size": r["size"],
                "image": bool(r["is_image"]),
                "url": f"/api/v1/platform-feedback/attachments/{r['id']}/content",
                "createdAt": r["created_at"],
            }
        return result

    def _reactions_for(self, conn: sqlite3.Connection, target_type: str, target_id: str) -> list[dict[str, Any]]:
        rows = conn.execute(
            "SELECT emoji, author_name FROM improvement_reactions WHERE target_type=? AND target_id=? ORDER BY created_at ASC",
            (target_type, target_id),
        ).fetchall()
        grouped: dict[str, list[str]] = {}
        for r in rows:
            grouped.setdefault(r["emoji"], []).append(r["author_name"])
        return [{"emoji": emoji, "count": len(users), "users": users} for emoji, users in grouped.items()]

    def _collect_people(self, conn: sqlite3.Connection) -> list[str]:
        people_rows = conn.execute(
            """
            SELECT DISTINCT name FROM (
                SELECT author_name AS name FROM improvement_issues
                UNION SELECT assignee_name AS name FROM improvement_issues
                UNION SELECT author_name AS name FROM improvement_comments
                UNION SELECT recipient_name AS name FROM improvement_notifications
            ) AS names WHERE TRIM(name) != '' AND name != '访客'
            """
        ).fetchall()
        return list(dict.fromkeys([*DEFAULT_PEOPLE, *[r["name"] for r in people_rows]]))

    def get_directory(self) -> dict[str, Any]:
        with self.connect() as conn:
            people = self._collect_people(conn)
        return {"people": people}

    def _format_issue_summary(
        self,
        conn: sqlite3.Connection,
        row: sqlite3.Row,
        viewer: str = "",
        unread_by_issue: dict[str, int] | None = None,
    ) -> dict[str, Any]:
        comment_count = conn.execute(
            "SELECT COUNT(*) FROM improvement_comments WHERE issue_id=?",
            (row["id"],),
        ).fetchone()[0]
        targets = json.loads(row["targets_json"] or "[]")
        att_ids = json.loads(row["attachments_json"] or "[]")
        shot_ids = [t.get("screenshotId") for t in targets if t.get("screenshotId")]
        all_att_ids = list(dict.fromkeys([*shot_ids, *att_ids]))
        att_map = self._attachment_meta_map(conn, all_att_ids)
        stage = derive_stage(row["status"], row["stage"], row["category"], row["assignee_name"])
        watchers = clean_name_list(json.loads(row["watchers_json"] or "[]"))
        stakeholders = clean_name_list(json.loads(row["stakeholders_json"] or "[]"))
        return {
            "id": row["id"],
            "number": row["number"],
            "title": row["title"],
            "description": row["description"],
            "status": row["status"],
            "stage": stage,
            "claimIntent": row["claim_intent"] or "handle",
            "category": row["category"],
            "urgency": row["urgency"],
            "importance": row["importance"] or "normal",
            "module": row["module"],
            "author": row["author_name"],
            "authorAccount": row["author_account"],
            "assignee": row["assignee_name"],
            "stakeholders": stakeholders,
            "watchers": watchers,
            "isWatching": bool(viewer and (viewer in watchers or viewer in stakeholders)),
            "unreadCount": (unread_by_issue or {}).get(row["id"], 0),
            "targetCount": len(targets),
            "attachmentCount": len(att_map),
            "previewUrl": next((a["url"] for a in att_map.values() if a["image"]), None),
            "commentCount": comment_count,
            "pageUrl": row["page_url"],
            "createdAt": row["created_at"],
            "updatedAt": row["updated_at"],
            "claimedAt": row["claimed_at"],
            "closedAt": row["closed_at"],
        }

    def list_issues(
        self,
        status: str = "all",
        stage: str = "all",
        category: str = "",
        module: str = "",
        urgency: str = "",
        importance: str = "",
        assignee: str = "",
        scope: str = "",
        viewer: str = "",
        q: str = "",
    ) -> dict[str, Any]:
        with self.connect() as conn:
            all_rows = conn.execute("SELECT * FROM improvement_issues").fetchall()
            counts = {
                "all": 0,
                "open": 0,
                "closed": 0,
                "unclaimed": 0,
                "repairing": 0,
                "planned": 0,
            }
            for r in all_rows:
                st = derive_stage(r["status"], r["stage"], r["category"], r["assignee_name"])
                counts["all"] += 1
                if r["status"] == "open":
                    counts["open"] += 1
                counts[st] = counts.get(st, 0) + 1

            unread_by_issue: dict[str, int] = {}
            if viewer.strip():
                u_rows = conn.execute(
                    "SELECT issue_id, COUNT(*) AS cnt FROM improvement_notifications WHERE recipient_name=? AND is_read=0 GROUP BY issue_id",
                    (viewer.strip(),),
                ).fetchall()
                unread_by_issue = {ur["issue_id"]: ur["cnt"] for ur in u_rows}

            norm_stage = normalize_stage(stage)
            where = []
            params: list[Any] = []
            if status in VALID_STATUSES:
                where.append("status = ?")
                params.append(status)
            if norm_stage:
                where.append("stage = ?")
                params.append(norm_stage)
            if category in VALID_CATEGORIES:
                where.append("category = ?")
                params.append(category)
            if module in VALID_MODULES:
                where.append("module = ?")
                params.append(module)
            if urgency in VALID_URGENCIES:
                where.append("urgency = ?")
                params.append(urgency)
            if importance in VALID_IMPORTANCES:
                where.append("importance = ?")
                params.append(importance)
            if assignee == "__unassigned__":
                where.append("TRIM(assignee_name) = ''")
            elif assignee.strip():
                where.append("assignee_name = ?")
                params.append(assignee.strip())
            if q.strip():
                like = f"%{q.strip()}%"
                where.append(
                    "(title LIKE ? OR description LIKE ? OR author_name LIKE ? OR assignee_name LIKE ? OR CAST(number AS TEXT) = ?)"
                )
                params.extend([like, like, like, like, q.strip().lstrip("#")])

            sql = "SELECT * FROM improvement_issues"
            if where:
                sql += " WHERE " + " AND ".join(where)
            sql += (
                " ORDER BY CASE WHEN status='open' THEN 0 ELSE 1 END, "
                "CASE WHEN urgency='urgent' THEN 0 ELSE 1 END, "
                "CASE WHEN importance='important' THEN 0 ELSE 1 END, "
                "updated_at DESC, number DESC"
            )
            rows = conn.execute(sql, params).fetchall()
            items = [self._format_issue_summary(conn, r, viewer=viewer.strip(), unread_by_issue=unread_by_issue) for r in rows]

            if scope and viewer.strip():
                v = viewer.strip()
                if scope == "assigned":
                    items = [x for x in items if x["assignee"] == v]
                elif scope == "created":
                    items = [x for x in items if x["author"] == v]
                elif scope == "watching":
                    items = [x for x in items if v in x["watchers"] or v in x["stakeholders"]]

            people = self._collect_people(conn)
            return {"counts": counts, "issues": items, "people": people}

    def get_issue_detail(self, number: int, viewer: str = "") -> dict[str, Any]:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            targets = json.loads(row["targets_json"] or "[]")
            att_ids = json.loads(row["attachments_json"] or "[]")

            comment_rows = conn.execute(
                "SELECT * FROM improvement_comments WHERE issue_id=? ORDER BY created_at ASC",
                (row["id"],),
            ).fetchall()
            comment_att_ids: list[str] = []
            for cr in comment_rows:
                comment_att_ids.extend(json.loads(cr["attachments_json"] or "[]"))

            all_att_ids = [
                *[t.get("screenshotId") for t in targets if t.get("screenshotId")],
                *att_ids,
                *comment_att_ids,
            ]
            att_map = self._attachment_meta_map(conn, all_att_ids)

            enriched_targets = []
            for t in targets:
                sid = t.get("screenshotId")
                enriched_targets.append({
                    **t,
                    "screenshot": att_map.get(sid) if sid else None,
                })

            comments = []
            for cr in comment_rows:
                c_atts = [att_map[aid] for aid in json.loads(cr["attachments_json"] or "[]") if aid in att_map]
                comments.append({
                    "id": cr["id"],
                    "author": cr["author_name"],
                    "authorAccount": cr["author_account"],
                    "body": cr["body"],
                    "replyToId": cr["reply_to_id"] or None,
                    "mentions": clean_name_list(json.loads(cr["mentions_json"] or "[]")),
                    "attachments": c_atts,
                    "reactions": self._reactions_for(conn, "comment", cr["id"]),
                    "createdAt": cr["created_at"],
                    "editedAt": cr["edited_at"],
                })

            activity_rows = conn.execute(
                "SELECT * FROM improvement_activity WHERE issue_id=? ORDER BY created_at ASC",
                (row["id"],),
            ).fetchall()
            activities = [
                {
                    "id": ar["id"],
                    "actor": ar["actor_name"],
                    "action": ar["action"],
                    "detail": json.loads(ar["detail_json"] or "{}"),
                    "createdAt": ar["created_at"],
                }
                for ar in activity_rows
            ]

            stage = derive_stage(row["status"], row["stage"], row["category"], row["assignee_name"])
            watchers = clean_name_list(json.loads(row["watchers_json"] or "[]"))
            stakeholders = clean_name_list(json.loads(row["stakeholders_json"] or "[]"))
            fu = parse_follow_up(row["follow_up_json"])
            viewer_name = viewer.strip()
            follow_up_view = {
                "revision": fu["revision"],
                "personal": {
                    "following": bool(viewer_name and (viewer_name in watchers or viewer_name in stakeholders)),
                    "remindAt": fu["reminders"].get(viewer_name) if viewer_name else None,
                },
                "observation": fu["observation"],
                "evolution": fu["evolution"],
                "stakeholders": stakeholders,
            }

            return {
                "issue": {
                    "id": row["id"],
                    "number": row["number"],
                    "title": row["title"],
                    "description": row["description"],
                    "status": row["status"],
                    "stage": stage,
                    "claimIntent": row["claim_intent"] or "handle",
                    "category": row["category"],
                    "urgency": row["urgency"],
                    "importance": row["importance"] or "normal",
                    "module": row["module"],
                    "author": row["author_name"],
                    "authorAccount": row["author_account"],
                    "assignee": row["assignee_name"],
                    "stakeholders": stakeholders,
                    "watchers": watchers,
                    "isWatching": follow_up_view["personal"]["following"],
                    "followUp": follow_up_view,
                    "targets": enriched_targets,
                    "attachments": [att_map[aid] for aid in att_ids if aid in att_map],
                    "reactions": self._reactions_for(conn, "issue", row["id"]),
                    "pageUrl": row["page_url"],
                    "createdAt": row["created_at"],
                    "updatedAt": row["updated_at"],
                    "claimedAt": row["claimed_at"],
                    "closedAt": row["closed_at"],
                },
                "comments": comments,
                "activities": activities,
            }

    def create_issue(self, payload: dict[str, Any]) -> dict[str, Any]:
        description = str(payload.get("description") or "").strip()[:MAX_DESC_LEN]
        raw_targets = payload.get("targets") if isinstance(payload.get("targets"), list) else []
        targets: list[dict[str, Any]] = []
        for t in raw_targets[:10]:
            if not isinstance(t, dict):
                continue
            targets.append({
                "id": str(t.get("id") or uuid.uuid4().hex[:10]),
                "selector": str(t.get("selector") or "")[:1024],
                "tagName": str(t.get("tagName") or "")[:64],
                "text": str(t.get("text") or "")[:300],
                "role": str(t.get("role") or "")[:64],
                "comment": str(t.get("comment") or "").strip()[:2000],
                "screenshotId": str(t.get("screenshotId") or "")[:100] or None,
                "rect": t.get("rect") if isinstance(t.get("rect"), dict) else None,
            })
        attachment_ids = [
            str(x) for x in (payload.get("attachmentIds") or []) if isinstance(x, str) and x.strip()
        ][:10]

        if not description and not targets and not attachment_ids:
            raise ApiError(400, "INVALID_INPUT", "请填写问题描述，或点选组件 / 上传截图后再提交")

        raw_title_input = str(payload.get("title") or "").strip()[:MAX_TITLE_LEN]
        title = raw_title_input or make_auto_title(description, targets)

        category = str(payload.get("category") or "suggestion").strip()
        if category not in VALID_CATEGORIES:
            category = "suggestion"
        urgency = str(payload.get("urgency") or "normal").strip()
        if urgency not in VALID_URGENCIES:
            urgency = "normal"
        importance = str(payload.get("importance") or "normal").strip()
        if importance not in VALID_IMPORTANCES:
            importance = "normal"
        module = str(payload.get("module") or "other").strip()
        if module not in VALID_MODULES:
            module = "other"

        author = (str(payload.get("author") or "匿名同事").strip() or "匿名同事")[:64]
        raw_assignee = payload.get("assignee")
        assignee = (str(raw_assignee).strip()[:64]) if raw_assignee is not None else ""
        explicit_stage = normalize_stage(payload.get("stage"))
        claim_intent = str(payload.get("claimIntent") or "handle").strip()
        if claim_intent not in VALID_CLAIM_INTENTS:
            claim_intent = "handle"

        # Handle processing mode cleanly:
        # - planned => stage='planned', category='plan' (if not explicit)
        # - unclaimed => stage='unclaimed', assignee=''
        # - repairing => stage='repairing', assignee = assignee or author
        if explicit_stage == "planned":
            stage = "planned"
        elif explicit_stage == "unclaimed":
            stage = "unclaimed"
            assignee = ""
        elif explicit_stage == "repairing":
            stage = "repairing"
            if not assignee:
                assignee = author
        else:
            if category == "plan":
                stage = "planned"
            elif assignee:
                stage = "repairing"
            else:
                stage = "unclaimed"

        mentions = extract_mentions(description, payload.get("mentions"))
        stakeholders = clean_name_list([*(payload.get("stakeholders") or []), *mentions])
        watchers = clean_name_list([author, *([assignee] if assignee else []), *stakeholders])
        page_url = str(payload.get("pageUrl") or "/")[:512]

        issue_id = f"imi_{uuid.uuid4()}"
        ts = now_iso()
        claimed_at = ts if stage == "repairing" and assignee else None

        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            max_num = conn.execute("SELECT COALESCE(MAX(number), 0) FROM improvement_issues").fetchone()[0]
            number = int(max_num) + 1
            conn.execute(
                """
                INSERT INTO improvement_issues(
                    id, number, title, description, status, stage, claim_intent,
                    category, urgency, importance, module,
                    author_name, author_account, assignee_name,
                    stakeholders_json, watchers_json, follow_up_json,
                    targets_json, attachments_json, page_url,
                    created_at, updated_at, claimed_at, closed_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)
                """,
                (
                    issue_id,
                    number,
                    title,
                    description,
                    "open",
                    stage,
                    claim_intent,
                    category,
                    urgency,
                    importance,
                    module,
                    author,
                    str(payload.get("authorAccount", "")),
                    assignee,
                    json.dumps(stakeholders, ensure_ascii=False),
                    json.dumps(watchers, ensure_ascii=False),
                    json.dumps(default_follow_up(), ensure_ascii=False),
                    json.dumps(targets, ensure_ascii=False),
                    json.dumps(attachment_ids, ensure_ascii=False),
                    page_url,
                    ts,
                    ts,
                    claimed_at,
                ),
            )
            conn.execute(
                "INSERT INTO improvement_activity(id, issue_id, actor_name, action, detail_json, created_at) VALUES (?,?,?,?,?,?)",
                (
                    f"ima_{uuid.uuid4()}",
                    issue_id,
                    author,
                    "created",
                    json.dumps(
                        {"assignee": assignee, "stage": stage, "category": category, "urgency": urgency, "importance": importance},
                        ensure_ascii=False,
                    ),
                    ts,
                ),
            )

            notified: set[str] = set()
            if assignee and assignee != author:
                self._emit_notification(
                    conn,
                    recipient=assignee,
                    actor=author,
                    issue_id=issue_id,
                    issue_number=number,
                    issue_title=title,
                    kind="assign",
                    summary=f"{author} 将议题指派给了你",
                    ts=ts,
                )
                notified.add(assignee)
            for m in mentions:
                if m not in notified and m != author:
                    self._emit_notification(
                        conn,
                        recipient=m,
                        actor=author,
                        issue_id=issue_id,
                        issue_number=number,
                        issue_title=title,
                        kind="mention",
                        summary=f"{author} 在新议题中 @ 了你",
                        ts=ts,
                    )
                    notified.add(m)
            for st_user in stakeholders:
                if st_user not in notified and st_user != author:
                    self._emit_notification(
                        conn,
                        recipient=st_user,
                        actor=author,
                        issue_id=issue_id,
                        issue_number=number,
                        issue_title=title,
                        kind="status",
                        summary=f"{author} 将你添加为相关方",
                        ts=ts,
                    )
                    notified.add(st_user)

        self.backup_snapshot()
        return self.get_issue_detail(number, viewer=author)

    def update_issue(self, number: int, payload: dict[str, Any]) -> dict[str, Any]:
        actor = (str(payload.get("actor") or "访客").strip() or "访客")[:64]
        ts = now_iso()
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT * FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")

            old_stage = derive_stage(row["status"], row["stage"], row["category"], row["assignee_name"])
            old_assignee = row["assignee_name"]
            watchers = clean_name_list(json.loads(row["watchers_json"] or "[]"))
            stakeholders = clean_name_list(json.loads(row["stakeholders_json"] or "[]"))
            fu = parse_follow_up(row["follow_up_json"])

            updates: dict[str, Any] = {}
            changes: dict[str, Any] = {}
            activity_action = "updated"
            handoff_note = str(payload.get("handoffNote") or "").strip()[:500]
            if handoff_note:
                changes["handoffNote"] = handoff_note

            if "title" in payload:
                val = str(payload["title"] or "").strip()[:MAX_TITLE_LEN]
                if not val:
                    raise ApiError(400, "INVALID_INPUT", "工单标题不能为空")
                if val != row["title"]:
                    updates["title"] = val
                    changes["title"] = [row["title"], val]

            if "description" in payload:
                val = str(payload["description"] or "").strip()[:MAX_DESC_LEN]
                if val != row["description"]:
                    updates["description"] = val
                    changes["description"] = "updated"

            if "category" in payload:
                val = str(payload["category"] or "").strip()
                if val not in VALID_CATEGORIES:
                    raise ApiError(400, "INVALID_INPUT", "无效的分类")
                if val != row["category"]:
                    updates["category"] = val
                    changes["category"] = [row["category"], val]

            if "urgency" in payload:
                val = str(payload["urgency"] or "").strip()
                if val not in VALID_URGENCIES:
                    raise ApiError(400, "INVALID_INPUT", "无效的紧急程度")
                if val != row["urgency"]:
                    updates["urgency"] = val
                    changes["urgency"] = [row["urgency"], val]

            if "importance" in payload:
                val = str(payload["importance"] or "").strip()
                if val not in VALID_IMPORTANCES:
                    raise ApiError(400, "INVALID_INPUT", "无效的重要程度")
                if val != (row["importance"] or "normal"):
                    updates["importance"] = val
                    changes["importance"] = [row["importance"] or "normal", val]

            if "module" in payload:
                val = str(payload["module"] or "").strip()
                if val not in VALID_MODULES:
                    raise ApiError(400, "INVALID_INPUT", "无效的模块")
                if val != row["module"]:
                    updates["module"] = val
                    changes["module"] = [row["module"], val]

            if "claimIntent" in payload:
                val = str(payload["claimIntent"] or "").strip()
                if val in VALID_CLAIM_INTENTS and val != (row["claim_intent"] or "handle"):
                    updates["claim_intent"] = val
                    changes["claimIntent"] = [row["claim_intent"] or "handle", val]

            new_assignee = old_assignee
            if "assignee" in payload:
                val = str(payload["assignee"] or "").strip()[:64]
                if val != old_assignee:
                    updates["assignee_name"] = val
                    new_assignee = val
                    changes["assignee"] = [old_assignee, val]
                    if val and val not in watchers:
                        watchers.append(val)
                        updates["watchers_json"] = json.dumps(watchers, ensure_ascii=False)
                    if val == actor and not old_assignee:
                        activity_action = "claimed"
                    elif val:
                        activity_action = "transferred" if old_assignee else "assigned"
                    else:
                        activity_action = "unassigned"

            # Sync status <-> stage coherently
            target_stage = old_stage
            if "stage" in payload:
                val = normalize_stage(payload["stage"])
                if not val:
                    raise ApiError(400, "INVALID_INPUT", "无效的阶段值")
                target_stage = val
                if val == "closed":
                    updates["stage"] = "closed"
                    updates["status"] = "closed"
                    updates["closed_at"] = ts
                else:
                    updates["stage"] = val
                    updates["status"] = "open"
                    updates["closed_at"] = None
                    if val == "unclaimed" and "assignee" not in payload and old_assignee:
                        updates["assignee_name"] = ""
                        new_assignee = ""
                        changes["assignee"] = [old_assignee, ""]
                    elif val == "repairing":
                        if not new_assignee:
                            updates["assignee_name"] = actor
                            new_assignee = actor
                            changes["assignee"] = [old_assignee, actor]
                            if actor not in watchers:
                                watchers.append(actor)
                                updates["watchers_json"] = json.dumps(watchers, ensure_ascii=False)
                        if not row["claimed_at"]:
                            updates["claimed_at"] = ts
                if val != old_stage:
                    changes["stage"] = [old_stage, val]
            elif "status" in payload:
                val = str(payload["status"] or "").strip()
                if val not in VALID_STATUSES:
                    raise ApiError(400, "INVALID_INPUT", "无效的状态值")
                if val != row["status"]:
                    updates["status"] = val
                    updates["closed_at"] = ts if val == "closed" else None
                    changes["status"] = [row["status"], val]
                    next_st = "closed" if val == "closed" else ("repairing" if new_assignee else "unclaimed")
                    updates["stage"] = next_st
                    target_stage = next_st
                    if next_st != old_stage:
                        changes["stage"] = [old_stage, next_st]
            elif "assignee" in payload and row["status"] == "open":
                # Assigning someone to an unclaimed ticket moves it into repairing automatically
                if new_assignee and old_stage == "unclaimed":
                    updates["stage"] = "repairing"
                    updates["claimed_at"] = ts
                    target_stage = "repairing"
                    changes["stage"] = [old_stage, "repairing"]
                elif not new_assignee and old_stage == "repairing":
                    updates["stage"] = "unclaimed"
                    target_stage = "unclaimed"
                    changes["stage"] = [old_stage, "unclaimed"]

            added_stakeholders: list[str] = []
            if "stakeholders" in payload:
                next_sh = clean_name_list(payload["stakeholders"])
                if next_sh != stakeholders:
                    added_stakeholders = [p for p in next_sh if p not in stakeholders]
                    stakeholders = next_sh
                    updates["stakeholders_json"] = json.dumps(stakeholders, ensure_ascii=False)
                    for p in added_stakeholders:
                        if p not in watchers:
                            watchers.append(p)
                    updates["watchers_json"] = json.dumps(watchers, ensure_ascii=False)
                    changes["stakeholders"] = next_sh

            if "followUp" in payload and isinstance(payload["followUp"], dict):
                fu_in = payload["followUp"]
                if "remindAt" in fu_in:
                    rem = str(fu_in.get("remindAt") or "").strip()
                    if rem:
                        fu["reminders"][actor] = rem
                    else:
                        fu["reminders"].pop(actor, None)
                if "observation" in fu_in:
                    fu["observation"] = fu_in["observation"] if isinstance(fu_in["observation"], dict) else None
                if "evolution" in fu_in:
                    fu["evolution"] = fu_in["evolution"] if isinstance(fu_in["evolution"], dict) else None
                fu["revision"] = int(fu.get("revision") or 0) + 1
                updates["follow_up_json"] = json.dumps(fu, ensure_ascii=False)
                changes["followUp"] = "updated"

            if updates:
                updates["updated_at"] = ts
                cols = ", ".join(f"{k}=?" for k in updates)
                conn.execute(
                    f"UPDATE improvement_issues SET {cols} WHERE id=?",
                    [*updates.values(), row["id"]],
                )
                conn.execute(
                    "INSERT INTO improvement_activity(id, issue_id, actor_name, action, detail_json, created_at) VALUES (?,?,?,?,?,?)",
                    (
                        f"ima_{uuid.uuid4()}",
                        row["id"],
                        actor,
                        activity_action,
                        json.dumps(changes, ensure_ascii=False),
                        ts,
                    ),
                )

                # Emit notifications for assignment/transfer, stage changes, and new stakeholders
                title_now = updates.get("title", row["title"])
                notified: set[str] = set()
                if "assignee" in changes and new_assignee and new_assignee != actor:
                    note_tail = f"：{handoff_note}" if handoff_note else ""
                    verb = "转接" if old_assignee else "指派"
                    self._emit_notification(
                        conn,
                        recipient=new_assignee,
                        actor=actor,
                        issue_id=row["id"],
                        issue_number=number,
                        issue_title=title_now,
                        kind="assign",
                        summary=f"{actor} 将议题{verb}给了你{note_tail}",
                        ts=ts,
                    )
                    notified.add(new_assignee)
                for p in added_stakeholders:
                    if p not in notified and p != actor:
                        self._emit_notification(
                            conn,
                            recipient=p,
                            actor=actor,
                            issue_id=row["id"],
                            issue_number=number,
                            issue_title=title_now,
                            kind="status",
                            summary=f"{actor} 将你添加为相关方",
                            ts=ts,
                        )
                        notified.add(p)

                if "stage" in changes or "status" in changes or ("assignee" in changes and new_assignee == actor):
                    st_label = STAGE_LABELS.get(target_stage, target_stage)
                    if new_assignee == actor and old_assignee != actor:
                        summary = f"{actor} 认领了议题（{st_label}）"
                    elif target_stage == "closed":
                        summary = f"{actor} 关闭了议题"
                    elif old_stage == "closed" and target_stage != "closed":
                        summary = f"{actor} 重新打开了议题（{st_label}）"
                    else:
                        summary = f"{actor} 将阶段更新为「{st_label}」"
                    recipients = list(
                        dict.fromkeys([row["author_name"], old_assignee, new_assignee, *watchers, *stakeholders])
                    )
                    for rec in recipients:
                        if rec and rec not in notified and rec != actor:
                            self._emit_notification(
                                conn,
                                recipient=rec,
                                actor=actor,
                                issue_id=row["id"],
                                issue_number=number,
                                issue_title=title_now,
                                kind="status",
                                summary=summary,
                                ts=ts,
                            )
                            notified.add(rec)

        if updates:
            self.backup_snapshot()
        return self.get_issue_detail(number, viewer=actor)

    def toggle_watch(self, number: int, payload: dict[str, Any]) -> dict[str, Any]:
        actor = (str(payload.get("actor") or payload.get("author") or "访客").strip() or "访客")[:64]
        desired = payload.get("following")
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT id, watchers_json, stakeholders_json FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            watchers = clean_name_list(json.loads(row["watchers_json"] or "[]"))
            stakeholders = clean_name_list(json.loads(row["stakeholders_json"] or "[]"))
            currently = actor in watchers or actor in stakeholders
            next_following = (not currently) if desired is None else bool(desired)
            if next_following:
                if actor not in watchers:
                    watchers.append(actor)
            else:
                watchers = [w for w in watchers if w != actor]
                stakeholders = [s for s in stakeholders if s != actor]
            conn.execute(
                "UPDATE improvement_issues SET watchers_json=?, stakeholders_json=? WHERE id=?",
                (json.dumps(watchers, ensure_ascii=False), json.dumps(stakeholders, ensure_ascii=False), row["id"]),
            )
        self.backup_snapshot()
        return self.get_issue_detail(number, viewer=actor)

    def delete_issue(self, number: int) -> dict[str, Any]:
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT id FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            conn.execute("DELETE FROM improvement_reactions WHERE target_type='issue' AND target_id=?", (row["id"],))
            conn.execute(
                "DELETE FROM improvement_reactions WHERE target_type='comment' AND target_id IN (SELECT id FROM improvement_comments WHERE issue_id=?)",
                (row["id"],),
            )
            conn.execute("DELETE FROM improvement_issues WHERE id=?", (row["id"],))
        self.backup_snapshot()
        return {"ok": True, "deleted": number}

    def add_comment(self, number: int, payload: dict[str, Any]) -> dict[str, Any]:
        body = str(payload.get("body") or "").strip()[:MAX_COMMENT_LEN]
        attachment_ids = [
            str(x) for x in (payload.get("attachmentIds") or []) if isinstance(x, str) and x.strip()
        ][:10]
        if not body and not attachment_ids:
            raise ApiError(400, "INVALID_INPUT", "评论内容或附件不能同时为空")
        author = (str(payload.get("author") or "访客").strip() or "访客")[:64]
        reply_to_id = str(payload.get("replyToId") or "").strip() or None
        mentions = extract_mentions(body, payload.get("mentions"))
        ts = now_iso()
        comment_id = f"imc_{uuid.uuid4()}"
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute(
                "SELECT id, title, author_name, assignee_name, watchers_json, stakeholders_json FROM improvement_issues WHERE number=?",
                (number,),
            ).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")

            parent_author = ""
            if reply_to_id:
                parent_row = conn.execute(
                    "SELECT id, author_name FROM improvement_comments WHERE id=? AND issue_id=?",
                    (reply_to_id, row["id"]),
                ).fetchone()
                if not parent_row:
                    reply_to_id = None
                else:
                    parent_author = parent_row["author_name"]

            conn.execute(
                """
                INSERT INTO improvement_comments(
                    id, issue_id, author_name, author_account, body, reply_to_id,
                    mentions_json, attachments_json, created_at
                ) VALUES (?,?,?,?,?,?,?,?,?)
                """,
                (
                    comment_id,
                    row["id"],
                    author,
                    str(payload.get("authorAccount", "")),
                    body,
                    reply_to_id,
                    json.dumps(mentions, ensure_ascii=False),
                    json.dumps(attachment_ids, ensure_ascii=False),
                    ts,
                ),
            )

            watchers = clean_name_list(json.loads(row["watchers_json"] or "[]"))
            stakeholders = clean_name_list(json.loads(row["stakeholders_json"] or "[]"))
            if author not in watchers and author != "访客":
                watchers.append(author)
            for m in mentions:
                if m not in stakeholders:
                    stakeholders.append(m)
                if m not in watchers:
                    watchers.append(m)

            conn.execute(
                "UPDATE improvement_issues SET updated_at=?, watchers_json=?, stakeholders_json=? WHERE id=?",
                (ts, json.dumps(watchers, ensure_ascii=False), json.dumps(stakeholders, ensure_ascii=False), row["id"]),
            )
            conn.execute(
                "INSERT INTO improvement_activity(id, issue_id, actor_name, action, detail_json, created_at) VALUES (?,?,?,?,?,?)",
                (
                    f"ima_{uuid.uuid4()}",
                    row["id"],
                    author,
                    "commented",
                    json.dumps({"commentId": comment_id, "replyToId": reply_to_id, "mentions": mentions}, ensure_ascii=False),
                    ts,
                ),
            )

            preview = (body.replace("\n", " ").strip() or "发送了附件")[:80]
            notified: set[str] = set()
            for m in mentions:
                if m != author and m not in notified:
                    self._emit_notification(
                        conn,
                        recipient=m,
                        actor=author,
                        issue_id=row["id"],
                        issue_number=number,
                        issue_title=row["title"],
                        kind="mention",
                        summary=f"{author} @ 了你：{preview}",
                        ts=ts,
                        comment_id=comment_id,
                    )
                    notified.add(m)
            if parent_author and parent_author != author and parent_author not in notified:
                self._emit_notification(
                    conn,
                    recipient=parent_author,
                    actor=author,
                    issue_id=row["id"],
                    issue_number=number,
                    issue_title=row["title"],
                    kind="reply",
                    summary=f"{author} 回复了你的留言：{preview}",
                    ts=ts,
                    comment_id=comment_id,
                )
                notified.add(parent_author)

            others = list(dict.fromkeys([row["author_name"], row["assignee_name"], *watchers, *stakeholders]))
            for rec in others:
                if rec and rec != author and rec not in notified:
                    self._emit_notification(
                        conn,
                        recipient=rec,
                        actor=author,
                        issue_id=row["id"],
                        issue_number=number,
                        issue_title=row["title"],
                        kind="reply",
                        summary=f"{author} 留言：{preview}",
                        ts=ts,
                        comment_id=comment_id,
                    )
                    notified.add(rec)

        self.backup_snapshot()
        return self.get_issue_detail(number, viewer=author)

    def update_comment(self, number: int, comment_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        body = str(payload.get("body") or "").strip()[:MAX_COMMENT_LEN]
        if not body:
            raise ApiError(400, "INVALID_INPUT", "评论内容不能为空")
        actor = (str(payload.get("actor") or payload.get("author") or "访客").strip() or "访客")[:64]
        actor_account = str(payload.get("authorAccount") or "").strip()
        is_owner = bool(payload.get("isOwner"))
        ts = now_iso()
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            issue = conn.execute("SELECT id FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not issue:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            comment = conn.execute(
                "SELECT * FROM improvement_comments WHERE id=? AND issue_id=?",
                (comment_id, issue["id"]),
            ).fetchone()
            if not comment:
                raise ApiError(404, "NOT_FOUND", "找不到该评论")
            if not is_owner and comment["author_name"] != actor and (not actor_account or comment["author_account"] != actor_account):
                raise ApiError(403, "FORBIDDEN", "只能编辑自己发出的留言")
            mentions = extract_mentions(body, payload.get("mentions"))
            conn.execute(
                "UPDATE improvement_comments SET body=?, mentions_json=?, edited_at=? WHERE id=?",
                (body, json.dumps(mentions, ensure_ascii=False), ts, comment_id),
            )
            conn.execute("UPDATE improvement_issues SET updated_at=? WHERE id=?", (ts, issue["id"]))
        self.backup_snapshot()
        return self.get_issue_detail(number, viewer=actor)

    def delete_comment(self, number: int, comment_id: str, actor: str = "", actor_account: str = "", is_owner: bool = False) -> dict[str, Any]:
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            issue = conn.execute("SELECT id FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not issue:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            comment = conn.execute(
                "SELECT * FROM improvement_comments WHERE id=? AND issue_id=?",
                (comment_id, issue["id"]),
            ).fetchone()
            if not comment:
                raise ApiError(404, "NOT_FOUND", "找不到该评论")
            if not is_owner and actor and comment["author_name"] != actor and (not actor_account or comment["author_account"] != actor_account):
                raise ApiError(403, "FORBIDDEN", "只能删除自己发出的留言")
            conn.execute("DELETE FROM improvement_reactions WHERE target_type='comment' AND target_id=?", (comment_id,))
            conn.execute("DELETE FROM improvement_notifications WHERE comment_id=?", (comment_id,))
            conn.execute("DELETE FROM improvement_comments WHERE id=?", (comment_id,))
        self.backup_snapshot()
        return self.get_issue_detail(number, viewer=actor)

    def toggle_reaction(self, number: int, payload: dict[str, Any]) -> dict[str, Any]:
        emoji = str(payload.get("emoji") or "").strip()[:16]
        author = (str(payload.get("author") or "访客").strip() or "访客")[:64]
        comment_id = str(payload.get("commentId") or "").strip()
        if not emoji:
            raise ApiError(400, "INVALID_INPUT", "缺少表情符号")
        ts = now_iso()
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT id, title, author_name FROM improvement_issues WHERE number=?", (number,)).fetchone()
            if not row:
                raise ApiError(404, "NOT_FOUND", f"找不到工单 #{number}")
            target_type = "comment" if comment_id else "issue"
            target_id = comment_id if comment_id else row["id"]
            target_author = row["author_name"]
            if comment_id:
                c_row = conn.execute(
                    "SELECT author_name FROM improvement_comments WHERE id=? AND issue_id=?",
                    (comment_id, row["id"]),
                ).fetchone()
                if c_row:
                    target_author = c_row["author_name"]
            existing = conn.execute(
                "SELECT id FROM improvement_reactions WHERE target_type=? AND target_id=? AND emoji=? AND author_name=?",
                (target_type, target_id, emoji, author),
            ).fetchone()
            if existing:
                conn.execute("DELETE FROM improvement_reactions WHERE id=?", (existing["id"],))
            else:
                conn.execute(
                    "INSERT INTO improvement_reactions(id, target_type, target_id, emoji, author_name, created_at) VALUES (?,?,?,?,?,?)",
                    (f"imr_{uuid.uuid4()}", target_type, target_id, emoji, author, ts),
                )
                if target_author and target_author != author:
                    self._emit_notification(
                        conn,
                        recipient=target_author,
                        actor=author,
                        issue_id=row["id"],
                        issue_number=number,
                        issue_title=row["title"],
                        kind="reaction",
                        summary=f"{author} 对你的{'留言' if comment_id else '议题'}回应了 {emoji}",
                        ts=ts,
                        comment_id=comment_id or None,
                    )
        return self.get_issue_detail(number, viewer=author)

    def list_notifications(
        self,
        user: str,
        unread_only: bool = False,
        kind: str = "all",
        limit: int = 120,
    ) -> dict[str, Any]:
        recipient = (user or "").strip()
        if not recipient:
            return {"unreadCount": 0, "items": []}
        with self.connect() as conn:
            unread_count = conn.execute(
                "SELECT COUNT(*) FROM improvement_notifications WHERE recipient_name=? AND is_read=0",
                (recipient,),
            ).fetchone()[0]
            where = ["recipient_name = ?"]
            params: list[Any] = [recipient]
            if unread_only:
                where.append("is_read = 0")
            if kind == "mention":
                where.append("kind = 'mention'")
            elif kind == "reply":
                where.append("kind = 'reply'")
            elif kind == "reaction":
                where.append("kind = 'reaction'")
            elif kind == "status":
                where.append("kind IN ('assign', 'claim', 'status', 'follow_up')")
            sql = (
                "SELECT * FROM improvement_notifications WHERE "
                + " AND ".join(where)
                + " ORDER BY created_at DESC LIMIT ?"
            )
            params.append(max(1, min(limit, 300)))
            rows = conn.execute(sql, params).fetchall()
            items = [
                {
                    "id": r["id"],
                    "recipient": r["recipient_name"],
                    "actor": r["actor_name"],
                    "issueId": r["issue_id"],
                    "issueNumber": r["issue_number"],
                    "issueTitle": r["issue_title"],
                    "commentId": r["comment_id"],
                    "kind": r["kind"],
                    "summary": r["summary"],
                    "read": bool(r["is_read"]),
                    "createdAt": r["created_at"],
                }
                for r in rows
            ]
            return {"unreadCount": unread_count, "items": items}

    def mark_notifications_read(self, user: str, payload: dict[str, Any]) -> dict[str, Any]:
        recipient = (user or "").strip()
        if not recipient:
            return {"ok": True, "unreadCount": 0}
        with self._lock, self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            if payload.get("all"):
                conn.execute(
                    "UPDATE improvement_notifications SET is_read=1 WHERE recipient_name=? AND is_read=0",
                    (recipient,),
                )
            elif payload.get("ids") and isinstance(payload["ids"], list):
                ids = [str(x) for x in payload["ids"] if isinstance(x, str) and x.strip()]
                if ids:
                    ph = ",".join("?" for _ in ids)
                    conn.execute(
                        f"UPDATE improvement_notifications SET is_read=1 WHERE recipient_name=? AND id IN ({ph})",
                        [recipient, *ids],
                    )
            elif payload.get("id"):
                conn.execute(
                    "UPDATE improvement_notifications SET is_read=1 WHERE recipient_name=? AND id=?",
                    (recipient, str(payload["id"])),
                )
            elif payload.get("issueNumber") is not None:
                conn.execute(
                    "UPDATE improvement_notifications SET is_read=1 WHERE recipient_name=? AND issue_number=?",
                    (recipient, int(payload["issueNumber"])),
                )
            elif payload.get("issueNumbers") and isinstance(payload["issueNumbers"], list):
                nums = [int(x) for x in payload["issueNumbers"]]
                if nums:
                    ph = ",".join("?" for _ in nums)
                    conn.execute(
                        f"UPDATE improvement_notifications SET is_read=1 WHERE recipient_name=? AND issue_number IN ({ph})",
                        [recipient, *nums],
                    )
            unread_count = conn.execute(
                "SELECT COUNT(*) FROM improvement_notifications WHERE recipient_name=? AND is_read=0",
                (recipient,),
            ).fetchone()[0]
        return {"ok": True, "unreadCount": unread_count}

    def save_attachment(
        self,
        raw_bytes: bytes,
        file_name: str,
        media_type: str | None,
        author: str = "访客",
    ) -> dict[str, Any]:
        if not raw_bytes:
            raise ApiError(400, "INVALID_INPUT", "附件内容为空")
        if len(raw_bytes) > MAX_ATTACHMENT_BYTES:
            raise ApiError(413, "FILE_TOO_LARGE", "附件超过 20 MB 上限")
        name = clean_filename(file_name)
        mime = detect_media_type(name, media_type)
        att_id = f"ima_{uuid.uuid4()}"
        ext = Path(name).suffix.lower()
        if not re.fullmatch(r"\.[a-z0-9]{1,8}", ext):
            ext = mimetypes.guess_extension(mime) or ".bin"
        stored_name = f"{att_id}{ext}"
        dest = self.uploads_dir / stored_name
        dest.write_bytes(raw_bytes)
        digest = hashlib.sha256(raw_bytes).hexdigest()
        is_image = 1 if mime.startswith("image/") else 0
        ts = now_iso()
        with self._lock, self.connect() as conn:
            conn.execute(
                """
                INSERT INTO improvement_attachments(
                    id, name, media_type, size, sha256, stored_name, is_image, author_name, created_at
                ) VALUES (?,?,?,?,?,?,?,?,?)
                """,
                (att_id, name, mime, len(raw_bytes), digest, stored_name, is_image, (author or "访客")[:64], ts),
            )
        return {
            "id": att_id,
            "name": name,
            "mediaType": mime,
            "size": len(raw_bytes),
            "image": bool(is_image),
            "url": f"/api/v1/platform-feedback/attachments/{att_id}/content",
            "createdAt": ts,
        }

    def load_attachment(self, att_id: str) -> tuple[dict[str, Any], bytes]:
        if not re.fullmatch(r"ima_[0-9a-f-]{36}", att_id):
            raise ApiError(400, "INVALID_ID", "无效的附件编号")
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM improvement_attachments WHERE id=?", (att_id,)).fetchone()
        if not row:
            raise ApiError(404, "NOT_FOUND", "附件不存在")
        path = (self.uploads_dir / row["stored_name"]).resolve()
        if path.parent != self.uploads_dir.resolve() or not path.exists():
            raise ApiError(404, "NOT_FOUND", "附件文件丢失")
        return dict(row), path.read_bytes()

    def export_markdown(self, status: str = "open") -> str:
        listing = self.list_issues(status=status)
        issues = listing["issues"]
        label = {"open": "待处理", "closed": "已关闭", "all": "全部"}.get(status, status)
        lines = [
            f"# 圣诞集市 · 工单清单（{label}，共 {len(issues)} 条）",
            "",
            f"导出时间：{now_iso()}",
            "",
        ]
        if not issues:
            lines.append("当前没有符合条件的工单。")
            return "\n".join(lines) + "\n"
        for item in issues:
            detail = self.get_issue_detail(item["number"])
            iss = detail["issue"]
            badge = "紧急" if iss["urgency"] == "urgent" else "普通"
            imp = "重要" if iss.get("importance") == "important" else "普通"
            st = STAGE_LABELS.get(iss.get("stage", ""), "待处理" if iss["status"] == "open" else "已关闭")
            cat = CATEGORY_LABELS.get(iss["category"], iss["category"])
            mod = MODULE_LABELS.get(iss["module"], iss["module"])
            lines.append(f"## #{iss['number']} [{st}] {iss['title']}")
            lines.append(
                f"- 分类：{cat} ｜ 模块：{mod} ｜ 紧急度：{badge} ｜ 重要度：{imp} ｜ 提交人：{iss['author']} ｜ 认领人：{iss['assignee'] or '待认领'}"
            )
            if iss["description"]:
                lines.append("")
                lines.append(iss["description"])
            if iss["targets"]:
                lines.append("")
                lines.append("### 页面点选位置")
                for idx, t in enumerate(iss["targets"], 1):
                    summary = t.get("text") or t.get("selector") or t.get("tagName") or "组件"
                    note = f" — {t['comment']}" if t.get("comment") else ""
                    lines.append(f"{idx}. `{t.get('selector', '')}`（{summary}）{note}")
                    if t.get("screenshot"):
                        lines.append(f"   - 截图：`{t['screenshot']['url']}`")
            if iss["attachments"]:
                lines.append("")
                lines.append("### 附件")
                for a in iss["attachments"]:
                    lines.append(f"- {a['name']}: `{a['url']}`")
            if detail["comments"]:
                lines.append("")
                lines.append("### 评论记录")
                for c in detail["comments"]:
                    lines.append(f"- **{c['author']}**（{c['createdAt']}）：{c['body']}")
            lines.append("")
        return "\n".join(lines) + "\n"


def sanitize_board_html(html_text: str) -> str:
    cleaned = PAGE_COMMENTS_RE.sub("", html_text)
    cleaned = CONTENTEDITABLE_RE.sub("", cleaned)
    cleaned = DATA_EDIT_RE.sub("", cleaned)
    return cleaned


def inject_widget(html_text: str) -> bytes:
    cleaned = sanitize_board_html(html_text)
    lower = cleaned.lower()
    idx = lower.rfind("</body>")
    if idx != -1:
        merged = cleaned[:idx] + INJECT_SNIPPET + cleaned[idx:]
    else:
        merged = cleaned + INJECT_SNIPPET
    return merged.encode("utf-8")


def make_handler(
    store: TicketStore,
    report_dir: Path,
    local_mode: bool = False,
    default_local_user: str = "示例负责人",
):
    html_path = report_dir / "index.html"
    cached_mtime: float = -1.0
    cached_raw: bytes = b""
    cached_injected: bytes = b""
    cache_lock = threading.Lock()

    def get_board_bytes(clean: bool) -> bytes:
        nonlocal cached_mtime, cached_raw, cached_injected
        with cache_lock:
            mtime = html_path.stat().st_mtime
            if mtime != cached_mtime:
                text = html_path.read_text(encoding="utf-8")
                cached_raw = sanitize_board_html(text).encode("utf-8")
                cached_injected = inject_widget(text)
                cached_mtime = mtime
            return cached_raw if clean else cached_injected

    class Handler(BaseHTTPRequestHandler):
        def address_string(self):
            return "local-http" if local_mode else "local-gateway"

        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args: Any) -> None:
            ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            print(f"[{ts}] {self.address_string()} {format % args}", flush=True)

        def _send_bytes(
            self,
            status: int,
            body: bytes,
            content_type: str,
            extra_headers: dict[str, str] | None = None,
            cache_control: str = "no-store",
        ) -> None:
            accept_enc = (self.headers.get("Accept-Encoding") or "").lower()
            compressible = any(
                content_type.startswith(p)
                for p in ("text/", "application/javascript", "application/json", "image/svg+xml")
            )
            use_gzip = compressible and len(body) >= 1024 and "gzip" in accept_enc
            payload = gzip.compress(body, compresslevel=5) if use_gzip else body
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", cache_control)
            self.send_header("X-Content-Type-Options", "nosniff")
            if use_gzip:
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
            if extra_headers:
                for k, v in extra_headers.items():
                    self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(payload)

        def _send_json(self, status: int, data: Any) -> None:
            body = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self._send_bytes(status, body, "application/json; charset=utf-8")

        def _read_body(self, limit: int) -> bytes:
            try:
                length = int(self.headers.get("Content-Length") or "0")
            except ValueError as exc:
                raise ApiError(400, "INVALID_LENGTH", "无效的 Content-Length") from exc
            if length < 0 or length > limit:
                raise ApiError(413, "PAYLOAD_TOO_LARGE", f"请求体超过上限（{limit} 字节）")
            return self.rfile.read(length) if length else b""

        def _read_json(self) -> dict[str, Any]:
            raw = self._read_body(MAX_JSON_BYTES)
            if not raw:
                return {}
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception as exc:
                raise ApiError(400, "INVALID_JSON", "请求 JSON 格式错误") from exc
            if not isinstance(data, dict):
                raise ApiError(400, "INVALID_JSON", "请求体必须是 JSON 对象")
            return data

        def _resolve_actor(self, qs: dict[str, list[str]], payload: dict[str, Any] | None = None) -> str:
            hdr_user = unquote(self.headers.get("X-M0-User") or "").strip()
            if hdr_user:
                return hdr_user[:64]
            if payload:
                for k in ("actor", "author", "user"):
                    v = str(payload.get(k) or "").strip()
                    if v:
                        return v[:64]
            q_user = (qs.get("user") or qs.get("viewer") or [""])[0].strip()
            if q_user:
                return q_user[:64]
            return default_local_user if local_mode else ""

        def _dispatch(self, method: str) -> None:
            parsed = urlsplit(self.path)
            path = parsed.path
            qs = parse_qs(parsed.query)
            q_one = lambda key, default="": (qs.get(key) or [default])[0]

            try:
                if method in ("GET", "HEAD"):
                    if path == "/healthz":
                        self._send_json(
                            200,
                            {"ok": True, "board": html_path.name, "mode": "local" if local_mode else "gateway", "time": now_iso()},
                        )
                        return

                    if path == "/api/auth/me" and local_mode:
                        name = self._resolve_actor(qs)
                        self._send_json(
                            200,
                            {
                                "user": {
                                    "name": name,
                                    "role": "owner" if name == default_local_user else "reviewer",
                                    "verifiedAccount": f"local:{name}" if name else "",
                                },
                                "isLocalPreview": True,
                                "csrfToken": "",
                            },
                        )
                        return

                    if path in ("/", "/index.html"):
                        clean = q_one("clean") in ("1", "true") or q_one("present") in ("1", "true")
                        self._send_bytes(200, get_board_bytes(clean), "text/html; charset=utf-8")
                        return

                    if path == "/api/export/html":
                        html_raw = get_board_bytes(clean=True).decode("utf-8")
                        for script_name in (
                            "slides-data.js",
                            "slides-domain-a.js",
                            "slides-domain-b.js",
                            "slides-domains.js",
                            "slides-center.js",
                        ):
                            sp = (report_dir / script_name).resolve()
                            if sp.is_file():
                                js_text = sp.read_text(encoding="utf-8")
                                js_text = js_text.replace("</script>", "<\\/script>")
                                html_raw = re.sub(
                                    rf'<script\s+src=["\'](?:\./|/)?{re.escape(script_name)}(?:\?[^"\']*)?["\']\s*></script>',
                                    lambda _, t=js_text: f"<script>\n{t}\n</script>",
                                    html_raw,
                                    count=1,
                                )
                        # Inline local ./assets/... image files as base64 data URIs for 100% standalone offline HTML
                        def _inline_asset(match: re.Match) -> str:
                            rel = match.group(1)
                            ap = (report_dir / rel).resolve()
                            try:
                                ap.relative_to(report_dir.resolve())
                            except ValueError:
                                return match.group(0)
                            if not ap.is_file():
                                return match.group(0)
                            ctype, _ = mimetypes.guess_type(ap.name)
                            if not ctype:
                                ctype = "image/png"
                            b64 = base64.b64encode(ap.read_bytes()).decode("ascii")
                            return f"data:{ctype};base64,{b64}"

                        html_raw = re.sub(r'(?:\./|/)(assets/[A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|webp|svg|gif))', _inline_asset, html_raw)
                        body_bytes = html_raw.encode("utf-8")
                        stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d")
                        fname = f"圣诞集市模板-{stamp}.html"
                        self.send_response(200)
                        self.send_header("Content-Type", "text/html; charset=utf-8")
                        self.send_header("Content-Disposition", f"attachment; filename=\"deck-template-{stamp}.html\"; filename*=UTF-8''{quote(fname)}")
                        self.send_header("Cache-Control", "no-store")
                        self.send_header("Content-Length", str(len(body_bytes)))
                        self.end_headers()
                        self.wfile.write(body_bytes)
                        return

                    if path.startswith("/assets/") or path.startswith("/domains/") or (path.startswith("/slides-") and path.endswith(".js") and "/" not in path[1:]):
                        rel = path.lstrip("/")
                        target = (report_dir / rel).resolve()
                        try:
                            target.relative_to(report_dir.resolve())
                        except ValueError:
                            self._send_bytes(403, b"Forbidden", "text/plain; charset=utf-8")
                            return
                        if not target.is_file():
                            self._send_bytes(404, b"Not found", "text/plain; charset=utf-8")
                            return
                        ctype, _ = mimetypes.guess_type(target.name)
                        if target.suffix in (".js", ".mjs"):
                            ctype = "application/javascript; charset=utf-8"
                        elif target.suffix == ".css":
                            ctype = "text/css; charset=utf-8"
                        self._send_bytes(
                            200,
                            target.read_bytes(),
                            ctype or "application/octet-stream",
                            cache_control="public, max-age=300",
                        )
                        return

                    if path.startswith("/__m0-ticket/"):
                        rel = path[len("/__m0-ticket/") :]
                        target = (PLUGIN_DIR / rel).resolve()
                        if target.parent != PLUGIN_DIR.resolve() or not target.is_file():
                            self._send_bytes(404, b"Not found", "text/plain; charset=utf-8")
                            return
                        ctype, _ = mimetypes.guess_type(target.name)
                        if target.suffix in (".js", ".mjs"):
                            ctype = "application/javascript; charset=utf-8"
                        elif target.suffix == ".css":
                            ctype = "text/css; charset=utf-8"
                        cc = "public, max-age=86400" if parsed.query else "public, max-age=3600"
                        self._send_bytes(200, target.read_bytes(), ctype or "application/octet-stream", cache_control=cc)
                        return

                    if path == "/api/v1/directory":
                        self._send_json(200, store.get_directory())
                        return

                    if path == "/api/v1/notifications":
                        viewer = self._resolve_actor(qs)
                        data = store.list_notifications(
                            user=viewer,
                            unread_only=q_one("unreadOnly") in ("1", "true"),
                            kind=q_one("kind", "all"),
                        )
                        self._send_json(200, data)
                        return

                    if path == "/api/v1/improvement-issues":
                        viewer = self._resolve_actor(qs)
                        data = store.list_issues(
                            status=q_one("status", "all"),
                            stage=q_one("stage", "all"),
                            category=q_one("category"),
                            module=q_one("module"),
                            urgency=q_one("urgency"),
                            importance=q_one("importance"),
                            assignee=q_one("assignee"),
                            scope=q_one("scope"),
                            viewer=viewer,
                            q=q_one("q"),
                        )
                        self._send_json(200, data)
                        return

                    if path == "/api/v1/improvement-issues/export":
                        md = store.export_markdown(status=q_one("status", "open"))
                        self._send_bytes(
                            200,
                            md.encode("utf-8"),
                            "text/markdown; charset=utf-8",
                            {"Content-Disposition": 'inline; filename="tickets-export.md"'},
                        )
                        return

                    m_issue = re.fullmatch(r"/api/v1/improvement-issues/(\d+)", path)
                    if m_issue:
                        viewer = self._resolve_actor(qs)
                        self._send_json(200, store.get_issue_detail(int(m_issue.group(1)), viewer=viewer))
                        return

                    m_att = re.fullmatch(r"/api/v1/platform-feedback/attachments/([^/]+)/content", path)
                    if m_att:
                        meta, content = store.load_attachment(unquote(m_att.group(1)))
                        download = q_one("download") == "1"
                        disp_type = "attachment" if download else "inline"
                        encoded = quote(meta["name"])
                        self._send_bytes(
                            200,
                            content,
                            meta["media_type"],
                            {
                                "Content-Disposition": f"{disp_type}; filename*=UTF-8''{encoded}",
                                "Cache-Control": "private, max-age=86400",
                            },
                        )
                        return

                    self._send_bytes(404, b"Not found", "text/plain; charset=utf-8")
                    return

                if method == "POST":
                    if path == "/api/v1/improvement-issues":
                        payload = self._read_json()
                        if local_mode and not payload.get("author"):
                            payload["author"] = self._resolve_actor(qs, payload) or default_local_user
                        detail = store.create_issue(payload)
                        self._send_json(201, detail)
                        return

                    m_comment = re.fullmatch(r"/api/v1/improvement-issues/(\d+)/comments", path)
                    if m_comment:
                        payload = self._read_json()
                        if local_mode and not payload.get("author"):
                            payload["author"] = self._resolve_actor(qs, payload) or default_local_user
                        detail = store.add_comment(int(m_comment.group(1)), payload)
                        self._send_json(201, detail)
                        return

                    m_react = re.fullmatch(r"/api/v1/improvement-issues/(\d+)/reactions", path)
                    if m_react:
                        payload = self._read_json()
                        if local_mode and not payload.get("author"):
                            payload["author"] = self._resolve_actor(qs, payload) or default_local_user
                        detail = store.toggle_reaction(int(m_react.group(1)), payload)
                        self._send_json(200, detail)
                        return

                    m_watch = re.fullmatch(r"/api/v1/improvement-issues/(\d+)/watch", path)
                    if m_watch:
                        payload = self._read_json()
                        if local_mode and not payload.get("actor"):
                            payload["actor"] = self._resolve_actor(qs, payload) or default_local_user
                        detail = store.toggle_watch(int(m_watch.group(1)), payload)
                        self._send_json(200, detail)
                        return

                    if path == "/api/v1/notifications/read":
                        payload = self._read_json()
                        viewer = self._resolve_actor(qs, payload)
                        self._send_json(200, store.mark_notifications_read(viewer, payload))
                        return

                    if path == "/api/v1/platform-feedback/attachments":
                        ctype = (self.headers.get("Content-Type") or "").lower()
                        if ctype.startswith("application/json"):
                            payload = self._read_json()
                            b64 = str(payload.get("contentBase64") or "")
                            try:
                                raw = base64.b64decode(b64, validate=True)
                            except Exception as exc:
                                raise ApiError(400, "INVALID_BASE64", "附件 Base64 解码失败") from exc
                            meta = store.save_attachment(
                                raw,
                                str(payload.get("fileName") or "image.png"),
                                str(payload.get("mediaType") or ""),
                                str(payload.get("author") or self._resolve_actor(qs) or "访客"),
                            )
                        else:
                            raw = self._read_body(MAX_ATTACHMENT_BYTES)
                            meta = store.save_attachment(
                                raw,
                                unquote(q_one("name", "screenshot.png")),
                                q_one("type") or ctype,
                                unquote(q_one("author", self._resolve_actor(qs) or "访客")),
                            )
                        self._send_json(201, {"protocolVersion": 1, "file": meta})
                        return

                    self._send_json(404, {"code": "NOT_FOUND", "message": "未知接口"})
                    return

                if method == "PATCH":
                    m_issue = re.fullmatch(r"/api/v1/improvement-issues/(\d+)", path)
                    if m_issue:
                        payload = self._read_json()
                        if local_mode and not payload.get("actor"):
                            payload["actor"] = self._resolve_actor(qs, payload) or default_local_user
                        detail = store.update_issue(int(m_issue.group(1)), payload)
                        self._send_json(200, detail)
                        return
                    m_comment_edit = re.fullmatch(r"/api/v1/improvement-issues/(\d+)/comments/([^/]+)", path)
                    if m_comment_edit:
                        payload = self._read_json()
                        if local_mode:
                            payload.setdefault("actor", self._resolve_actor(qs, payload) or default_local_user)
                            payload.setdefault("isOwner", True)
                        detail = store.update_comment(
                            int(m_comment_edit.group(1)),
                            unquote(m_comment_edit.group(2)),
                            payload,
                        )
                        self._send_json(200, detail)
                        return
                    self._send_json(404, {"code": "NOT_FOUND", "message": "未知接口"})
                    return

                if method == "DELETE":
                    m_issue = re.fullmatch(r"/api/v1/improvement-issues/(\d+)", path)
                    if m_issue:
                        self._send_json(200, store.delete_issue(int(m_issue.group(1))))
                        return
                    m_comment_del = re.fullmatch(r"/api/v1/improvement-issues/(\d+)/comments/([^/]+)", path)
                    if m_comment_del:
                        actor = self._resolve_actor(qs)
                        actor_account = q_one("authorAccount")
                        is_owner = local_mode or q_one("isOwner") == "1"
                        detail = store.delete_comment(
                            int(m_comment_del.group(1)),
                            unquote(m_comment_del.group(2)),
                            actor=actor,
                            actor_account=actor_account,
                            is_owner=is_owner,
                        )
                        self._send_json(200, detail)
                        return
                    self._send_json(404, {"code": "NOT_FOUND", "message": "未知接口"})
                    return

                self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"code": "METHOD_NOT_ALLOWED", "message": "不支持的方法"})
            except ApiError as err:
                self._send_json(err.status, {"code": err.code, "message": err.message})
            except Exception as exc:
                self.log_message("ERROR %s %s: %s", method, path, type(exc).__name__)
                self._send_json(500, {"code": "INTERNAL_ERROR", "message": "服务器内部错误"})

        def do_GET(self) -> None:
            self._dispatch("GET")

        def do_HEAD(self) -> None:
            self._dispatch("HEAD")

        def do_POST(self) -> None:
            self._dispatch("POST")

        def do_PATCH(self) -> None:
            self._dispatch("PATCH")

        def do_DELETE(self) -> None:
            self._dispatch("DELETE")

    return Handler


def main() -> None:
    parser = argparse.ArgumentParser(description="圣诞集市 M0 工单与通知服务")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--socket", type=Path, help="Unix socket 路径（供 gateway.mjs 使用）")
    group.add_argument("--http", type=str, help="本地 HTTP 监听地址，如 127.0.0.1:8797")
    parser.add_argument("--data", required=True, type=Path, help="SQLite 与附件持久目录")
    parser.add_argument("--report-dir", type=Path, default=ROOT / "report", help="圣诞集市 HTML 所在目录")
    parser.add_argument("--local-user", type=str, default="示例负责人", help="本地预览默认身份")
    args = parser.parse_args()

    store = TicketStore(args.data)

    if args.socket:
        os.umask(0o077)
        args.socket.unlink(missing_ok=True)

        class TicketSocket(ThreadingMixIn, UnixStreamServer):
            daemon_threads = True

        handler = make_handler(store, args.report_dir.resolve(), local_mode=False)
        with TicketSocket(str(args.socket), handler) as service:
            os.chmod(args.socket, 0o600)
            service.serve_forever()
    else:
        host, _, port_str = args.http.rpartition(":")
        host = host or "127.0.0.1"
        port = int(port_str)

        class TicketHTTP(ThreadingMixIn, HTTPServer):
            daemon_threads = True
            allow_reuse_address = True

        handler = make_handler(store, args.report_dir.resolve(), local_mode=True, default_local_user=args.local_user)
        with TicketHTTP((host, port), handler) as service:
            print(f"圣诞集市 + M0 工单中心已启动：http://{host}:{port}/ （页面目录：{args.report_dir.resolve()}）", flush=True)
            service.serve_forever()


if __name__ == "__main__":
    main()
