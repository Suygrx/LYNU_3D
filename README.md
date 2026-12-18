# LYNU_3D

《雪落洛师》是基于 Three.js 的洛阳师范学院伊滨校区冬日漫游项目。校园布局和建筑外观为近似还原。

下载并解压仓库后，在桌面浏览器中打开 `雪落洛师.html`。Windows 用户也可以双击 `tour.cmd`，在开场动画后自动播放约 30 秒的航拍。

WASD 移动，鼠标转向，Shift 加速，F 切换飞行，空格上升或跳跃，Q 下降，M 打开地图，C 调整设置，Esc 暂停或退出航拍。

## 本地开发

使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

修改源码后执行 `npm run build` 和 `node offline.mjs` 更新离线版。安装 Microsoft Edge 后可运行 `node test.mjs`、`node camera-test.mjs` 和 `node tour-test.mjs`。

绿化数据已包含在 greenery.js 中。重新提取绿化或使用平面对照图需要自备 `lynu-images/final/images/plan/plan_01.jpg`，提取脚本还需要 Python 和 Pillow。

开场光标素材和缓动函数来自 [Swarm Rebuild](https://github.com/DhvanilPatel/swarm-cursors)，动效参考 Joel Califa 的 [Swarm](https://github.com/califa/swarm-site)。
