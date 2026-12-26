# 国光 14 号楼单体审样

[议题 #18](https://github.com/dangzitou/xmu-gta/issues/18) 的西北子包先选国光 14 号楼。现场资料见[厦大学生处五期公寓图文](https://xsc.xmu.edu.cn/info/1021/26201.htm)，取首图的浅色石拱、门窗和楼层分格，末图核对拱顶与入口关系。两翼连接位置、开间和楼层数参考 [OpenStreetMap way 1326449474](https://www.openstreetmap.org/way/1326449474)。屋顶、庭院背廊、阳台位置、铺装与花坛仍属估计。

| 双翼南立面 | 石拱和花池 |
| --- | --- |
| ![正面](blender-front.png) | ![局部](blender-detail.png) |
| 45° 俯视 | 北立面及翼间连廊 |
| ![斜面](blender-oblique.png) | ![背面](blender-rear.png) |

模型以东门为平面原点，楼心在北 497.1 米、西 1,599.3 米。室外平台暂作零标高，上下两层场地高差试取 1.44 米。两翼各有首层架空石拱和十二层住所，隔院相望的走道与中间的联系体相接。花坛和台地归入单独集合，可在调整标高时与楼体分开处理。当前交付为单体小样，后续按审样意见扩展组团，补入地形、碰撞和运行时远景轮廓。

用 Blender 5.2.2 在仓库根目录重建，旧工程自动备份。渲染脚本重开后检查网格、尺度、变换和材质，四张图输出到本地缓存 `.work/northwest-render/`。

```sh
python3 tools/slot --budget 2850,120,500 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_dorms_nw.py
python3 tools/slot --budget 3250,0,370 blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/northwest_render.py
```
