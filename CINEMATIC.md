# 雪松镇 · 冬至灯会

基于 Jingle Junction 的 83de279，在独立分支开发。

## 本地启动

在本目录运行 `npm run cinema`，访问 http://127.0.0.1:5250/ 。依赖缺失时先运行 `npm run install:ci`。使用 Node 24、Python 3 和支持 WebGL 2 的浏览器。启动脚本幂等初始化摩天轮表，再启动本机工单服务与游戏。可用环境变量 `JJ_LOCAL_REVIEWER` 设置本机评审署名。

## 玩法

- 六个身份共用一个浏览器存档。精灵买披风减价，驯鹿移动快，圣诞老人交任务额外赚金币，雪人滑雪和滑梯翻倍，姜饼人进食保暖时间翻倍，游客游玩加经验。
- WASD 移动，按住 Shift 加速，左右方向键旋转视角，上下方向键抬头或低头，R 回正。F 或 E 互动和继续对话。G 前往任务点，B 背包，T 聊天，J 手记，M 地图，C 换装，V 音乐，H 隐藏或恢复界面，K 查看全部按键，Esc 返回。手机使用摇杆和画面上的按钮。
- 在南门找米娅报到。左上角的「前往」可以直达当前任务点。送给钟表匠的姜饼要买进背包。若提前吃掉，可再买一份。钱不够时，树下跳舞、滑雪、滑梯和聊天都可以挣钱。
- 主线共 11 步，项目进度包含送餐、试车、安装灯带。五处金星的提示在手记中，需要亲自走近收集。进食会暂时加速，升级可以购买新披风。
- 任务和养成数据在当前浏览器的 localStorage（jj-market-profile）。本地游戏房间使用 HTTP 同步，工单在 .local-review/data，D1 在 .wrangler/state。各角色的服装与任务进度仅自己可见。
- 右上角竖线后依次为提意见、工单中心和通知。按 Shift+C 可以点选并截图。使用 `python3 scripts/tickets.py list` 查看未关闭工单。详见 [工单与 CLI](TICKETS.md)。

## 维护

- `npm test` 运行 ESLint 和 TypeScript。实际画面与交互需要另行打开浏览器验证。
- 咖啡屋工程在 art/shop.blend，生成脚本在 art/shop.py，运行模型在 public/cinema/chalet.glb。雪峰与森林的生成说明在 art/sky/README.md。
- app/town.ts 定义任务、地点与物品。app/market-experience.tsx 处理交互与存档。app/market-scene.tsx 组装世界，各个 cinema-* 模块负责模型、灯光、倒影、天空及声音。

## 冬日角色

角色工程在 [winter-cast.blend](art/characters/winter-cast.blend)。用 Blender 5.1 在根目录执行 `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -t 5 --python-exit-code 1 -P art/characters/build.py` 会重建工程和十个 GLB，覆盖手改前请先另存。单独导出可在命令末尾加 `-- visitor nora`。建模脚本采用米制，Blender 的 -Y 朝前，Z 向上。关节名由模型节点的 joint 属性传递给 Three.js，运行时由 market-avatar-skin.ts 组合成每个角色一次绘制的蒙皮网格。

六名可玩角色和三位固定居民各用独立模型。普通路人复用角色池并排除当前玩家所选的外观。角色卡使用同一批模型的渲染图。换装面板可看正面、背面、细节和拖动旋转。餐厅的部分静态用餐插画仍为原版。

## 室内与街道

- M 打开地图，选择小屋或街边店铺到达门外。朝门前进、按 F 或点击建筑可进入。室内沿用 WASD 和方向键，F 可操作柜台。面板打开后 Esc 回到店内，再按 Esc 返回街道，也可以直接走回入口。
- 9 处主题建筑各有布置和 4 至 5 名本地顾客。17 处小摊为 3.6 × 3 米的开放柜台，每个摊位有一位店主和一位顾客，按商品布置展柜。室内采用独立的本地 Three.js 场景，房间内的位置没有同步给室外玩家。电影选座和点餐等服务仍使用原有面板。
- 户外碰撞与绕路在 app/market-collision.ts。店门位于 app/market-doors.ts，室内和家具在 app/interior-world.ts、app/interior-furnish.ts。店主动作在 app/shopkeeper.ts，顾客在 app/indoor-guests.ts。小摊在 app/kiosk.ts 与 app/kiosk-life.ts。地图可直达广场长椅和圣诞树舞池。
- 本机验收截图与记录在 outputs/playtest/rooms。walkin-qa.json 对应从门前走进 26 个室内、使用服务并出门的逐店检查。

本轮实机录像和逐店验收记录在 outputs/playtest/customers。柜台上按 1 当场享用，按 2 买入背包。餐厅与影院内的本地顾客不加入在线人数统计。
