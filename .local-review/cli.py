#!/usr/bin/env python3
"""Read and maintain the local Jingle Junction review database."""
from __future__ import annotations

import argparse
import base64
import json
import os
from pathlib import Path
import sys

from server import ApiError, TicketStore

MAINTAINER = os.environ.get("TICKET_MAINTAINER", "Codex")
STATES = ("open", "closed", "all")


def execute(store: TicketStore, cmd: dict) -> dict:
    action = cmd["action"]
    if action == "list":
        return store.list_issues(status=cmd.get("status", "open"), q=cmd.get("query", ""))
    if action == "show":
        return store.get_issue_detail(int(cmd["number"]))
    if action == "reply":
        number = int(cmd["number"])
        att_ids: list[str] = []
        for att in cmd.get("attachments") or []:
            raw = base64.b64decode(att["base64"], validate=True)
            saved = store.save_attachment(raw, att.get("name") or "after.png", att.get("mediaType") or "image/png", MAINTAINER)
            att_ids.append(saved["id"])
        store.add_comment(
            number,
            {
                "author": MAINTAINER,
                "authorAccount": "maintenance:local-cli",
                "body": cmd["body"],
                "attachmentIds": att_ids,
            },
        )
        if cmd.get("status"):
            store.update_issue(number, {"actor": MAINTAINER, "status": cmd["status"]})
        return {
            "number": number,
            "message": f"已回复工单 #{number}",
            "status": store.get_issue_detail(number)["issue"]["status"],
            "attachmentIds": att_ids,
        }
    if action in ("close", "reopen"):
        number = int(cmd["number"])
        status = "closed" if action == "close" else "open"
        if store.get_issue_detail(number)["issue"]["status"] != status:
            store.update_issue(number, {"actor": MAINTAINER, "status": status})
        return {"number": number, "status": status, "message": f"工单 #{number} 已{'关闭' if status == 'closed' else '重开'}"}
    if action == "export":
        return {"markdown": store.export_markdown(status=cmd.get("status", "open"))}
    if action == "attachment":
        meta, content = store.load_attachment(cmd["id"])
        return {"name": meta["name"], "base64": base64.b64encode(content).decode("ascii")}
    raise ValueError("未知工单操作")


def main() -> None:
    parser = argparse.ArgumentParser(description="M0 工单 CLI。默认操作本机雪松镇工单库。")
    parser.add_argument("--data", type=Path, default=Path(__file__).resolve().parent / "data")
    parser.add_argument("--rpc", action="store_true", help=argparse.SUPPRESS)
    sub = parser.add_subparsers(dest="action")
    for action, hint in [("list", "列出或搜索"), ("show", "查看定位、对话与附件"), ("reply", "回复"),
                         ("close", "关闭"), ("reopen", "重新打开"), ("export", "导出 Markdown"), ("attachment", "下载截图或附件")]:
        p = sub.add_parser(action, help=hint)
        if action in ("show", "reply", "close", "reopen"):
            p.add_argument("number", type=int)
        if action in ("list", "export"):
            p.add_argument("--status", choices=STATES, default="open")
        if action == "list":
            p.add_argument("--query", default="")
        if action == "reply":
            p.add_argument("body", nargs="?")
            p.add_argument("--file", type=Path, help="读取 UTF-8 多行回复")
            p.add_argument("--attach", type=Path, action="append", default=[], help="附带修改后效果图/附件（可重复传入）")
            p.add_argument("--status", choices=("open", "closed"))
        if action in ("show", "list", "reply", "close", "reopen"):
            p.add_argument("--json", action="store_true")
        if action in ("export", "attachment"):
            p.add_argument("--output", type=Path, required=action == "attachment")
        if action == "attachment":
            p.add_argument("id")
    if len(sys.argv)>1 and sys.argv[1].isdigit():
        sys.argv.insert(1,"show")
    args = parser.parse_args()
    if args.rpc:
        print(json.dumps(execute(TicketStore(args.data), json.load(sys.stdin)), ensure_ascii=False))
        return
    if not args.action:
        parser.print_help()
        return
    cmd = {k: v for k, v in vars(args).items() if k in {"action", "number", "body", "status", "query", "id"}}
    if args.action == "reply":
        if bool(args.body) == bool(args.file):
            parser.error("请提供一段回复正文，或使用 --file，二选一。")
        if args.file:
            cmd["body"] = args.file.read_text(encoding="utf-8")
        if args.attach:
            import mimetypes

            atts = []
            for path in args.attach:
                mime, _ = mimetypes.guess_type(path.name)
                atts.append({
                    "name": path.name,
                    "mediaType": mime or "image/png",
                    "base64": base64.b64encode(path.read_bytes()).decode("ascii"),
                })
            cmd["attachments"] = atts
    store = TicketStore(args.data)
    result = execute(store, cmd)
    if getattr(args, "json", False):
        print(json.dumps(result, ensure_ascii=False, indent=2))
    elif args.action == "list":
        print("工单状态统计", json.dumps(result["counts"], ensure_ascii=False))
        for item in result["issues"]:
            print(f"#{item['number']} [{item['status']}] {item['title']} · {item['author']}")
    elif args.action == "show":
        issue = result["issue"]
        print(f"#{issue['number']} {issue['title']}  [{issue['status']}]\n{issue['author']} · {issue.get('authorAccount','')}\n{issue['description']}")
        for target in issue["targets"]:
            print("点选", target.get("selector"), target.get("text"), "截图", (target.get("screenshot") or {}).get("id", "无"))
        for att in issue["attachments"]:
            print("附件", att["id"], att["name"])
        for comment in result["comments"]:
            print(f"[{comment['createdAt']}] {comment['author']}  {comment['body']}")
            for att in comment.get("attachments") or []:
                print("附件", att["id"], att["name"])
    elif args.action == "export":
        if args.output:
            args.output.write_text(result["markdown"], encoding="utf-8")
        else:
            sys.stdout.write(result["markdown"])
    elif args.action == "attachment":
        args.output.write_bytes(base64.b64decode(result["base64"], validate=True))
        print(f"已保存 {args.output}")
    else:
        print(result["message"])


if __name__ == "__main__":
    try:
        main()
    except (ApiError, ValueError, RuntimeError, OSError) as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
