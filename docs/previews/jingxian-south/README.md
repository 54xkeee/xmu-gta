# 敬贤路南侧 · 嘉庚创新实验室与和木楼

[5 号楼小样和审图回复](https://github.com/dangzitou/xmu-gta/issues/3#issuecomment-8094907242) · [翔安校区总图等参考](../../../refs/来源.md)

从敬贤路南侧到 5 号楼门前，十座花岗岩树池沿拱窗间隔布置，留出两扇侧门和三个中央拱门。绕过东山墙，沿架空连廊向南进入 4 号楼内院。4 号楼两翼之间原先按矩形整片挡住，现可沿东侧玻璃厅背后穿行。和木楼北面另有八座树池，沿侧门可以走到锯齿屋面的 C 楼。连廊底层开放，上层和室内只作外观。

楼座和台地沿用主线 `efde5c5`，以东门为原点。沿街柱距、花池、步道、连廊和玻璃厅沿用既有比例或按开间推定，现场复尺时优先核实服务车道两侧的开口。树池及入口细部均为原创几何。

## Blender 重开模型

| 5 号楼沿街面 | 4 号楼近景 |
| --- | --- |
| ![拱窗、双门与三拱中厅](blender-front.png) | ![阶梯、屋檐与门口](blender-detail.png) |
| **和木楼斜俯视** | **从内院回望 5 号楼** |
| ![和木楼与锯齿采光屋面](blender-oblique.png) | ![内院立面与连廊](blender-rear.png) |

重开两份源文件，仅在临时场景中按各自台地高度摆放，加入棚拍地坪、太阳与项目既有天空贴图。门牌字样和玻璃室内视差由游戏绘制。

## 游戏生产包

| 天气、观察位置 | 主线 | 修改后 |
| --- | --- | --- |
| 晴 · 5 号楼 | ![原街面](engine-before.jpg) | ![新街面](engine-day.jpg) |
| 雨 · 4 号楼 | ![原内院](engine-rain-before.jpg) | ![新内院](engine-rain.jpg) |
| 夜 · 和木楼 | ![原北门](engine-night-before.jpg) | ![新北门](engine-night.jpg) |

下表的位置为玩家 `(x,z)`，方向为弧度。按 K 保存后在隔离浏览器中以对应位置读档，沿用第三人称跟随相机，按 H 收起界面。画布为 1920 × 1080，统计 WebGL 绘制调用与三角面，含阴影和多实例。每个机位按帧采样，SwiftShader 软件光栅化的截图耗时受着色器编译和画布读回影响，硬件 60 秒移动帧率、P95 和 1% low 待实测。

| 位置 | yaw | pitch | 绘制调用（前 → 后） | 三角面（前 → 后） |
| --- | ---: | ---: | ---: | ---: |
| (−20, −50) | −1.07 | −0.14 | 333 → 336 | 837,280 → 887,868 |
| (−71, −78) | −1.07 | −0.09 | 317 → 325 | 661,845 → 718,365 |
| (−24, −266) | −1.08 | −0.06 | 269 → 275 | 510,048 → 553,568 |

## 复建与回归

从仓库根目录运行，使用 Blender 5.2.2。生成器运行前把原稿备份到 `.work/jingxian-south-backup`。以下命令将检查源工程、更新两个包，在 `.work/south` 生成四张渲染图。

```sh
npm ci
npm run budget
npm run pilot
for asset in campus campus_west; do
  python3 tools/slot --budget 1800,0,250 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P "art/source/$asset.py"
done
npm run audit:blend
npm run pack -- campus campus-west
python3 tools/slot --budget 2200,0,256 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/arch/south_render.py
node tests/terrain/south.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
```

`src/scene/jingxianSouth.json` 记录西段门洞、连廊和树池的米制定位。`tests/terrain/south.mjs` 读取打包后的 GLB 与正式碰撞逻辑，按两轮装卸验证台阶、入口、四条连廊、原有庭院通路、树池实例释放和旧存档恢复。5 号楼十处门前踏步继续由 `tests/terrain/entrances.mjs` 覆盖。
