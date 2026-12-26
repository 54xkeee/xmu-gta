# 思明群贤门至芙蓉湖

[任务与审图](https://github.com/dangzitou/xmu-gta/issues/20) · [地图与高程依据](../../../refs/来源.md)

在 `?campus=siming` 选择「群贤楼群」，从纪念像前看石拱廊、红百叶和青绿瓦。自群贤门沿主轴向东南展开囊萤、同安、群贤、集美和映雪五楼，后排另有两翼。换到「颂恩楼」可见嘉庚五楼天际线。再转到「湖心亭」，石桥接西岸，科学艺术中心和人类博物馆在南侧。

| 群贤楼正面 | 柱脚、百叶及拱券 |
| --- | --- |
| ![正面](blender-front.png) | ![细部](blender-detail.png) |
| **嘉庚主楼群斜视** | **群贤楼院内侧** |
| ![主楼群](blender-oblique.png) | ![背面](blender-rear.png) |

| 晴天 | 雨天 | 夜晚 |
| --- | --- | --- |
| ![群贤楼](engine-day.jpg) | ![颂恩楼](engine-rain.jpg) | ![湖心亭](engine-night.jpg) |

从「湖心亭」默认视角沿岸看桥。沿镜头方向向前滚动约 21 格，可到达上方夜景机位。

![湖心亭远景](engine-far.jpg)

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · Copernicus GLO-30。石材、瓦、百叶、门柱、栏杆和树冠均为程序几何。楼名、玻璃天空反光与夜灯在引擎载入后添加。楼层、雕像和广场均为外观近似，室内尚未开放。

## 接地与倒影

在 4 米地表网格上先按楼座整平，再建立地表、道路与植被。门前三级踏步每级高 132 毫米。石拱桥以 26 段弧线跨过水面，桥面高度与实际三角形同步，末端接到亭前。步行接口在 `src/scene/simingCoreSite.ts`，`coreSurface` 返回踏面高程，`coreObstacle` 返回墙、柱、桥栏或纪念台名称。

镜像相机使用 480 × 270 离屏画布。近景每次改变天气都重绘，移动时两次更新间隔至少 98 毫秒。距湖心 235 米开始淡出，370 米外沿用波纹与天空颜色。

## 复建

```sh
python3 tools/slot --budget 2200,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/sm_qunxian_songen.py
npm run pack -- sm-qunxian-songen
npm run audit:blend
python3 tools/slot --budget 2700,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/arch/siming_core_render.py
node tests/terrain/simingCore.mjs
```

脚本会先备份已有工程，重开后导出。构建图按独立日光渲染，实机图由生产包逐帧绘制。
