# 翔安东北宿舍

从南强北路往南，可依次穿过南安、芙蓉的开敞架空层。南安 1–13 使用深蓝门牌，芙蓉 4–10 使用赭红门牌。芙蓉 4 号楼在宿舍群的南缘转向东南，接近芙蓉 3 号楼的尽端。

[数据与误差](../../../refs/来源.md) · [地形依据](../../../refs/terrain/README.md) · [审查记录](../../REVIEW.md)

## Blender 构建图

| 芙蓉 6 号楼正面 | 晾晒杆与架空层接地 |
| --- | --- |
| ![南立面](blender-front.png) | ![近景](blender-detail.png) |
| 45° 组团鸟瞰 | 北侧外廊和百叶 |
| ![组团](blender-oblique.png) | ![背面](blender-rear.png) |

楼体共用二开间、三开间、双开间楼梯塔三种标准段。每段分剖面轮廓和近景细部，另有端墙、端柱和斜翼连接体，共 9 份网格。棚拍在各楼的零高程处铺设临时地平面，游戏内由地形确定 20 座楼的独立高度。门牌由运行时文字图集绘制。

## 生产包实机

| 南安 5 号楼南侧，晴天 | 芙蓉 4 号楼转角，雨天 |
| --- | --- |
| ![晴天](engine-day.jpg) | ![雨天](engine-rain.jpg) |
| 芙蓉 6 号楼，夜间 | 门牌与柱脚，晴天 |
| ![夜晚](engine-night.jpg) | ![入口](engine-door.jpg) |

在 1920 × 1080、1 倍画布下，以普通读档和鼠标视角复看。表中为 WebGL2 调用入口统计的单帧场景总量，包含阴影等重复绘制。

| 画面 | 玩家坐标（X，Z） | 朝向（弧度） | 绘制次数 | 三角面数 |
| --- | --- | ---: | ---: | ---: |
| 南安晴天 | 400，−149 | 1.12 | 148 | 643,468 |
| 芙蓉雨天 | 397，−458 | 2.18 | 186 | 580,189 |
| 芙蓉夜景 | 481，−406 | 1.62 | 182 | 662,549 |
| 芙蓉晴天 | 483，−406 | 1.49 | 141 | 673,528 |

SwiftShader 仅用于软件渲染核查。目标硬件仍需沿南强北路和组团之间的步行通道各走一趟，记录首次进入、连续行走和转身时的帧率与 P95，确认 60 FPS 目标。

## 复建与回归

使用 Blender 5.2.2、Node 24，在仓库根目录执行。已有工程自动备份到本地缓存。脚本保存并重开模型，导出运行时资产并更新台地与碰撞数据。

```sh
npm ci
npm run budget
python3 tools/slot --budget 3250,150,520 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_dorms_ne.py
npm run audit:blend
npm run pack -- xa-dorms-ne
node tests/terrain/northeast.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
python3 tools/slot --budget 3550,0,320 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/northeast_render.py
```

四个视角生成在 `.work/northeast-render/`，转为 256 色 PNG 归档。测试直接读取压缩 GLB，沿每栋楼中间的开敞通道检验碰撞和梁底净空，并模拟远近镜头的切换以及两次加载与卸载。
