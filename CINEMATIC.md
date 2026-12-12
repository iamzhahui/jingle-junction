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

六名可玩角色和三位固定居民各用独立模型。普通路人复用角色池并排除当前玩家所选的外观。角色卡使用同一批模型的渲染图。换装面板可看正面、背面、细节和拖动旋转。餐厅的角色由实时骨骼驱动，按不同体型对齐坐垫、马鞍和滑道雪圈。

## 室内与街道

- 按 M 打开地图，选择街边摊位或小屋。22 个路边摊都在街上交易。到柜台前按 F 与摊主对话，再按一次听推荐。按 1 现吃，按 2 打包，礼品摊只提供打包。Esc 结束对话。鼠标或触屏也可以直接点摊位和对话选项。
- 9 栋主题建筑可以进门。走进门、点建筑，或按门前提示互动。热可可小屋门前按 F 买饮料，按 E 进屋。室内沿用 WASD 和方向键，按 F 使用柜台。按 Esc 逐层返回，也可以走到门口离开。每间店安排了本地顾客，室内角色和位置不参与室外房间的同步。
- 户外碰撞与绕路在 app/market-collision.ts，店门在 app/market-doors.ts，室内和家具在 app/interior-world.ts、app/interior-furnish.ts。店主动作在 app/shopkeeper.ts，顾客在 app/indoor-guests.ts。街边交易镜头、摊主动作和对话分别在 app/kiosk.ts、app/kiosk-life.ts 和 app/street-chat.ts。

## 游乐与休息

- 六个角色均可乘坐摩天轮、旋转木马和冰峰飞车。按 M 选目的地，抵达后按 F。旋转木马上人形角色和姜饼人骑马，驯鹿和雪人乘同一转盘的雪橇。按 P 切换视角。冰峰飞车全程约 312 米，约 30 秒后停回起点，提供跟拍、第一人称和全景。
- 雪人滑梯的地图落点在楼梯口。沿台阶按住 W 上楼，S 后退，松手停步。手机用摇杆前推和后拉。走到顶部后按 F 或点「滑下去」，按顺序出发。
- 到广场长椅前按 F 坐下。按 1 招手，同座的伙伴会回应。按 2 伸懒腰，按 F 或 Q 起身。方向键可以环顾四周。
- 乘坐与动作见 app/market-avatar.ts、app/bench-life.ts、app/gondola.ts、app/cinema-park.ts、app/slide-stairs.ts 和 app/winter-coaster.ts。

## 桌边点单与圣诞美食街

- 在店内按 Q 或点击空座。餐厅也可以按 F 入座并选择三张餐桌。商铺保留柜台服务，另有休息桌。影院提供 12 个可预订座位，选座后按 F 叫小食。
- 在菜单中点选商品或按数字，付费后等送达。按 F 享用餐点或收下商品。完成后可继续下单，按 Q 或 Esc 起身。桌边用餐扣金币、增加经验和暖身时间，画面中的食物会逐步吃完。
- 南门至广场的两侧有 11 个美食摊和一家热可可小屋。选择现吃后摊主会递出食物，角色拿在手里自动吃，可以边走边吃。送餐任务要先把姜饼打包。购买时扣金币，吃完获得经验、暖身和美食印记。J 手记记录 12 种口味，每新增 3 种奖励 12 枚金币。
- 桌边点单见 app/seating.ts、app/dining.tsx 和 app/table-service.ts。食品造型与角色持物见 app/food-lane.ts 和 app/street-snack.ts。价格和品类在 lib/market-stalls.ts，位置在 app/market-landmarks.ts。
