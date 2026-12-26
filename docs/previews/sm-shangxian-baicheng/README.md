# 建南大会堂、上弦场和白城海岸

[任务与小样反馈](https://github.com/dangzitou/xmu-gta/issues/21) · [定位和地形来源](../../../refs/来源.md)

从 `?campus=siming` 的「建南石阶」看上弦场北侧。球场、半圆看台、建南大会堂六柱门廊依次升高。东西两侧续接成义、南光、成伟、联兴。换到「上弦望海」从门前反向看海。西侧「演武场」看明培体育馆、王清明游泳馆和跑道。向海一侧依次有「演武匝道」「白城天桥」和「胡里山」机位。

| 上弦场看建南 | 石阶与六柱门廊 |
| --- | --- |
| ![正面](blender-front.png) | ![细部](blender-detail.png) |
| **建南楼群与看台** | **从山坡看背立面** |
| ![斜面](blender-oblique.png) | ![背面](blender-rear.png) |

| 晴天 | 雨天 | 夜间 |
| --- | --- | --- |
| ![建南](engine-day.jpg) | ![上弦望海](engine-rain.jpg) | ![白城天桥](engine-night.jpg) |

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · Copernicus GLO-30。建筑体量与侧楼位置按校图和地形估算。建筑保留背立面，室内尚未开放。炮台仅含外墙。沙滩、环岛路、演武大桥低桥段与匝道沿用思明实景地形。

## 看台与天桥

- 将小样 25 排改为 24 排，适应跑道到上方道路间的高差。每排深 0.8 米，高 0.35 米，走道分成两个半级。每侧弯道用 32 段。扶手有两道横杆，石材按块调色，接缝条与踏步前沿独立建模，实机叠加花岗岩法线图。
- 白城天桥宽 4 米。北引坡从演武高架下穿过，向海跨越环岛路后在沙滩回转。弯坡和中部桥面共用 170 个横断面，角色高度按实际面片插值。桥下允许穿行，地面碰撞检测应向 `coastObstacle(x,z,r,y)` 传入当前脚底高程，避开高处的栏杆并识别桥墩。步高查询为 `coastSurface(x,z)`。天桥和看台均会返回实际踏面高度。

## 复建

```sh
python3 tools/slot --budget 2700,0,384 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/sm_shangxian_baicheng.py
npm run pack -- sm-shangxian-baicheng
npm run audit:blend
python3 tools/slot --budget 2700,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/arch/siming_coast_render.py
node tests/terrain/simingCoast.mjs
```

已有工程会先备份再重建，自动重开后导出。四张构建图使用独立日光和素色地台，门牌文字、玻璃反射与夜灯在引擎生成。
