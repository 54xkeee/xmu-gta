# 思明 · 芙蓉隧道与凌云山坡

打开 `/?campus=siming`。点「隧道西口」后按 W 可以走到东口。B 开始或停止推车，左右方向键环视，R 转身，Shift 加快步行。点「隧道中段」检查灯带和壁画，点「隧道东口」反向穿越。选一个外景回到环绕相机，T 切换天气。主隧道在两端各留 9 米活动范围。东口用 14 米平台与海韵园衔接。独立分支只加载本地块。

| 西口正面 | 标志与接地 |
| --- | --- |
| ![正面](blender-front.png) | ![细部](blender-detail.png) |
| **芙蓉宿舍** | **东口回望** |
| ![斜向](blender-oblique.png) | ![背面](blender-rear.png) |

| 西口晴天 | 洞内推车 | 东口雨天 |
| --- | --- | --- |
| ![晴](engine-day.jpg) | ![夜](engine-night.jpg) | ![雨](engine-rain.jpg) |

| 凌云公寓 | 凌云隧道 |
| --- | --- |
| ![公寓](engine-slope.jpg) | ![隧道](engine-second.jpg) |
| **芙蓉四** | **思源谷入口** |
| ![芙蓉](engine-brick.jpg) | ![廊架](engine-trail.jpg) |

[来源与定位](../../../refs/来源.md) · [复核记录](../../REVIEW.md)

## 本地复建

按仓库要求完成 npm ci、预算与首次校准。Blender 使用 5.2.2 LTS。原工程重建前备份至 .work。

```sh
python3 tools/slot --budget 2650,0,398 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/sm_furong_tunnel.py
npm run pack -- sm-furong-tunnel
python3 tools/slot --budget 2500,0,255 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/sm_furong_render.py
node --experimental-strip-types tests/terrain/furongRoute.mjs
node tests/terrain/furongGrip.mjs
npm run audit:blend
npm test
npm run build
python3 tools/check.py --privacy-staged
```
