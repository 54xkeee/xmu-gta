# 工程工作流与协作管线

本文件说明各框架工具的职责与衔接方式，详细约束见 [AGENTS.md](../AGENTS.md)。

## 目录职责

| 路径 | 职责 |
|---|---|
| `art/source/` | Blender 参数化建模与材质烘焙脚本 |
| `art/` | 可编辑 `.blend` 源文件与资产依赖清单 `art/manifest.json` |
| `art/library/` | 本地 CC0 原始贴图采样（大文件被忽略，保留脚本） |
| `public/` | 运行时加载的压缩 `.glb` 与 WebP 贴图 |
| `src/` | Three.js 运行时场景、渲染、角色、交通、声音与交互 |
| `tools/` | 硬件预算、任务串行锁、校准渲染、只读审计、受检打包、自动检查与协作者校验工具 |
| `tasks/` | 已审阅的固定协作者任务目录与结果规范 |
| `docs/` | 工作流说明、制作日志、交叉审查记录与公开资产基线 |
| `tests/framework/` | 框架脚本的自动化单元测试 |
| `.work/` | 本机缓存、任务锁、指标日志与审计报告（不入 Git） |

## 管线流程

```mermaid
flowchart LR
  A["art/source/*.py"] --> B["art/*.blend"]
  B --> C["tools/inspect_blend.py (via tools/slot)"]
  C --> D["art/exports/*.glb"]
  D --> E["tools/pack.py (incremental + gltf-transform)"]
  E --> F["GLB header / NaN check"]
  F --> G["public/*.glb"]
  G --> H["tools/check.py + npm test + npm run build"]
```

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run budget` | 生成本机配置与资源报告 `.work/machine.json` |
| `npm run pilot` | 通过 `tools/slot` 执行双视角 640×400、8 样本校准渲染 |
| `npm run audit:blend` | 通过 `tools/slot` 对 `art/manifest.json` 中公开 `.blend` 做只读审计 |
| `npm run pack -- <id...>` | 增量检查 `.blend` 并按清单参数压缩导出至 `public/`（支持 `--all`、`--force`） |
| `npm run check` | 运行清单、隐私、GLB 二进制/NaN 与基线回归检查（无需 Blender） |
| `npm test` | `tsc --noEmit` + 框架单元测试 + `tools/check.py --ci` |
| `npm run build` | 类型检查 + Vite 构建 + `dist/` 卫生检查 |
| `npm run collab:tasks` | 查看可领取的固定协作者任务 |
| `python3 tools/check.py --privacy-staged` | 提交前仅扫描已暂存文件是否含隐私/个人路径/禁止资产 |
| `python3 tools/collab.py frames <dir>` | 校验渲染序列 PNG 完整性（签名/IHDR/IEND/CRC）、缺帧与依赖过期 |
| `python3 tools/collab.py verify <dir>` | 校验外部协作者手动提交的结果目录 |

## 基线与增量策略

- 公开资产基线保存在 [docs/baseline/assets.json](baseline/assets.json)，只包含 `visibility: "public"` 的 `.blend` 与 `.glb` 指标，不含本地私有资产。
- `tools/check.py` 在发现文件体积或三角面数相对基线增长超过 `art/manifest.json` 中 `diagnostics.growthWarningRatio`（默认 20%）时会发出告警，由负责人结合视觉效果判断是否更新基线；明确损坏、NaN、缺失必需资产和隐私违规会直接拦截退出码 1。
- 确需刷新基线时显式运行 `python3 tools/check.py --blend-reports --update-baseline`。
- `tools/pack.py` 将 `(export sha256, blend sha256, packOptions)` 摘要写入 `.work/cache/pack-state.json`，未变动时自动跳过重打包。

## 打包与公开仓库注意事项

- `art/pack`、`art/source/transport_build.sh` 与 `tests/arch/bake.sh` 均已委托至 `tools/pack.py`，确保所有入口走同一受检管线。
- 正式构建仅使用公开角色。自定义角色请放在项目根目录的 `local/`，避免 Vite 将其从 `public/` 复制到 `dist/`。
- Git LFS 暂未在本机启用；[.gitattributes](../.gitattributes) 已预留 LFS 注释配置，若公开资产体积持续增长再由发起人统一决定是否启用。

### 本地角色

开发时可在根目录的 `.env.local` 中写入 `VITE_LOCAL_AVATAR=/local/avatar.glb` 后重启 Vite。模型需提供旧骨架的手脚关节及 `Idle`、`Walk` 动画。加载失败或骨架不匹配时回退到内置新生。删除配置即可恢复默认。模型和配置均留在本机。

### 新地块接入

将米制、世界坐标的 GLB 放入 `public/`，在 `art/manifest.json` 登记来源和产物，并在 `src/scene/campus.ts` 的 `campusBlocks` 增加记录。下例中的路径与范围仅示范字段含义。

```ts
{
 id:'example', url:'/Example.glb', bounds:[10,80,-520,-440],
 loadRadius:320, unloadRadius:360,
 collisions:()=>[[18,33,-486,-474,12,'楼体']],
}
```

范围顺序为 `[minX, maxX, minZ, maxZ]`，北向为 +X，西向为 −Z。距离从玩家算到矩形最近点。进入加载半径时开始请求，超过卸载半径才移除模型、灯光和碰撞。默认加载距离为 320 米，卸载距离多 40 米。东门出生点能看到现有两个包，因此启动时都在加载范围内。

`collisions` 可省略，返回的每一项按 `bounds` 函数的顺序填写矩形、高度与名称。需要调整节点的地块可提供 `layout`。仅原敬贤路两包使用 `jingxian` 布局，保留原立面细节分级和建筑预览的测绘高程。

`npm test` 会加载仓库中的角色和地块进行无窗口测试。启动开发或预览服务后，可运行 `tools/slot --budget 4050,1300,512 node tests/public-game.mjs http://127.0.0.1:4187/` 检查画面和交互。端口按服务地址调整，Chromium 路径可用 `CHROME_BIN` 指定。测试通过存档定位到交互点，截图写入 `.work/`。
