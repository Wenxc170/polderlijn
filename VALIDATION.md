# Polderlijn · 本机验收

> 本文记录最初的双版本验收。当前 1.3 的联运版、道路与声音测试见 [1.3 交接与实测](UPDATE-1.3.md)。

2026 年 12 月 28 日在 Windows 的 Edge 159.0.4402.78、WebGL 2、NVIDIA GeForce RTX 5060 Ti 上运行。源码使用 Node.js 24.14.0、pnpm 11.25.0 和 Three.js r180。

[联运版四视角](review/Polderlijn.jpg) · [荷兰四视角](review/Nederland.jpg) · [调度台和区间事件](review/Post-T.jpg) · [沿途风景](review/Benelux.jpg)

## 直接打开

两个 HTML 各 1,718,777 字节，内容相同，文件名决定起始路网。用独立浏览器会话断网后经 `file://` 打开原文件，不带测试参数。在两版中检查 IC 2731 的 09:04 发车时间、Maastricht 方向、4b 停车分区和车站调度台的 11 条客运股道。再由设置互换路网，核对 398 和 1,030 站。未发出 HTTP 或 HTTPS 请求，未记录页面错误。

## 实机画面和输入

| 版本及视口 | 全景 FPS | 近站 FPS | 车窗 FPS | 深夜雾天 FPS | 操作检查 | 调度与班表检查 |
|---|---:|---:|---:|---:|---:|---:|
| 荷兰 1440 × 900 | 98.6 | 100.0 | 98.6 | 100.0 | 45 | 34 |
| 荷比卢 1440 × 900 | 100.0 | 97.3 | 97.4 | 98.6 | 45 | 39 |
| 荷比卢 390 × 844，双倍像素 | 100.0 | 99.8 | 100.1 | 100.1 | 45 | 39 |

通过 Playwright 在 Edge 里运行单文件，各视角稳定 900 毫秒后测 72 个动画帧。联运版另逐一打开了 46 处观景点并截图。窄屏使用同一台电脑模拟触控和像素密度。帧率受屏幕刷新率、硬件加速和窗口大小影响。自动画质会随持续负载调低反射、细节或渲染分辨率。

从阿姆斯特丹出发，在司机室以 10× 速度连续运行 22 秒。荷兰版均值 95.9 FPS，联运版 92.0 FPS，95% 的帧分别在 10.7 和 11.4 毫秒内完成。最慢单帧分别用了 89.8 和 239.7 毫秒。高速切换分区时仍可能出现短暂停顿。

操作包括切换上下层、静音车厢、司机室、站台上车、音效、线路图、乘车换乘、开桥、调令和故障恢复。联运调度检查还包含 Jette 同一车次两次进站、卢森堡停车分区、伦敦当地时间、Eurostar 上下客限制和从股道图直接试乘。两种桌面路网和窄屏测试均未记录控制台错误。

## 调度与股道

- `pnpm test:all` 通过荷兰 21 组、荷比卢 26 组。覆盖单线会车、进路冲突、闭塞、换台、夜间回库、天气、整分钟和午夜进位。模拟到站晚点少于 180 秒记作准点。
- 荷兰版 1,012 条客运股道。联运版共 2,771 条，119,350 次停靠中 118,546 次带逐车资料，包含并列候选股道。实体站台可分组的车站有 939 座。其余只列客运股道。详见[资料口径和署名](SOURCES.md)。
- 联运版逐条核对了 10,854 条班表的站序、旅客上下车规则、相邻区段和施工封锁。8,789 条匹配现有交路，1,903 条沿用同走廊通过区段，162 条用路网补齐通过区间。每条都可查阅，额外试乘同时最多六列。常规沙盘按压缩后的运行密度开行。
- 24 个模拟小时内核对联运车组的 14,093 次任务分配。发生 12,083 次车号与基础编号不同的分配，覆盖 8,246 条不同班次。核对每次折返、出入库后的运营商和停站规则。
- 逐站跟跑联运版的 TGV 2864、ICE 225、Eurostar 9114、EC 9274、IC 2756、NJ 468、ES 401、NJ 403，均到达图内终点。荷兰版另测 5 趟。用种子 78 跑完 9 条跨境及 5 条荷兰行程，包含施工绕行和错过接续后的改签。

## 连续运行与几何

| 场景 | 模拟时长 | 种子 | 到站次数 | 事件 | 准点率 | 最长连续待避 |
|---|---:|---:|---:|---:|---:|---:|
| 荷兰 | 48 h | 418891 | 118,435 | 682 | 74% | 26 分 18 秒 |
| 荷比卢 | 48 h | 742398 | 266,199 | 675 | 78% | 25 分 33 秒 |
| 荷比卢，追加试乘 | 24 h | 5073 | 170,818 | 345 | 79% | 29 分 16 秒 |

自动天气和事件开启。每 3 个模拟秒核对位置、进路、站台和闭塞所有权，每 6 秒抽样比较相邻车体。三轮未检出重复股道分配、失效闭塞、错站停车或车体重叠。追加的 88 次试乘有 85 列到达、3 列仍在途。枢纽排队或手动扣车可能造成长时间晚点。

几何检查在荷兰版和联运版分别采样 251,386 与 570,174 个点，覆盖 47 和 142 段桥梁。两版各有 9 处活动桥。另在浏览器逐站生成场景，检查站区建筑、设施和微缩车流，共取 11,327,603 和 26,254,077 个样本，未检出侵入车辆限界的候选物。离散采样无法排除所有角度的穿模。

## 复测

从源码目录运行，依赖和启动步骤见 [README](README.md)。浏览器脚本另需本机有 Edge、Chrome 或 Chromium。第一次使用新的检查名会创建输出目录。

```sh
pnpm release
pnpm test:all
node tools/standalone.mjs
node tools/review.mjs file-bxcheck map station window fog actions signals bridges clearance
node tools/review.mjs file-nlcheck map station window fog actions signals bridges clearance
node tools/review.mjs mobilefile-bxcheck map station window fog actions signals
node tools/review.mjs file-bxride profile
node tools/working.mjs --benelux --run
node tools/diagrams.mjs 24 --benelux
node tools/journeys.mjs 78 --benelux
node tools/grades.mjs --strict --benelux --water=review/runs/file-bxcheck/bridges.json
node tools/audit.mjs 48 --events --strict --seed=418891 --water=review/runs/file-nlcheck/bridges.json
node tools/audit.mjs 48 --events --strict --benelux --seed=742398 --water=review/runs/file-bxcheck/bridges.json
node tools/audit.mjs 24 --events --strict --benelux --requests --seed=5073 --water=review/runs/file-bxcheck/bridges.json
```

运行结果和截图写入 `review/runs/`。随包附上[摘要和检查记录](review/results.json)。在独立目录解压源码，复用本机已安装的锁定版本依赖，重新执行类型检查、Vite 生产构建和单文件内嵌，生成的 HTML 与交付版本逐字节相同。

