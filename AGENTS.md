# Craftiverse 维护约定

- 凡涉及像素美术或 Minecraft（MC）相关美术要求的任务，均须使用 [Pixel-Art-Library](https://github.com/qiuyu07215/Pixel-Art-Library)。先查阅库内规范和已有素材，优先复用。新建或更新的美术规范、原创素材及其绘制源须同步至该仓库，并核对远端提交。仅同步可公开发布的文件，遵守[美术规范](ART_GUIDELINES.md)中的本机参考边界。

- 新增或修改物品、配方、设备、拓展徽标和其他物品图标时，必须先读并遵守 [ART_GUIDELINES.md](ART_GUIDELINES.md)。在 [icon-registry.js](icon-registry.js) 注册，补齐原创绘制源、各显示尺寸和实际读图记录。沿用游戏 ID 和存档字段，资源键仅负责展示。
- 客户端 JAR、原版纹理、模型、含原版画面的对照图和未采纳草稿只保留在本机。不得提交或打包 `.art-local/` 的任何内容。不得用通用占位图掩盖缺失。
- 图标变更须运行 `npm run art:check`、`npm run art:sheets`、`npm run verify` 与 `npm run art:shots`，打开图板和受影响的浏览器截图，记录观察、返修与待人工验收项。自动测试不能代替美术验收。
- 从源文件重建 `Craftiverse.html` 和 `icon-pngs.js`，不要手改生成文件。保持两个入口离线可用。
