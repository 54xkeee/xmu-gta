# 南光公寓、竞丰餐厅与一期综合楼

从一期运动场北侧沿南光路向西，经过南光 1、4、7 号楼，接近弯道后向北看综合楼的条纹雨棚。骑楼向东接竞丰餐厅前广场，餐厅西面设四排自行车架。八栋公寓按三排布置，最北一排为 3、6 号楼。

[地块依据和误差](../../../refs/来源.md) · [地形与坐标系](../../../refs/terrain/README.md)

## Blender 构建复查

| 南光 4 号楼 | 入口与踏步 |
| --- | --- |
| ![南光 4 号楼](blender-front.png) | ![入口](blender-detail.png) |
| 45° 全景 | 背廊 |
| ![斜面](blender-oblique.png) | ![背面](blender-rear.png) |

模型用各自台地的成品面为零高程。构建图使用同一水平棚拍地面，入游戏后按公寓南、中、北三排，餐厅和综合楼共五块台地分别取高。底层店面按六类业态试排，未建室内和地下空间。西翼斜边以 20 厘米宽的横断面近似碰撞，转角精度约 10 厘米。

## 生产包实机

| 晴天，南光 4 号楼 | 晴天，入口落脚 |
| --- | --- |
| ![晴天](engine-day.jpg) | ![接地](engine-door.jpg) |
| 雨天，竞丰餐厅 | 夜间，沿街商铺 |
| ![雨天](engine-rain.jpg) | ![夜间](engine-night.jpg) |

在 1920 × 1080、1 倍画布下，通过正常读档与鼠标转向复看。首帧从存档落地时，地块着色器尚在预热，留下[同机位空场](engine-pending.jpg)。预热后复拍，入口在解码期间已有占位。首次夜景的[店招与橱窗](engine-first-night.jpg)显示灯箱以下偏暗，随后给营业区玻璃和廊下路面加入暖光。

| 画面 | 玩家坐标（X，Z） | WebGL 绘制次数 | 三角面数（含阴影等重复绘制） |
| --- | --- | ---: | ---: |
| 公寓晴天 | 287，−79 | 174 | 971,548 |
| 入口晴天 | 308.8，−90.6 | 153 | 895,388 |
| 餐厅雨天 | 301，−238 | 205 | 852,200 |
| 商店夜间 | 278，−263 | 199 | 471,770 |

上述计数在 Chromium 的 WebGL2 绘制入口按实机帧记录，包含整个场景和实例数量。SwiftShader 软件渲染不具备评估硬件加速下稳定帧率的条件。待在硬件加速设备上沿南光路步行及骑行各 60 秒，记录 P95、1% low 和首次加载停顿。

## 复建

使用 Blender 5.2.2，Node 24。项目根目录执行以下命令。生成器会将已有南光工程备份到本地缓存，再保存、重开、导出并同步地块台地和碰撞数据。

```sh
npm ci
npm run budget
python3 tools/slot --budget 3250,150,520 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/nanguang_life.py
npm run audit:blend
npm run pack -- nanguang-life
node tests/terrain/nanguang.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
python3 tools/slot --budget 2600,0,320 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/nanguang_render.py
```

门牌与店招由运行时绘制。可将游戏 `src/scene/nanguang.ts` 中 `signs()` 返回的 CanvasTexture 的 `image.toDataURL()` 保存为 `.work/signs.png`，构建图会自动使用它。省略图集时，棚拍仅显示灯箱面板。图片输出到 `.work/nanguang-render/`，使用 PNG 索引色压缩后再归档。
