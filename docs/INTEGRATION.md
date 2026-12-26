# 翔安东片联调

基线 efde5c5。此分支用于连走灯光、运动场、敬贤路南、南光、芙蓉和南一门。保留各分支原有源文件与取景记录。各 PR 按地块独立评审，本分支供合并时对照共用文件。

| 对照 | 重点 |
| --- | --- |
| [#47](https://github.com/dangzitou/xmu-gta/pull/47) | 敬贤路照明、树冠和步道 |
| [#48](https://github.com/dangzitou/xmu-gta/pull/48) | 运动场入口、跑道和看台 |
| [#50](https://github.com/dangzitou/xmu-gta/pull/50) | 敬贤路南侧 11 个入口、架空连廊和和木楼 |
| [#51](https://github.com/dangzitou/xmu-gta/pull/51) | 南光 1–8 号楼、餐厅及骑楼 |
| [#52](https://github.com/dangzitou/xmu-gta/pull/52) | 林积灿楼、芙蓉 1–3 号楼、一期公寓站 |
| [#53](https://github.com/dangzitou/xmu-gta/pull/53) | 南一门、两站点、嘉庚创新实验室 |

跨区测试发现两个问题。将测试人物从看台移动至原卸载点 (510, −100) 时，人物会进入南光的加载半径。孤立测试用 (860, −82) 作为离开所有地块的终点。林积灿楼东侧平整台地时，南光路弯道外侧受到影响。用路缘距离控制局部混合权重，广场离路缘保留 5.36 米。

合并时只保留一套 stream 预留、重试和释放逻辑，玻璃实例需计入 instanceMatrix。campus.ts 的分支保留各场地专用的贴图、实例和碰撞处理，landscape.ts 的道路标线在南一门分流岛上裁剪。读档后先做人物恢复，再刷地形。执行 npm ci、npm test 与 npm run build，核对 tests/terrain 中的入口、看台、南光、芙蓉和南一门测试。各地块图片由对应独立 PR 的生产包生成。合并场景的硬件帧率需在目标显卡上单独验证。

## 北区、中轴和东园溪

从正南门进入礼仪广场，走图书馆台阶、过芙蓉湖桥，向西核对体育馆和东园溪。北端分别去天文台和八闽园，回到南强北路后经南安与芙蓉架空层返回一期生活区。另可在敬贤路人行道检查分类桶站。以下改动在同一个入口注册，单独加载某一分支只会出现对应部分。

| 地块 | 联测关注点 |
| --- | --- |
| [东园溪](https://github.com/dangzitou/xmu-gta/pull/54) | 精细石桥加载时收起原有护栏，卸载后恢复 |
| [东北组](https://github.com/dangzitou/xmu-gta/pull/55) | 芙蓉 3、4 号楼之间的转角过渡与开放首层 |
| [南北中轴](https://github.com/dangzitou/xmu-gta/pull/56) | 德旺平台、台阶两侧以及第 5 座跨水桥的连续接地 |
| [敬贤路街具](https://github.com/dangzitou/xmu-gta/issues/10) | 两站共享每档几何，压缩定点坐标先转换到浮点再合批 |
| [医药与天文台](https://github.com/dangzitou/xmu-gta/issues/15) | 保留天文台山脊和另一侧原始地形，比较路面抽样缓存 |
| [北区场馆](https://github.com/dangzitou/xmu-gta/issues/16) | 核对体育馆、教工俱乐部、台地和相邻地块的水岸边界 |
| [八闽园](https://github.com/dangzitou/xmu-gta/issues/17) | 临水步行线路、树池与座椅、夜间玻璃 |

检查道路时旧测试用 x × 1024 + z 存放高度。西侧庄瑾楼的 (−32, −1220) 与东门的 (−33, −196) 发生冲突。改为用完整坐标对索引。共用材质遍历负责中轴、东园溪、医药和北区，八闽园和东北组在实例化时接收玻璃处理函数。每项测试仍需在资产卸载后复查边界和碰撞回收。
