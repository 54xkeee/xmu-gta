# 八闽园、山坡实验楼与高尔夫练习场

沿八闽园支路向北，在天鹅池北汊东侧看向水面。池对岸的木廊架可由两侧踏步进入。向西越过园区，沿新工科大楼背侧的坡道可步行至综合实验楼。高尔夫练习场位于凌云路另一侧，保留原有场地起伏。

[测绘和误差](../../../refs/来源.md) · [共用地形](../../../refs/terrain/README.md) · [回归记录](../../REVIEW.md)

## Blender 构建图

| 新工科大楼南面 | 天鹅池北汊和廊架 |
| --- | --- |
| ![南面](blender-front.png) | ![水面](blender-detail.png) |
| 园区斜俯视 | 贴坡侧和实验楼 |
| ![园区](blender-oblique.png) | ![贴坡](blender-rear.png) |

[30 个弧形高尔夫打位](blender-range.png)沿场地南缘展开。地面和湖泊仅在棚拍重建，游戏中直接沿用校区水岸网格。树木按地面高度放置，避开道路和建筑基座。灯具、窗户和水鸟尾波在运行时着色。

## 生产版游戏复核

| 晴天，新工科大楼 | 雨天，天鹅池 |
| --- | --- |
| ![晴天](engine-day.jpg) | ![雨天](engine-rain.jpg) |
| 夜晚，门廊及窗格 | 晴天，练习场 |
| ![夜晚](engine-night.jpg) | ![练习场](engine-range.jpg) |

[晴天同岸水鸟近景](engine-pond.jpg)。画布 1920 × 1080，设备像素比为 1。沿用游戏内读档和视角切换，使用 WebGL2 调用统计整帧绘制次数和面数，含实例与阴影。软件光栅化仅用于画面和负载检查，硬件稳定 60 FPS 待在目标机沿园路与坡道复测。

| 视角 | 玩家坐标（X，Z） | 朝向（弧度） | 绘制次数 | 三角面数 |
| --- | --- | ---: | ---: | ---: |
| 新工科晴天 | 671，−920 | 1.05 | 144 | 1,039,025 |
| 天鹅池雨天 | 947，−789 | −1.49 | 566 | 1,615,331 |
| 新工科夜间 | 704，−940 | 1.10 | 207 | 1,078,085 |
| 练习场 | 634，−1146 | −2.89 | 459 | 1,514,308 |
| 天鹅池晴天 | 946.8，−790 | −1.39 | 322 | 1,309,021 |

## 复建

Blender 5.2.2、Node 24。工程脚本自动备份原有模型，再保存、重开、导出。若已有手调内容，复建前先核对差异。第一条地形脚本在本地缓存生成棚拍用的 2 米网格和天鹅池轮廓，另按一米网格采样每棵树的基座。

```sh
npm ci
npm run budget
node tests/terrain/bamin_ground.mjs
python3 tools/slot --budget 3250,150,520 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_bamin_hill.py
npm run audit:blend
npm run pack -- xa-bamin-hill
node tests/terrain/bamin.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
python3 tools/slot --budget 3650,0,320 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/bamin_render.py
```

构建图输出至 `.work/bamin-render/`，转为 256 色 PNG 归档。
