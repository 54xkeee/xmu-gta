# 敬贤路夜灯与思明树冠

基线为 `efde5c5`。两次都从生产包进入，Chromium、SwiftShader、1920×1080、1 倍渲染，保留原阴影。截图取自 WebGL 画布。绘制次数和三角面数为截图当帧的 WebGL 提交量，计入阴影通道。录制时逐帧推进，用于复查画面及提交量。

| 机位 | 修改前 | 修改后 | 绘制次数 | 三角面数 |
| --- | --- | --- | ---: | ---: |
| 翔安夜间 | ![灯下原貌](engine-lamp-before.jpg) | ![补光后](engine-lamp.jpg) | 587 → 587 | 1,124,871 → 1,124,871 |
| 凌云坡道 | ![原近树](engine-sim6-before.jpg) | ![错层枝叶](engine-sim6.jpg) | 22 → 24 | 2,936,400 → 2,958,000 |
| 思源谷拉近 | ![原湖岸](engine-sim3close-before.jpg) | ![近处冠层](engine-sim3close.jpg) | 16 → 18 | 2,936,328 → 3,008,688 |

翔安使用跟随相机，读档点 (−5.1, −35)，朝向 0，俯角约 0.305 弧度。思明从 `/?campus=siming` 进入，先按 6，再按 3，滚轮向前滚动（deltaY = −880）。近景比远景多一个树冠实例批次，当前两张晴天图在主画面和阴影各多一次绘制。两张图基线的提交面数均已超过 180 万的诊断线，目标设备仍需复测移动与缩放。

地图与地形数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 和 Copernicus GLO-30。详见[思明数据来源](../../../refs/terrain/SIMING.md)。
