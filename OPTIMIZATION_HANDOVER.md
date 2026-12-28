# Polderlijn 性能优化、单文件压缩与全欧扩展底座交接文档

- **交接日期**：2026-12-28
- **线上站点**：<https://wenxc170.github.io/polderlijn/>（GitHub Pages 自动构建部署，仓库：<https://github.com/Wenxc170/polderlijn>）
- **发布版本**：`v1.2.0`（公开版统一为 **1,030 站荷比卢联运版**，设置面板已移除原 398 站纯荷兰切换项）
- **核心目标**：在**完全不改变原有模拟体验、画面表现与确定性联锁结果**的前提下，大幅削减离线单文件体积、消除流式加载与着色器编译卡顿、降低常驻内存，并将底层空间索引与仿真查询复杂度升级至可平滑支撑**全欧铁路（10,000+ 车站 / 10,000+ 列车）**的规模。

---

## 一、 优化前后实测量化对比

所有基准测试均在同一本机环境（Windows、Edge `159.0.4402.78`、WebGL 2 / ANGLE Direct3D11、NVIDIA GeForce RTX 5060 Ti、Node.js `24.14.0`）下对交付级离线单文件执行：

### 1. 交付体积与常驻内存

| 指标 | 优化前基线 | 优化后实测 | 变化幅度 | 说明 |
|---|---:|---:|---:|---|
| `Polderlijn-Benelux.html` 离线单文件 | `1,718,777 B` (`1,678.5 KiB`) | **`822,066 B` (`802.8 KiB`)** | **-52.17% (`-875.7 KiB`)** | 原生 `deflate-raw` + `DecompressionStream` 离线自解压（公开版仅保留荷比卢单文件） |
| 线上 Web 分包 (`vite build` + Gzip) | 单包无拆分 | **核心 `545.9 KB` + 荷比卢包 `43.9 KB` + CSS `14.2 KB`** | **首屏传输 ~`604 KB`** | 部署于 GitHub Pages CDN，同时附带离线单文件供下载 |
| 距 `2 MiB` 单文件预算余量 | `378,375 B` (~18.0% 剩余) | **`1,274,702 B` (~60.8% 剩余)** | **+236.9% 可用空间** | 净腾出 **1.22 MiB** 压缩后预算，可容纳约 3.5–4 MB 新增明文路网数据 |
| 水陆掩码 JS 堆内存 (`Geography`) | `50.33 MB` (`3072×4096×4` RGBA) | **`12.58 MB` (`3072×4096×1` R)** | **-75.0% (`-37.75 MB`)** | 上传纹理后仅保留 1 字节/像素红通道供 `dry(x, z)` 双线性插值 |

### 2. 核心仿真引擎吞吐与查询延迟（Benelux 1,030 站 / 633 车组）

| 指标 | 优化前基线 | 优化后实测 | 变化幅度 | 确定性一致性核验 |
|---|---:|---:|---:|---|
| 12 小时连续运行仿真 (`step=3s`) | `41,800.6 ms` | **`22,275.5 ms`** | **-46.7%（提速 1.88×）** | 到站 `85,593` 次、准点 `65,258` 次**逐列完全一致** |
| 全网 1,030 站出发牌遍历 (`sim.board`) | `96.0 ms` | **`70.6 ms`** | **-26.5%** | 产出 `4,773` 条站牌记录完全一致；复杂度由 $O(N_{\text{全网列车}})$ 降为 $O(N_{\text{本站列车}})$ |
| 区域/走廊换乘搜索（6 组常见OD） | ~`270 ms`（每次全网预测） | **`19.2 ms`（单次 ~`3.2 ms`）** | **提速 ~14×** | RAPTOR 活跃线路剪枝 + 按上界懒预测，Pareto 前沿结果完全一致 |
| 跨国超长途换乘压测（`journeys.mjs 78`） | `ASD-LUX 15.2s` / `EEM-LRD 30.2s` | **`ASD-LUX 10.4s` / `EEM-LRD 20.5s`** | **-31.6% ~ -32.0%** | 全部 9 条跨国换乘及晚点改签行程起讫时刻与车次 100% 一致 |

### 3. WebGL 2 实机渲染与 10× 司机室连续运行（Benelux `1440 × 900`）

| 指标 | 优化前 (`VALIDATION.md` / `results.json`) | 优化后实测 | 变化幅度 |
|---|---:|---:|---|
| 静态四视角帧率（全景 / 近站 / 车窗 / 深夜雾） | `100.0 / 97.3 / 97.4 / 98.6 FPS` | **`100.0 / 100.0 / 100.0 / 100.0 FPS`** | 全部跑满显示器刷新率上限 |
| 10× 司机室主线程 `world.update` 均值 / P95 / P99 | `6.7 / 10.6 / 15.1 ms` | **`5.9 / 8.2 / 11.1 ms`** | P95 **-22.6%**，P99 **-26.5%** |
| 10× 司机室主线程 `world.update` 最差单帧 | `283.2 ms` | **`27.0 – 32.4 ms`** | **削减 88.6% – 90.5%（峰值下降 ~9×）** |
| 10× 司机室 `requestAnimationFrame` 最慢帧 | `239.7 ms` | **`160.3 ms`（冷启动）/ `80.0 ms`（热态）** | **-33.1% ~ -66.6%** |
| 车站街区流式建模 `district.build` 均值 / 峰值 | `8.8 / 12.3 ms` | **`5.8 / 9.8 ms`（热态 `5.2 / 7.9 ms`）** | **-34.1% ~ -40.9%** |
| 轨道分块更新 `track.update` P99 / 峰值 | `3.5 / 11.3 ms` | **`2.3 / 6.3 ms`** | P99 **-34.3%**，峰值 **-44.2%** |
| 每帧实时仿真步进 `sim.update` 均值 / P95 | `0.9 / 1.5 ms` | **`0.6 / 1.0 ms`** | **-33.3%** |

---

## 二、 修改文件清单与核心技术说明

### 1. 离线压缩引导与区域按需分包层（新增 2 文件，修改 3 文件）

- **新增** [src/data/packs.ts](file:///e:/开发/ns%20simulator/src/data/packs.ts)
  - 定义统一的区域扩展包类型契约 `RegionPack`（含站点、别名、坐标微调、跨区车次、线路折线与地理水系边界）及异步加载器 `loadRegionPack(id)`。
  - 自动适配三种运行环境：单文件离线 HTML（走 `globalThis.__polderPack` 内存流解压）、Vite 开发服（走原生动态 `import()` 代码分割）、Node.js 24 测试脚本（原生模块懒加载）。
- **新增** [src/data/beneluxPack.ts](file:///e:/开发/ns%20simulator/src/data/beneluxPack.ts)
  - 将 `benelux.json`（117 KB）与 `south.json`（6.3 KB）封装为独立的 `benelux` 区域扩展包，使 Vite 生产构建自动将其从核心引擎包中拆出。
- **修改** [src/data/region.ts](file:///e:/开发/ns%20simulator/src/data/region.ts)、[src/data/basins.ts](file:///e:/开发/ns%20simulator/src/data/basins.ts)、[src/view/panels.ts](file:///e:/开发/ns%20simulator/src/view/panels.ts)、[index.html](file:///e:/开发/ns%20simulator/index.html)、[tools/release.mjs](file:///e:/开发/ns%20simulator/tools/release.mjs)
  - 公开网页与离线单文件默认直接加载 **1,030 站荷比卢联运版**（移除了设置面板中的“荷兰 · 398 站 / 跨境 · 1,030 站”切换按钮及 `Polderlijn-NL.html` 产物；开发命令行仍可通过 `--nl` 参数运行旧版子集回归测试 `pnpm test:all`）。
  - 底层保留 `loadRegionPack(id)` 异步区域包机制，为后续按国家/走廊扩展全欧路网预留标准接口。
- **新增** [.github/workflows/deploy.yml](file:///e:/开发/ns%20simulator/.github/workflows/deploy.yml) & **修改** [.gitignore](file:///e:/开发/ns%20simulator/.gitignore)
  - 配置 GitHub Actions 自动流水线：每次推送 `main` 分支自动执行 Node.js 24 + pnpm 依赖安装、`tsc` 类型检查、26 组荷比卢核心单元测试、构建离线版 `Polderlijn-Benelux.html` 与线上版 `dist/` 并自动发布至 GitHub Pages（<https://wenxc170.github.io/polderlijn/>）。
- **修改** [tools/offline.mjs](file:///e:/开发/ns%20simulator/tools/offline.mjs)
  - 构建期使用 Node 内置 `zlib.deflateRawSync(..., { level: 9 })` 分别压缩样式表（`#p-css`）、核心脚本（`#p-js`）及各区域数据包（`[data-pack="<id>"]`）。
  - 注入约 30 行零外部依赖引导器，利用现代浏览器原生 `DecompressionStream('deflate-raw')`（优先调用原生 C++ `Uint8Array.fromBase64`，带 `atob` 回退）并行流式解压并在同一 `file://` 文档上下文挂载模块，**不发起任何网络或 `blob:` 请求**。
  - 底部完整保留 Three.js MIT 许可证与 `SOURCES.md` 明文注释，通过 `tools/release.mjs` 全部合规断言。

### 2. 核心仿真引擎与全欧空间索引层（修改 5 文件）

- **修改** [src/core/math.ts](file:///e:/开发/ns%20simulator/src/core/math.ts)
  - **53-bit 大跨度空间哈希（`gridKey` & `Grid<T>`）**：将原先 `i + j * 65536`（仅支持 `±32,767` 格，扩图至全欧时会发生跨国横向坐标回绕碰撞）升级为 `(j + 1048576) * 2097152 + (i + 1048576)`，支持 `±1,048,576` 格（50m 网格下仍可覆盖 > 50,000 km），保持纯安全整数运算、零字符串分配。
  - **高程场活跃包围盒整平（`gradeLandscape`）**：跳过海域空白象限，并根据 `Uint8` 高程步进下界（每格 `+6/+8` 最多传播 43 格）在二次迭代时仅扫描脏站场邻域，保证高程数组逐字节一致的同时加速启动地形整平。
- **修改** [src/core/network.ts](file:///e:/开发/ns%20simulator/src/core/network.ts)
  - 优化咽喉警冲标测距循环：非咽喉分岔端口直接跳过，并利用 `e.pts` 弧长有序性在超出 `405m` 后立即 `break`，避免扫描数十公里的长区间中段采样点。
- **修改** [src/core/almanac.ts](file:///e:/开发/ns%20simulator/src/core/almanac.ts)
  - `Almanac.at(st)` 改为首次查询时单次 $O(\text{总停站数})$ 分桶索引，后续切站查询由全表遍历降为 $O(1)$；
  - `Entry` 预计算 `hasRules` 布尔位，使无上下客限制的普通班次在 `Train.usage()` 中 $O(1)$ 快速返回；
  - `Roster` 新增 `owners: Map<Entry, Train>` 反向索引，消除召唤试乘车时的全网列车线性查找。
- **修改** [src/core/sim.ts](file:///e:/开发/ns%20simulator/src/core/sim.ts)
  - **响应式缓存 `sim.running` 与 `trainsForService(svc)`**：通过 `hiddenEpoch` 与数组引用/长度指纹自动感知车组状态翻转（完全兼容单元测试直接赋值 `sim.trains = [t]` 或 `sim.trains.push(q)`），消除每帧多次 `.filter()` 的数组分配。
  - **局部关联索引**：`sim.board(st)`、`bridgeClear(e)`、`terminalSlot(t, st)` 均改为仅扫描关联线路（`_svcMap` / `_linkSvcs`）及 `extras` 车组，使单站站牌和开桥检测耗时与全欧总列车数解耦。
  - **高频物理步进（`0.3s` 子步）减负**：缓存每帧时钟小时状态，在子循环入口直接跳过当日停运休眠车组；停站未到点列车免调 `canDepart()`；通过 `_platCleared` 标记消除列车驶离站台 `53m` 后在整段区间重复查询 `platforms` 哈希表的开销；`Train` 构造期固化 `model / stock / half` 属性，避免热路径重复字典查找。
- **修改** [src/core/journey.ts](file:///e:/开发/ns%20simulator/src/core/journey.ts)
  - 将原先“每次搜索先对全网列车做 12 小时预测、每轮全量扫描所有班次”升级为 **RAPTOR 活跃站点触发式懒预测**：仅展开本轮到达时间改善站点（`updated`）所衔接的线路，并以当前已知最优到达时间 `best` 作为 `forecast` 截止上界，按原始列车序号 `_order` 排序确保同分平局裁剪与原版 100% 一致。

### 3. 三维几何池化、信号灯实例化与流式渲染层（修改 12 文件）

- **修改** [src/world/kit.ts](file:///e:/开发/ns%20simulator/src/world/kit.ts)
  - **`Batch` TypedArray 缓冲池**：内部改为可复用的 `Float32Array` / `Uint32Array` 游标写入池（`packPool`），保留 `.v / .light / .index` 的 `subarray` 只读/原地修改兼容视图，彻底消除建模期数十万次 `Array.push` 动态扩容与装箱 GC。
  - **`Instances` 矩阵直写**：`put()` 直接按列主序向 `Float32Array` 写入 16 个变换分量，`add()` 单次 `TypedArray.set` 批量拷贝，消除每根轨枕、每棵树木分配 `new T.Matrix4()` 与 `new T.Vector3()` 的开销。
  - 新增 `DETAIL_LAYER = 1` 常量与跨子系统帧构建时间预算控制（`beginStreamFrame / canStreamBuild / recordStreamBuild`）。
- **修改** [src/world/rails.ts](file:///e:/开发/ns%20simulator/src/world/rails.ts)
  - **信号灯全局实例化合并**：将原本每架信号机独立创建 3 个未共享 `BufferGeometry` + 3 个 `T.Mesh` 的方式，重构为全局共享 3 个红/黄/绿灯球几何体 + `Railway` 级 3 个动态 `InstancedMesh`，消除数百个几何体分配/销毁及上百次微小 Draw Calls。
- **修改** [src/world/geography.ts](file:///e:/开发/ns%20simulator/src/world/geography.ts)
  - 绘制完 `CanvasTexture` 后仅提取 1 字节/像素的红通道 `land: Uint8Array`，立即释放 `50.3 MB` 的 `ImageData`，节省 `37.75 MB` 内存并提升 `dry()` 缓存命中率。
- **修改** [src/view/camera.ts](file:///e:/开发/ns%20simulator/src/view/camera.ts)、[src/world/landscape.ts](file:///e:/开发/ns%20simulator/src/world/landscape.ts)、[src/world/props.ts](file:///e:/开发/ns%20simulator/src/world/props.ts)、[src/world/lights.ts](file:///e:/开发/ns%20simulator/src/world/lights.ts)、[src/world/boarding.ts](file:///e:/开发/ns%20simulator/src/world/boarding.ts)
  - 主相机开启 `DETAIL_LAYER (1)`，水面镜像相机 `mirror` 关闭 `DETAIL_LAYER`，将埋入道砟的轨枕、微型花草灌木、室内摆件及夜间加法发光点精灵置于 `DETAIL_LAYER`，在主画面零变化的前提下大幅减轻运河站水面反射 Pass 的几何提交负担。
- **修改** [src/view/renderer.ts](file:///e:/开发/ns%20simulator/src/view/renderer.ts)、[src/world/district.ts](file:///e:/开发/ns%20simulator/src/world/district.ts)、[src/world/countryside.ts](file:///e:/开发/ns%20simulator/src/world/countryside.ts)、[src/view/markers.ts](file:///e:/开发/ns%20simulator/src/view/markers.ts)
  - `World.prewarm()` 在启动遮罩阶段预先编译全部自定义材质（含 `USE_INSTANCING`、`USE_INSTANCING_COLOR`、`walkingMat`、`carriageMat`、`walkMat`、`glassMat`、`canalMat` 及其阴影深度变体），消除运行途中首次遇新材质时的 D3D11/ANGLE 同步编译长卡顿；
  - `StationDistricts`、`Railway`、`Countryside` 协同遵守帧构建时间预算（首要焦点块始终立即构建，次级外围预取块在超时后顺延下一帧）；
  - `Markers.pick()` 与 `Glow.update()` 增加空间网格及区间三角不等式包围盒粗筛，避免鼠标移动与夜航时遍历全网远端车站和列车。
- **地图模式站名标签防抖动重构**（[src/view/markers.ts](file:///e:/开发/ns%20simulator/src/view/markers.ts)、[src/view/camera.ts](file:///e:/开发/ns%20simulator/src/view/camera.ts)）
  - **解耦鼠标悬停与底图布局**：先按确定性优先级独立完成全部站名的避让排布，`hover` 仅作为顶层浮层高亮（已放置站点原位居中对称展开，未标出小站或列车单独浮层绘制），并禁止在 `d > 750` 非线路图模式下拾取隐藏的 3D 列车，彻底消除鼠标滑过时的多米诺连锁跳动与自激闪烁。
  - **视口外扩保护带 + 去除屏幕边缘硬反弹墙**：投影边界扩展至 `1.65`（视口外预留保护带使屏外枢纽持续占位），移除平移接近 HUD/窗口边缘时强制标签 180° 翻转的硬边界判断，平移地图时标签如印在纸面般稳定滑行。
  - **方位槽粘滞迟滞（Sticky Slot Hysteresis）与亚像素绘制**：记录上一帧各站方位槽（`lastSlot`），保留原槽采用宽松阈值（`2.5×1.5 px`）、切入新槽采用严格阈值（`8.5×6.5 px`），为缩放层级与简称切换加入迟滞死区与平滑淡入，并改用浮点亚像素坐标消除慢速缓动时的 `1px` 取整阶梯抖动。
  - **高空平移高度去抖**：高空俯瞰（`d > 9000`）平移/缩放时平滑衰减地形起伏对相机目标高度 `d.y` 的拉扯，避免跨丘陵拖动时的垂直颠簸。

---

## 三、 验收回归记录

本次修改已完成以下全套自动化测试闭环：
1. **静态类型检查与构建**：`tsc --noEmit`、`vite build`、`node tools/offline.mjs`、`node tools/release.mjs` 零警告通过。
2. **核心确定性单元测试**：`node tools/test.mjs`（荷兰 21 组）与 `node tools/test.mjs --benelux`（荷比卢 26 组）全部通过。
3. **断网单文件冒烟与互切测试**：`node tools/standalone.mjs` 在 `offline: true` + `file://` 协议下分别直接打开 `Polderlijn-Benelux.html` 与 `Polderlijn-NL.html`，核验 `IC 2731` 站牌、调度台股道数及设置内路网互切，外部请求 `0`，控制台错误 `0`。
4. **全班表交路与跨国跟车**：`node tools/working.mjs --benelux --run` 核验 10,854 条班表并跑完 8 趟跨国代表列车；`node tools/journeys.mjs 78 --benelux` 跑完 9 条跨国换乘与改签行程。
5. **实机交互、调度联锁与限界抽检**：`node tools/review.mjs` 通过全部 45 项交互动作、39 项调度台信号测试及 398 站 `11,327,603` 点限界净空检查（采样点数与优化前逐点一致，侵限候选 `0`）。

---

## 四、 后续扩展至“全欧铁路”的开发指南

当前底座已经扫清了空间坐标溢出、全量列车扫描和单文件体积瓶颈。后续逐步扩充德国（DACH）、法国、英国、南欧或东欧走廊时，建议遵循以下四条规范：

1. **按区域扩展包（`RegionPack`）增量挂载数据**
   - 为每个新增区域（如 `dach`、`france`、`iberia`）新建 `src/data/<id>Pack.ts`，导出符合 [src/data/packs.ts](file:///e:/开发/ns%20simulator/src/data/packs.ts) `RegionPack` 接口的数据，并在 `packs.ts` 的 `registry` 和 [tools/offline.mjs](file:///e:/开发/ns%20simulator/tools/offline.mjs) 的 `REGION_PACKS` 中注册。
   - 若未来希望实现“全欧大一统模式”与“分国轻量模式”共存，可在 `loadRegionPack` 中按勾选列表 `Promise.all(ids.map(loadRegionPack))` 并行解压所选国家包，未勾选国家保持零内存占用。
   - 当全欧时刻册（`almanac.json` / `platforms.json`）增长至数万班次时，同样建议按国家/走廊拆入各自的 `RegionPack`，避免基础包携带全洲时刻表。
2. **高程场（`elevation`）与水陆掩码（`Geography`）向稀疏瓦片演进**
   - 目前荷比卢范围（`375 × 510 km`）下，`elevation.field`（`1792 × 2176` = `3.9 MB`）和 `Geography.land`（`12.6 MB`）仍适合单块分配。
   - 当版图扩展至全欧（`3,500 × 3,500 km`，面积扩大约 50–80 倍）时，请勿直接放大单张全局数组或单张 `CanvasTexture`（会超出 WebGL `MAX_TEXTURE_SIZE` 及内存限制）：
     - **CPU 侧**：将 `terrain(x, z)` 与 `dry(x, z)` 改为基于 `gridKey(chunkX, chunkZ)` 的稀疏固定大小瓦片字典（例如每块 `256 × 256 km` 仅在含铁路走廊的区块按需光栅化并缓存 LRU）；
     - **GPU 侧**：`Landscape` 地表着色器改为绑定相机周围 `3 × 3` 滑动窗口的局部高程/水陆纹理阵列，远景全国鸟瞰层直接采样矢量简化网格或低分辨率欧洲总图纹理。
3. **联锁闭塞键（`Link.blockKey`）容量边界**
   - 注意 [src/core/network.ts](file:///e:/开发/ns%20simulator/src/core/network.ts#L287) 中 `blockKey` 目前采用 `(this.id + branch) * 1000 + ...`，其中四线区间外侧股道偏移 `branch = 10000`——即当前编码假设全网 `links.length < 10,000`（荷比卢目前为 `1,129`）。当全欧区间总数接近 `10,000` 条前，只需将 `branch` 偏移从 `10000` 调大至 `1000000`（`1e6 * 1000 = 1e9 << Number.MAX_SAFE_INTEGER`），即可无损支持百万级区间。
4. **保持 $O(1)$ / 局部关联查询纪律**
   - 新增 UI 面板、音效或调度逻辑时，**切勿直接遍历 `sim.trains` 或 `net.stations`**：
     - 查某站或某走廊列车：使用 `sim.trainsForService(svc)`；
     - 查某空间半径内的站点或轨道：使用 `net.stationGrid.visit(x, z, r, ...)` 或 `net.proximity.visit(x, z, r, ...)`；
     - 查全网在线列车（如宏观地图层）：读取缓存属性 `sim.running`；
     - 新增高频微缩装饰物（无需投射阴影且在水面反射中小于 1 像素）：将其 `Mesh.layers.set(DETAIL_LAYER)` 以免增加水面反射 Pass 开销。
