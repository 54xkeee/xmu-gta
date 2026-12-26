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
