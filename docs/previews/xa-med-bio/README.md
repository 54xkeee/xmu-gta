# 翔安 · 医药学部与天文台

## 观察路线

由庄瑾楼西侧走上盘山路，转向南侧，走两段台阶到观测台入口。沿群贤西路检查医学院三座斜置的丁字楼和爱礼楼。检查黄朝阳楼南廊后经交流中心向西南到南三门。天文台顶、台地位置与楼名以[来源记录](../../../refs/来源.md)为准。

| 游戏 X、Z（米） | 观察点 |
| --- | --- |
| −86, −1259 | 晴天，天文台、大小圆顶与山坡 |
| −347, −1445 | 雨天，成义楼与临街门廊 |
| −433, −1251 | 夜间，黄朝阳楼南翼 |

## 复建

按项目说明先安装依赖，运行预算与新机校准。以下命令从仓库根目录运行。地形采样中间文件写入本地缓存，生成脚本自动备份旧源文件。使用 Blender 5.2.2 与 Node 24。

```sh
node tests/terrain/med_profile.mjs
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P art/source/xa_med_bio.py
npm run pack -- xa-med-bio
npm run audit:blend
node tests/terrain/med_proof.mjs
python3 tools/slot blender --factory-startup -b -t 3 --disable-autoexec --python-exit-code 1 -P tests/terrain/med_render.py
node tests/terrain/med.mjs
npm test
npm run build
python3 tools/check.py --privacy-staged
```

## Blender 构建

![正面](blender-front.png)
![接地细部](blender-detail.png)
![双圆顶](blender-oblique.png)
![北侧](blender-rear.png)

## 实机

![晴天](engine-day.jpg)
![雨天](engine-rain.jpg)
![夜间](engine-night.jpg)
