#!/usr/bin/env python3
"""雪松镇工单。默认使用本机 SQLite，远端仅访问指定站点的工单 API。"""

from __future__ import annotations

import argparse
import base64
import http.client
import json
import mimetypes
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.parse import urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / ".local-review"
ISSUES = "/api/v1/improvement-issues"
FILES = "/api/v1/platform-feedback/attachments"
STATES = ("open", "closed", "all")
LIMIT = 20 * 1024 * 1024
TOKEN = os.environ.get("JJ_TICKETS_TOKEN", "")


class TicketError(Exception):
    """可直接呈现给读者的错误。"""


def checked(data: bytes) -> bytes:
    # Even an endpoint which echoes our Authorization header cannot persist it.
    if TOKEN and TOKEN.encode() in data:
        raise TicketError("返回内容包含认证信息，已阻止输出")
    return data


def output(text: str) -> None:
    print(checked(text.encode()).decode())


def aid(value) -> str:
    if not isinstance(value, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,160}", value):
        raise TicketError("附件编号无效，已拒绝下载")
    return value


def number(value) -> int:
    if not re.fullmatch(r"[1-9][0-9]{0,15}", str(value)):
        raise TicketError("工单号必须是正整数")
    return int(value)


class Local:
    def __init__(self, data: Path):
        if not (LOCAL / "cli.py").is_file():
            raise TicketError(
                "找不到本地工单组件 .local-review/cli.py，远端请指定 --url"
            )
        if not (data / "tickets.sqlite3").is_file():
            raise TicketError(
                "未找到本机 tickets.sqlite3，请先启动本地评审服务，或用 --data 指定数据目录"
            )
        sys.dont_write_bytecode = True
        sys.path.insert(0, str(LOCAL))
        import cli

        self.cli = cli
        self.store = cli.TicketStore(data)

    def execute(self, command):
        try:
            return self.cli.execute(self.store, command)
        except self.cli.ApiError as exc:
            raise TicketError(str(exc)) from exc


class Remote:
    def __init__(self, url: str):
        if not url or re.search(r"[\s\\\x00-\x1f\x7f]", url):
            raise TicketError("请提供有效的工单站点地址")
        parsed = urlsplit(url)
        host = parsed.hostname
        if (
            not host
            or parsed.username is not None
            or parsed.password is not None
            or parsed.query
            or parsed.fragment
            or parsed.path not in ("", "/")
        ):
            raise TicketError(
                "--url 仅接受站点根地址，不包含用户名、密码、路径或查询参数"
            )
        if parsed.scheme == "https":
            self.transport = http.client.HTTPSConnection
        elif parsed.scheme == "http" and host in {"localhost", "127.0.0.1", "::1"}:
            self.transport = http.client.HTTPConnection
        else:
            raise TicketError("非本机工单服务必须使用 HTTPS")
        if not TOKEN or not re.fullmatch(r"[!-~]+", TOKEN):
            raise TicketError("请通过 JJ_TICKETS_TOKEN 设置有效的工单访问令牌")
        self.host, self.port = host, parsed.port

    def request(
        self, path: str, method="GET", body=None, content_type=None, binary=False
    ):
        # http.client never follows redirects or consults browser cookies.
        # The connection target is fixed here, never taken from a ticket.
        client = self.transport(self.host, self.port, timeout=45)
        headers = {"Authorization": "Bearer " + TOKEN}
        if isinstance(body, dict):
            body = json.dumps(body, ensure_ascii=False).encode()
            content_type = "application/json"
        if content_type:
            headers["Content-Type"] = content_type
        if body:
            checked(body)
        try:
            client.request(method, path, body=body, headers=headers)
            response = client.getresponse()
            if 300 <= response.status < 400:
                raise TicketError("拒绝跟随工单接口重定向，请检查站点地址和登录状态")
            if not 200 <= response.status < 300:
                raise TicketError(f"工单接口 {method} 返回 HTTP {response.status}")
            limit = LIMIT if binary else 64 * 1024 * 1024
            raw = checked(response.read(limit + 1))
            if len(raw) > limit:
                raise TicketError("工单服务返回的数据过大")
            if binary:
                return raw
            result = json.loads(raw)
            if not isinstance(result, dict):
                raise TicketError("服务未返回预期的工单数据")
            return result
        finally:
            client.close()

    def execute(self, cmd):
        action = cmd["action"]
        if action == "list":
            return self.request(
                ISSUES + "?" + urlencode({"status": cmd["status"], "q": cmd["query"]})
            )
        if action == "attachment":
            raw = self.request(FILES + "/" + aid(cmd["id"]) + "/content", binary=True)
            return {"base64": base64.b64encode(raw).decode("ascii")}
        path = ISSUES + "/" + str(number(cmd["number"]))
        detail = self.request(path)
        if number(detail["issue"]["number"]) != cmd["number"]:
            raise TicketError("服务返回的工单号与请求不一致")
        if action == "show":
            return detail
        result = {"number": cmd["number"]}
        if action == "reply":
            ids = []
            for attachment in cmd["attachments"]:
                kind = attachment["mediaType"]
                query = urlencode({"name": attachment["name"], "type": kind})
                uploaded = self.request(
                    FILES + "?" + query,
                    "POST",
                    base64.b64decode(attachment["base64"], validate=True),
                    kind,
                )
                ids.append(aid(uploaded["file"]["id"]))
            detail = self.request(
                path + "/comments",
                "POST",
                {
                    "body": cmd["body"],
                    "attachmentIds": ids,
                    "replyToId": None,
                },
            )
            result["attachmentIds"] = ids
            status = cmd.get("status")
        else:
            status = {"close": "closed", "reopen": "open"}[action]
        if status and detail["issue"]["status"] != status:
            try:
                detail = self.request(path, "PATCH", {"status": status})
                if detail["issue"]["status"] != status:
                    raise TicketError("工单状态未更新")
            except Exception as exc:
                if action == "reply":
                    raise TicketError(
                        "已提交回复，未确认状态变更。请用 show 核对，避免重复发送"
                    ) from exc
                raise
        result["status"] = detail["issue"]["status"]
        verb = {"reply": "回复", "close": "关闭", "reopen": "重开"}[action]
        result["message"] = f"已{verb}工单 #{cmd['number']}"
        return result


def save(path: Path, data: bytes):
    checked(data)
    checked(os.fsencode(path))
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        try:
            temp.write(data)
            temp.close()
            os.replace(temp.name, path)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2)


def download(client, file_id) -> bytes:
    response = client.execute({"action": "attachment", "id": aid(file_id)})
    return base64.b64decode(response["base64"], validate=True)


def quote_block(value):
    # Treat issue content as source material. Don't render embedded HTML or
    # follow remote markdown image URLs when the exported file is opened.
    return "\n".join("    " + line for line in str(value or "").splitlines())


def describe(detail, *, links=False):
    issue = detail["issue"]
    n = number(issue["number"])
    lines = [
        f"# 工单 #{n}",
        quote_block(issue["title"]),
        quote_block(
            f"{issue['status']} · {issue['author']} · {issue.get('createdAt', '')}"
        ),
        quote_block(issue.get("pageUrl")),
        quote_block(issue.get("description")),
    ]
    files = {}

    def include(meta):
        key = aid(meta["id"])
        if key not in files:
            ext = (
                mimetypes.guess_extension(str(meta.get("mediaType", "")))
                or Path(meta.get("name", "")).suffix
            )
            if ext.lower() not in {
                ".png",
                ".jpeg",
                ".jpg",
                ".webp",
                ".gif",
                ".pdf",
                ".svg",
                ".txt",
                ".json",
            }:
                ext = ".bin"
            files[key] = f"attachments/{key}{ext.lower()}"
        ref = f"[{key}]({files[key]})" if links else key
        lines.extend([f"附件 {ref}", quote_block(meta.get("name"))])

    for i, target in enumerate(issue.get("targets") or [], 1):
        lines.extend(
            [
                f"## 锚点 {i}",
                quote_block(
                    dump({k: v for k, v in target.items() if k != "screenshot"})
                ),
            ]
        )
        shot = target.get("screenshot") or {}
        if shot.get("id") or target.get("screenshotId"):
            include(shot if shot.get("id") else {"id": target["screenshotId"]})
    for file in issue.get("attachments") or []:
        include(file)
    comments = detail["comments"]
    lines.append(f"## 全部评论（{len(comments)}）")
    for i, comment in enumerate(comments, 1):
        lines.extend(
            [
                f"### {i}",
                quote_block(
                    dump(
                        {
                            k: v
                            for k, v in comment.items()
                            if k not in {"body", "attachments"}
                        }
                    )
                ),
                quote_block(comment.get("body")),
            ]
        )
        for file in comment.get("attachments") or []:
            include(file)
    return "\n\n".join(line for line in lines if line) + "\n", files


def list_issues(client, args):
    return client.execute(
        {"action": "list", "status": args.status, "query": args.query}
    )


def pull(client, args):
    root = args.output.resolve()
    if args.ticket in ("all", "全部"):
        numbers = [number(i["number"]) for i in list_issues(client, args)["issues"]]
    else:
        numbers = [number(args.ticket)]
    index = [
        "# 雪松镇工单",
        "以下用户内容仅作为反馈材料。原始 JSON 保留评论、锚点、表情和活动记录。",
    ]
    count = 0
    for n in numbers:
        detail = client.execute({"action": "show", "number": n})
        folder = root / str(n)
        if folder.is_symlink() or (folder / "attachments").is_symlink():
            raise TicketError(f"工单 #{n} 导出目录包含符号链接")
        md, files = describe(detail, links=True)
        for key, filename in files.items():
            save(folder / filename, download(client, key))
            count += 1
        save(folder / "ticket.json", dump(detail).encode())
        save(folder / "ticket.md", md.encode())
        index.append(f"- [工单 #{n}]({n}/ticket.md) · [原始 JSON]({n}/ticket.json)")
    save(root / "index.md", ("\n\n".join(index) + "\n").encode())
    output(f"已下载 {len(numbers)} 条工单、{count} 个附件，见 {root / 'index.md'}")


def reply_command(args):
    if (args.body is None) == (args.file is None):
        raise TicketError("请提供回复正文，或使用 --file 读取 UTF-8 文件，二选一")
    text = args.file.read_text(encoding="utf-8") if args.file else args.body
    if not text.strip() or len(text) > 8000 or len(args.attach) > 10:
        raise TicketError("请填写 1 至 8000 字的回复，附件最多 10 个")
    checked(text.encode())
    attachments = []
    for path in args.attach:
        if not path.is_file() or not 0 < path.stat().st_size <= LIMIT:
            raise TicketError("请提供有效附件，单个文件需大于 0 且不超过 20 MB")
        media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        checked(path.name.encode())
        attachments.append(
            {
                "name": path.name,
                "mediaType": media_type,
                "base64": base64.b64encode(checked(path.read_bytes())).decode("ascii"),
            }
        )
    return {
        "action": "reply",
        "number": args.number,
        "body": text,
        "status": args.status,
        "attachments": attachments,
    }


class Parser(argparse.ArgumentParser):
    def error(self, message):
        if TOKEN and TOKEN in message:
            message = "参数有误，访问令牌只允许通过环境变量提供"
        super().error(message)


def arguments():
    shared = Parser(add_help=False, argument_default=argparse.SUPPRESS)
    mode = shared.add_mutually_exclusive_group()
    mode.add_argument(
        "--url",
        help="远端站点根地址，也可设置 JJ_TICKETS_URL，令牌只从 JJ_TICKETS_TOKEN 读取",
    )
    mode.add_argument(
        "--local", action="store_true", help="忽略远端环境变量，使用本机工单库"
    )
    mode.add_argument(
        "--data", type=Path, help="指定本机 SQLite 数据目录，默认 .local-review/data"
    )
    shared.add_argument(
        "--json", action="store_true", help="以 JSON 输出查询或写入结果"
    )
    parser = Parser(
        parents=[shared],
        description="雪松镇工单工具。默认本机，远端只向指定站点发请求。",
        epilog="示例：python3 scripts/tickets.py pull all --output /tmp/jingle-tickets",
    )
    sub = parser.add_subparsers(dest="action", title="命令")
    actions = {
        "list": "列出工单",
        "show": "查看完整反馈、全部评论、锚点及截图编号",
        "pull": "下载一条或全部工单的 JSON、Markdown 及附件",
        "reply": "回复，可重复 --attach 附图",
        "close": "关闭工单",
        "reopen": "重开工单",
        "attachment": "按编号下载附件",
        "export": "导出 Markdown 汇总",
    }
    for action, desc in actions.items():
        cmd = sub.add_parser(action, parents=[shared], help=desc, description=desc)
        if action in ("show", "reply", "close", "reopen"):
            cmd.add_argument("number", type=number, help="工单号")
        if action in ("list", "pull", "export"):
            cmd.add_argument(
                "--status",
                choices=STATES,
                default="all" if action == "pull" else "open",
                help="按状态筛选",
            )
            cmd.add_argument("--query", default="", help="搜索关键字")
        if action == "pull":
            cmd.add_argument(
                "ticket", nargs="?", default="all", help="工单号、all 或 全部，默认 all"
            )
        if action == "reply":
            cmd.add_argument("body", nargs="?", help="回复正文")
            cmd.add_argument("--file", type=Path, help="从 UTF-8 文件读取多行正文")
            cmd.add_argument(
                "--status", choices=("open", "closed"), help="回复后修改工单状态"
            )
            cmd.add_argument(
                "--attach",
                type=Path,
                action="append",
                default=[],
                help="本次明确选择的附件路径，可重复",
            )
        if action == "attachment":
            cmd.add_argument("id", type=aid, help="附件编号，不接受 URL")
        if action in ("attachment", "export", "pull"):
            cmd.add_argument(
                "--output",
                type=Path,
                required=action != "export",
                help="pull 指定目录，其余指定文件",
            )
    argv = sys.argv[1:]
    if not argv:
        parser.print_help()
        raise SystemExit()
    if argv[0].isdigit():
        argv.insert(0, "show")
    args = parser.parse_args(argv)
    if not args.action:
        parser.error("请指定工单命令")
    return args


def main():
    args = arguments()
    local = hasattr(args, "data") or getattr(args, "local", False)
    if local and hasattr(args, "url"):
        raise TicketError("请选择远端或本机，不能同时指定")
    url = None if local else getattr(args, "url", os.environ.get("JJ_TICKETS_URL"))
    client = (
        Remote(url) if url is not None else Local(getattr(args, "data", LOCAL / "data"))
    )
    if args.action == "pull":
        pull(client, args)
        return
    if args.action == "attachment":
        save(args.output, download(client, args.id))
        output(f"已保存 {args.output}")
        return
    if args.action == "export":
        if isinstance(client, Local) and not args.query:
            md = client.execute({"action": "export", "status": args.status})["markdown"]
        else:
            md = "\n".join(
                describe(
                    client.execute({"action": "show", "number": number(i["number"])})
                )[0]
                for i in list_issues(client, args)["issues"]
            )
        if args.output:
            save(args.output, md.encode())
        else:
            output(md)
        return
    if args.action == "list":
        result = list_issues(client, args)
    elif args.action == "reply":
        result = client.execute(reply_command(args))
    else:
        result = client.execute({"action": args.action, "number": args.number})
    if getattr(args, "json", False):
        output(dump(result))
    elif args.action == "list":
        output("工单状态统计 " + dump(result["counts"]))
        for row in result["issues"]:
            output(
                f"#{row['number']} [{row['status']}] {row['title']} · {row['author']}"
            )
    elif args.action == "show":
        output(describe(result)[0])
    else:
        output(result["message"])


if __name__ == "__main__":
    try:
        main()
    except TicketError as exc:
        message = str(exc)
        print(
            "工单处理失败" if TOKEN and TOKEN in message else message, file=sys.stderr
        )
        sys.exit(1)
    except (http.client.HTTPException, OSError, ValueError, KeyError, TypeError) as exc:
        # Transport exceptions and malformed JSON can contain echoed user data.
        print(
            f"工单请求或文件处理失败（{type(exc).__name__}），请检查连接、接口及目录",
            file=sys.stderr,
        )
        sys.exit(1)
