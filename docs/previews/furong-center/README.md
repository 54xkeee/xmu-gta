# 林积灿楼、芙蓉 1–3 与一期学生公寓站

## 验收路线

沿群贤东路向北，过西侧广场到林积灿楼。沿红砖圆厅与门厅之间的连廊下方由东向西穿行。折返至南光路口后往西北看一期学生公寓站，再从群贤北路进入芙蓉一、二号楼之间。西面是带折角的三号楼。坐标为游戏中的 X、Z。

| 视角 | 坐标（米） | 观察点 |
| --- | --- | --- |
| 晴天 | 154, −348 | 深底金字竖牌、正立面和台阶 |
| 雨天 | 300, −391 | 斜楼外廊、晾衣杆与坡地 |
| 夜间 | 176, −356 | 入口灯和分间窗光 |
| 站点 | 263, −369 | 无棚站牌、照明、垃圾桶与港湾 |
| 台阶 | 179, −365 | 六级踏步、扶手和门廊碰撞 |
| 三号楼 | 355, −465 | 折角与长走廊 |

## 重新生成

使用 Blender 5.2.2、Node 24。先执行 npm ci 与 npm run budget，在新机上完成 npm run pilot。脚本会把已有同名源文件备份到 .work，再生成可编辑源、原始导出和接触表。只读审计与压缩均走项目队列。

```sh
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/furong_center.py
npm run pack -- furong-center
npm run audit:blend
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/furong_render.py
node tests/terrain/furong.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
```

构建图重开源文件后在局部地坪上布光。实际地块按地形路网高程整组抬升。林积灿楼地坪高 1.355 米，宿舍台地高 5.619 米，站牌单独采样。楼层用链接网格，运行时按几何和材质合并实例。建筑内部未开放。现场尺度与原型依据见[来源](../../../refs/来源.md)。

## Blender

![正面](blender-front.png)
![门厅和台阶](blender-detail.png)
![宿舍斜面](blender-oblique.png)
![背面](blender-rear.png)

## 游戏实机

![晴天](engine-day.jpg)
![雨天](engine-rain.jpg)
![夜间](engine-night.jpg)
![站点](engine-stop.jpg)
![台阶](engine-stair.jpg)
![三号楼](engine-third.jpg)
