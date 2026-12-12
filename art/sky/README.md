# 阿尔卑斯山与针叶林远景

从项目根目录运行 `./art/sky/bake.sh`。脚本使用本机 C++17 编译器和 libwebp，在临时目录生成两张纹理，再覆盖 `public/cinema/sky-alps.webp` 和 `public/cinema/sky-forest.webp`。已有纹理可直接运行游戏。

macOS 需要 Command Line Tools 和 Homebrew 的 `webp` 包。自定义环境可用 `CXX` 选择编译器，`WEBP_PREFIX` 指向含 `include/webp` 与 `lib` 的安装目录。要先单独比较效果，可指定输出目录。

```sh
./art/sky/bake.sh /tmp/jingle-sky-preview
```

- `sky.cpp` 中的 `alps::mountain` 控制山脊与主峰位置，`alps::shade` 控制积雪与岩壁明暗。`wood::render` 从远到近绘制七层松林及村落。
- `app/cinema-sky.ts` 通过两层柱面投影产生视差，并实时渲染月晕、星光、云带与极光。两张贴图水平中点均朝向世界坐标 −Z，修改纵向覆盖范围时须同步修改着色器的投影参数。
