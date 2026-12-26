# 海韵教学区和学生公寓

在 `?campus=siming` 打开思明校区，选择「海韵入口」向东看，沿坡面经过公寓前的转弯处，再向南走到教学区。可从「海韵五号」近看楼号、阳台和空调外机，从「海韵中庭」看两道跨院连廊。按 T 切换天气，按 H 隐藏界面。路线以步道铺装标明。东口西侧洞身由 #22 独立提供。

[来源与推定范围](../../../refs/来源.md) · [复核记录](../../REVIEW.md)

## Blender 构建图

| 海韵 5 号楼正面 | 门牌、门柱与接地 |
| --- | --- |
| ![正面](blender-front.png) | ![近景](blender-detail.png) |
| 教学楼、实验楼和中庭 | 北侧外廊和山墙 |
| ![教学区](blender-oblique.png) | ![背面](blender-rear.png) |

[公寓全景](blender-overview.png)显示楼座台地和不同开间数量。棚拍重建游戏使用的地形与楼号。源工程保留门牌 UV 和独立材质，运行时使用系统字体生成一份 1024 像素见方的图集。

## 生产包实机

| 中庭晴天 | 公寓雨天 |
| --- | --- |
| ![晴](engine-day.jpg) | ![雨](engine-rain.jpg) |
| 海韵 5 号楼夜晚 | 同一机位晴天 |
| ![夜](engine-night.jpg) | ![门牌](engine-five.jpg) |

[出隧道看向海韵](engine-exit.jpg)。使用 1920 × 1080 画布，设备像素比为 1。每个视角统计按下导航按钮后的第一帧 WebGL2 绘制，包括实例和阴影。思明场景只在阴影中心移动一定距离后更新阴影，因此同机位连续切换的绘制量也会改变。SwiftShader 用于软件渲染检查，目标机稳定 60 FPS 仍需沿步道复测。

| 视角 | 绘制次数 | 三角面数 |
| --- | ---: | ---: |
| 中庭晴天 | 223 | 3,134,104 |
| 公寓雨天 | 108 | 4,395,082 |
| 5 号楼夜晚 | 99 | 4,327,854 |
| 5 号楼晴天 | 52 | 2,174,026 |
| 东口晴天 | 120 | 4,353,470 |

## 复建

使用 Blender 5.2.2 和 Node 24。先采样校区地形，再构建楼体，自动备份同名工程、保存、重开并导出。棚拍文字使用 Pillow 和本机中文字体，字体参数可直接传入字体文件路径。游戏使用浏览器字库。

```sh
npm ci
npm run budget
node tests/terrain/haiyun_ground.mjs
python3 tests/terrain/haiyun_labels.py "$(fc-match -f '%{file}' 'Noto Sans CJK SC')"
python3 tools/slot --budget 2800,100,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/sm_haiyun.py
npm run audit:blend
npm run pack -- sm-haiyun
node tests/terrain/haiyun.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
python3 tools/slot --budget 2720,0,320 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/haiyun_render.py
```

五个视角输出至 `.work/haiyun-render/`，转成 256 色 PNG 归档。棚拍临时地形、铺地和字体图集均留在本地。
