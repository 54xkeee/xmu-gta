# 正南门至芙蓉湖

[中轴需求和图书馆小样](https://github.com/dangzitou/xmu-gta/issues/8) · [平面及高程依据](../../../refs/来源.md)

从正南门向北，礼仪广场略向西偏，经过纪念台到主楼。前排管委会后面是德旺图书馆。沿东西两边台阶均可走上 4.32 米平台。两侧高檐加宽，下沿增加阴影缝，四角用双层压脊勾出翼楼屋面。远景轮廓按近景的层高、檐宽和起坡比例计算，详细几何预热完再切换。

| 正面 | 入口平台与阶梯 |
| --- | --- |
| ![德旺图书馆正面](blender-front.png) | ![踏步](blender-detail.png) |
| **管委会与图书馆前后院** | **湖侧回望** |
| ![斜面](blender-oblique.png) | ![背面](blender-rear.png) |

| 晴天 | 雨天 | 夜晚 |
| --- | --- | --- |
| ![图书馆](engine-day.jpg) | ![正南门](engine-rain.jpg) | ![石桥](engine-night.jpg) |

## 校准

- 东门为坐标原点。正南门在南 489.5 米、西 812.3 米，总图所示南门轴线延伸到任务初步范围之外。中心纪念点按分层花岗岩台座与铜饰表现，人物肖像待核。
- 东翼是学武楼、坤銮楼，西翼是文宣楼与健康医疗大数据研究院 5 号楼。三排建筑间的高廊不阻断地面。楼群体量、屋脊和楼层为外部标志，主楼和院楼内部暂未开放。
- 芙蓉湖西盆东端的人行桥跨越岸线凹口，宽 5.4 米。全校桥面系统负责纵坡和接缝，模型提供两侧石栏与灯头。水面沿用原有波纹与天空亮度近似，未做逐楼平面镜像。两岸铺装画在真实地面三角形上。

## 复建

```sh
python3 tools/slot --budget 2200,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/central_axis.py
npm run pack -- central-axis
npm run audit:blend
python3 tools/slot --budget 2700,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/arch/axis_render.py
node tests/terrain/centralAxis.mjs
node tests/terrain/bridges.mjs
```

每次生成会先备份现有工程，再保存、重开、导出。构建图在独立中性地面和日光下渲染。文字、天空反射和室内视差在引擎生成。
