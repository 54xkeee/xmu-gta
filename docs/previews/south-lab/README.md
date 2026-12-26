# 嘉庚创新实验室至南一门

[审美样板与反馈](https://github.com/dangzitou/xmu-gta/issues/7) · [翔安校区 2024 年 9 月规划总图](https://xaxq.xmu.edu.cn/xqgk/xqdt.htm) · [OpenStreetMap 数据许可](https://www.openstreetmap.org/copyright)

从环岛沿群贤东路向南，72 株棕榈和 36 盏路灯跟随实际转弯。经过南一门站后，车辆道在中央分流岛两侧错位设闸，骑行可走栏杆端头与白绿路桩之间的外侧通道。从群贤南路转往南存钿楼站，对面是 1 号楼入口。绕过山墙后可沿架空廊底进入两座实验楼的庭院。

| 1 号楼南面 | 南一门道闸、检测器和灯箱 |
| --- | --- |
| ![1 号楼](blender-front.png) | ![道闸](blender-detail.png) |
| **六个楼翼与连廊** | **校内回看南一门** |
| ![斜面](blender-oblique.png) | ![背面](blender-rear.png) |

## 定位与误差

- [1 号楼](https://www.openstreetmap.org/way/947167731)与 [2 号楼](https://www.openstreetmap.org/way/947167730)各 5 层。外轮廓按 © OpenStreetMap contributors 的折线拆成四翼。北侧配楼的错列、南北两组连桥参考校图。柱距、窗格、连桥层高、3 号楼位置和入口开向均为估算。上层与室内仅作外观。
- [南一门](https://www.openstreetmap.org/node/9981781993)中心在北距 −419.4 米、西距 336.8 米，基准高 −3.3066 米。按通过的小样推定绿色钢框、双向道闸和摄像头。[南一门站](https://www.openstreetmap.org/node/13760265037)在环岛西南侧。[南存钿楼站](https://www.openstreetmap.org/node/13760265038)候车棚中心较点位南移 0.65 米，使前沿退至路缘外。
- [海洋生物制备技术实验室](https://spmbt.xmu.edu.cn/info/1007/1024.htm)所在周隆泉楼和希平楼、南存钿楼建筑均由 [#14](https://github.com/dangzitou/xmu-gta/issues/14) 覆盖。本包到站台和道路为止。
- 三处楼座、门岗共用道路平滑高程。采样表 [southLab.json](../../../src/scene/southLab.json) 使用 Blender 北、西、上坐标，地基边界采用引擎 X/Z。地面石板在道路遮罩上绘制。道路弯道、树位和灯位均沿路轴切线取样。重算地形后通过测试核查基准值与树根埋深。

## 重建

```sh
python3 tools/slot --budget 2200,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/south_lab.py
npm run audit:blend
npm run pack -- south-lab
python3 tools/slot --budget 2700,0,350 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/arch/south_lab_render.py
node tests/terrain/southLab.mjs
```

脚本先备份可编辑工程，再保存并重开导出。棚拍只加中性地面、路面、日光和相机，站名和楼名由引擎生成。

| 晴天 1 号楼 | 雨天南一门 | 夜间南存钿楼站 |
| --- | --- | --- |
| ![晴](engine-day.jpg) | ![雨](engine-rain.jpg) | ![夜](engine-night.jpg) |
