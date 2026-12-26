# 翔安 · 东园溪

## 复验路线

从群贤南路南侧检查南存钿楼拱廊与台阶，向西北经过希平楼、周隆泉楼的院落，再沿博学路从金泉楼前过桥。向南走东侧临水栏杆到群贤南路桥头。游戏坐标 X 向北，Z 向东。

| 地点 | X | Z | 验收重点 |
| --- | ---: | ---: | --- |
| 南存钿楼 | −326 | −114 | 临路门廊、四级台阶和铭牌 |
| 博学路 | −173 | −486 | 雨天行车道、桥头与两侧石栏 |
| 希平楼 | −316 | −238 | 门灯和独立窗格 |
| 近岸 | −196 | −498 | 侧面石拱和岸线 |
| 金泉楼 | −161 | −429 | 院落南翼与高差 |
| 周隆泉楼 | −220 | −396 | 偏转朝向与门厅 |
| 东园溪 | −255 | −507 | 弯曲的沿河步道 |
| 南存钿楼院内 | −373 | −112 | 架空连廊与院内通行 |

## 重建

先按项目规则完成依赖安装、机器预算与首次校准。用 Node 24 和 Blender 5.2.2 在仓库根目录运行。剖面由地形直接采样，构建脚本会先把已有源文件备份到本地缓存。模型内四处楼群按台地局部标高建模，桥和临水栏杆按绝对标高建模。

```sh
node tests/terrain/ocean_profile.mjs
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_ocean_eco.py
npm run pack -- xa-ocean-eco
npm run audit:blend
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/ocean_render.py
node tests/terrain/ocean.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
```

## Blender 构建

![临路门厅](blender-front.png)
![博学路桥石栏与弯曲溪岸](blender-detail.png)
![坡屋顶院落](blender-oblique.png)
![后侧](blender-rear.png)

## 实机

![晴天](engine-day.jpg)
![雨天](engine-rain.jpg)
![夜间](engine-night.jpg)
![桥侧](engine-arch.jpg)
![金泉楼](engine-eco.jpg)
![周隆泉楼](engine-lab.jpg)
![东岸](engine-bank.jpg)
![连廊](engine-court.jpg)
