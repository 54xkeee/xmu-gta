# 翔安一期运动场

从敬贤路沿看台背面找到 9 号口，穿过通道沿楼梯下降，到跑道向右可看挑檐与座椅。绕到两端看 P1–P4 车库入口。球场分成两块，各边中部留 3 米宽的入口。8 片篮球场、4 片排球场、8 片网球场及田赛设施的分布按现有场地和校方图片估算，详见[参考索引](../../../refs/来源.md#翔安一期运动场)。

## 生产包同机位对照

| 主线 efde5c5 | 新地块 |
| --- | --- |
| ![原地面](engine-before.jpg) | ![晴天看台](engine-day.jpg) |
| **雨天直道** | **车库入口** |
| ![雨天跑道](engine-rain.jpg) | ![车库入口](engine-garage.jpg) |
| **白天球场** | **夜间球场** |
| ![白天球场](engine-courts.jpg) | ![夜晚球场](engine-night.jpg) |

第一行使用相同玩家平面坐标、朝向和俯角。跟随相机与人物随场地下沉 3 米。其余两行分别展示雨天、车库入口与球场。下表为 Linux x64 Chromium SwiftShader 上逐帧推进得到的游戏画布，1920×1080、1 倍渲染，保留原场景阴影。统计该帧 WebGL 绘制命令，计入阴影通道。M5 上的连续步行帧率、P95、1% low 与首次进入时的卡顿待复测。

| 天气与位置 | 玩家 x, z（米） | 朝向, 俯角（弧度） | 绘制次数 | 提交三角面 |
| --- | --- | --- | ---: | ---: |
| 晴 · 原地面 | 137.2, −80 | π, 0.062 | 57 | 319,638 |
| 晴 · 主席台 | 137.2, −80 | π, 0.062 | 180 | 771,348 |
| 雨 · 直道 | 116.4, −63 | 1.47, 0.135 | 263 | 866,860 |
| 晴 · 车库前 | 89, −28 | −0.2, 0.175 | 383 | 1,158,263 |
| 晴 · 篮球场 | 49, −240 | 0.55, 0.16 | 174 | 605,462 |
| 夜 · 篮球场 | 49, −240 | 0.55, 0.073 | 222 | 606,038 |

地图数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 与 Copernicus GLO-30，详见[地形来源](../../../refs/terrain/README.md)。

## 源模型复核

| 正面 | 近景 |
| --- | --- |
| ![挑檐](blender-front.png) | ![9 号入口](blender-detail.png) |
| **45° 斜俯** | **背面绕看** |
| ![全场](blender-oblique.png) | ![后门和坡口](blender-rear.png) |

用 Blender 5.2.2、Cycles CPU、3 线程、960×600、4 样本重开模型。渲染脚本在内存中补草地、场外铺装、日光和摄影机。提交图使用 256 色 PNG，移除元数据。调整生成器前请备份手工修改的 .blend。仅复拍时运行最后一条命令即可。

```sh
python3 tools/slot --budget 3400,650,550 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/sports_phase1.py
npm run pack -- sports-phase1
npm run audit:blend
python3 tools/slot --budget 2000,600,400 node tests/terrain/sports.mjs
python3 tools/slot --budget 3200,700,510 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/sports_render.py
```
