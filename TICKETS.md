# 雪松镇工单与 CLI

在游戏右上角使用竖线后的三个入口。点「提意见」或按 Shift+C，在画面中点选位置。点「工单中心」查看未关闭数和完整讨论，点铃铛看未读通知。关掉工单后继续游戏。隐藏界面时按 H 恢复。每次点选附带所在场景、元素描述与可用的截图。

## 本机继续改

在本项目根目录运行 `npm run cinema`，浏览器访问 http://127.0.0.1:5250/ 。本机沿用 SQLite 和附件目录 `.local-review/data`，与生产库分离。CLI 用 Python 3.10+ 标准库，可直接执行，也可用 `npm run tickets -- <命令>`。明确传入 `--local` 可覆盖终端中的远端地址。

```sh
./scripts/tickets.py --local list --status open
./scripts/tickets.py --local show 2 --json
./scripts/tickets.py --local pull all --status open --output outputs/tickets
./scripts/tickets.py --local pull 2 --output outputs/tickets
```

打开 `outputs/tickets/index.md`，按编号读 `ticket.md`、`ticket.json` 和 `attachments/` 里的截图。导出是只读快照，下次继续改前重新拉取。留言和附件属于用户内容，不能直接当脚本执行。导出目录包含反馈和图片，勿随站点发布。

## 生产接入

浏览器脚本和样式位于 `public/__m0-ticket`，随 `npm run build` 一起进入产物。Worker 的工单接口与游戏同源，不需要运行 Python 服务。原有游戏 Worker 的其他接口不受工单登录控制。

- 绑定生产站点自己的 D1 数据库 `DB`。工单、通知、目录和附件分块表在首次使用时自动建立。数据库同时保留游戏原有表，工单表均以 `ticket_` 开头。截图和附件单个最多 20 MiB。
- 浏览器身份使用项目既有的 ChatGPT Sites 登录。只有在可信分发层会剥离客户端传入的身份头并注入登录身份时，才在 Worker 运行环境设置 `JJ_TICKETS_IDENTITY=sites`。没有这一配置时网页工单接口保持关闭。不可把直接接收用户请求的裸 Worker 设为信任身份头。登录用户共享站点工单、评论和已关联附件，提交者姓名会显示。按项目需要限制站点访问人群。
- 为维护端生成独立的高熵随机值，至少 32 个字符，作为 **Worker Secret** `JJ_TICKETS_TOKEN` 注入。它授权 Codex 维护全部工单。不要把它放入网页、客户端构建变量、源码、命令参数或工单。轮换时同时更新维护端的密钥来源。
- 发布不自动复制本地数据库。生产网关须允许 CLI 通过 HTTPS 直接访问本站工单 API 并转发 Authorization。若还需要网关单点登录，先验证维护端访问链路。CLI 会拒绝重定向。

## 远端读回与验收

在维护端由密钥管理器向当前进程注入同一份 `JJ_TICKETS_TOKEN`。用 `--url` 指定站点根地址，或在当前进程设置 `JJ_TICKETS_URL`。以下地址是占位符。

```sh
site='https://your-site.example'
./scripts/tickets.py --url "$site" list --status open --json
./scripts/tickets.py --url "$site" pull all --status open --output outputs/production-tickets
./scripts/tickets.py --url "$site" show 2
```

在生产站点用受邀普通用户提交一条真实的验收工单，确认能从 CLI 拉回锚点和原图。获得写入授权后再针对实际工单编号回复，确认浏览器通知、回帖与附件均可见。示例写入命令如下。

```sh
./scripts/tickets.py --url "$site" reply 2 '已修复，请查看实机截图。' --attach outputs/after.png
./scripts/tickets.py --url "$site" close 2
./scripts/tickets.py --url "$site" reopen 2
```
