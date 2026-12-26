# 翔安北区场馆

## 复验路线

沿群贤北路到北侧场馆广场，由爱秋体育馆南阶登上平台。看两侧绿篱、扶手和拱窗。从西侧绕到北门后，沿横向步道向东走到泳馆。西面的凌云路对面是思源餐厅，再往西为快递服务中心。实验动物中心和航空航天学院在道路南面。湖西教工俱乐部的定位说明见[来源](../../../refs/来源.md)。

| 游戏 X、Z（米） | 观察点 |
| --- | --- |
| 310, −922 | 晴天，爱秋体育馆、山墙和南侧台阶 |
| 311, −804 | 雨天，泳馆南入口、弧形屋面 |
| 368, −1073 | 夜间，思源餐厅椭圆玻璃开间 |

## 复建

按项目规则先完成依赖安装、预算和新机校准。以下命令使用 Blender 5.2.2、Node 24。原有同名源文件会自动备份到本地缓存，地形参照网格单独用于构建图。

```sh
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_north_core.py
npm run pack -- xa-north-core
npm run audit:blend
node tests/terrain/north_proof.mjs
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/north_render.py
node tests/terrain/north.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
```

## Blender 构建

![爱秋正面](blender-front.png)
![踏步与栏杆](blender-detail.png)
![两馆斜面](blender-oblique.png)
![北门](blender-rear.png)

## 实机

![晴天](engine-day.jpg)
![雨天](engine-rain.jpg)
![夜间](engine-night.jpg)
