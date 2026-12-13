# UI Taste Vault

试验版入口 · [设计参考库](skill/ui-taste-explore/library/index.html) · [维修店三稿盲选](examples/repair-study/index.html)（在本地浏览器打开） · [按需检索](skill/ui-taste-explore/references/design-sources.md) · [实施计划与对照实验](DESIGN-PLAN.md)

一套 **零外部 API 付费、零 npm 依赖、自带真机多视口 QA 与独立盲审闭环** 的个人前端审美内核与 **设计总监作业协议（v3.0）**。

它的目标不是「攒几百套换皮模板」，而是把 **10 年一线前端设计总监的判断力、工艺底线、扒站解构工具与真机验尸流程** 固化成可跨项目复用的工程资产，让 AI Agent 从「先交 55 分毛坯等用户手把手改」进化为「自主决策、静默返工、一次交付 ≥ 90 分活体高定成品」。

---

## 核心定位：它解决什么问题？

1. **既灭「AI 模板味」，也灭「平面线框死板症」**
   - 普通 AI 容易产出蓝紫渐变 + 三列图标卡片的廉价 SaaS 模板；
   - 过度「反 AI」又容易矫枉过正，产出全直角 1px 黑线框、毫无材质与动效生命力的静态 PPT。
   - 本仓库通过 `core/anti-slop.md`（8 条硬红线 + 100 分独立量表）与 `core/craft-heuristics.md`（26 条代码级微观工艺与物理动效红线），同时锁死两条边界。
2. **真机多视口自动 QA + 独立盲审门禁**
   - 通过 Node 24 原生 `WebSocket` + 本地无头 Chrome / Edge CDP，一行命令完成桌面 `1440×900`（顶/中/底三屏）与移动 `390×844` 渲染，自动检测 **横向溢出（`overflowX`）、固定顶栏遮挡（`overlaps`）、裂图（`brokenImages`）、WebFont 真实加载状态**；
   - 配合独立盲审裁判按 100 分制打分，**< 90 分不向用户交稿，静默返工复检**。
3. **保功能 AI 布局整容**
   - 改造存量 React / Next.js / Vue / 原生 HTML 项目时，先签 `core/layout-surgery-protocol.md`「功能冻结清单」（锁死事件、状态、API、路由与表单字段），只重构表现层布局语法、材质层次与交互手感，确保零业务破坏。

---

## 仓库目录结构

```text
ui-taste-vault/
├── core/                                # 审美内核与工程硬规范
│   ├── tokens.contract.css              # 全库统一语义 Token 契约（6 组 --ut-* 变量）
│   ├── craft-heuristics.md              # 26 条代码级工艺底线（含反隐性 AI 味与 v3.0 活体动效红线）
│   ├── anti-slop.md                     # 8 条零容忍 AI 味红线 + 100 分独立视觉裁判量表
│   └── layout-surgery-protocol.md       # 保功能 AI 布局整容手术协议（功能冻结清单 + 双线验收）
├── skill/
│   └── ui-taste-engine/
│       └── SKILL.md                     # Antigravity 全局设计总监 Skill（v3.0 五道自主交付闸门）
├── tools/                               # 零 npm 依赖本地 CLI（Node 24+ 原生 fetch / WebSocket）
│   ├── vault-cli.mjs                    # 统一命令行入口
│   ├── build-tokens.mjs                 # 风格导出（theme.tokens.css + DESIGN.md）与预览台同步
│   ├── extract-style.mjs                # 任意网址 / 本地 HTML 视觉基因提取器（支持 OKLCH 归一化）
│   ├── deep-inspect.mjs                 # 标杆网站全页 5 停靠点滚动与 sticky/fixed 结构扫描
│   └── qa-render.mjs                    # 桌面 + 移动 4 视口真机截屏与溢出/遮挡/字体硬审计
├── styles/                              # 风格基因库（JSON）与注册表
│   ├── catalog.json                     # 已注册 10 套风格基因目录
│   ├── 01-swiss-industrial.json ...     # 8 套内置前卫风格 + 2 套真实外站扒取基因
│   └── captures/                        # 参考站提取双屏截图与结构报告
├── languages/
│   └── jdesign/                         # 标杆参考站完整 4 件套设计语言包与 1:1 复刻母板
│       ├── tokens.css                   # 完整视觉变量
│       ├── components.md                # 6 大招牌交互组件原语拆解
│       ├── site-patterns.md             # 全站 5 类页面布局映射
│       ├── ziwei-live-audit.md          # 存量站点逐页诊断示例
│       └── replica/                     # 可直接双击运行的 7 区块高保真复刻演示页
├── examples/
│   └── ziwei-celestial-workbench/       # v3.0 旗舰活体工作台示范（独立盲审二轮 94 / 100）
│       ├── index.html                   # 零构建单页多视图交互原型（排盘/合盘/原典/主星/档案）
│       ├── styles.css                   # Double-Bezel 曜石暖金 × 素宣日览双主题材质系统
│       └── data.js                      # 静态演示数据集
├── preview/
│   ├── studio.html                      # 离线统一换肤预览台（支持 10 套风格实时切换对比）
│   └── styles-bundle.js                 # 预览台自动同步数据包
├── PROGRESS.md                          # 版本演进日志（v1.0 → v3.0）
└── README.md
```

---

## 环境要求

- **Node.js `>= 24`**（使用内置 `fetch` 与全局 `WebSocket`，无需 `npm install`）
- **本地 Chrome 或 Edge 浏览器**（`extract` / `inspect` / `qa` 命令通过本地 CDP 无头拉起；脚本会依次探测 `CHROME_PATH` 环境变量、Windows / macOS / Linux 常见安装路径与 `PATH`，都找不到时用 `CHROME_PATH` 显式指定 Chromium 内核浏览器可执行文件）

---

## 快速上手

### 1. 直接在浏览器打开内置成品与预览台（零构建）

| 入口文件 | 说明 |
| :--- | :--- |
| `examples/ziwei-celestial-workbench/index.html` | **v3.0 旗舰活体工作台示范**（盲审 94/100）：曜石暖金 / 素宣日览一键切换、浮岛弹簧导航、实时经度时差起盘台、大限/流年动态四化叠盘、三方四正动态 SVG 绘线、1990 成都真太阳时交互拨盘、流式追问与侧滑原典抽屉 |
| `languages/jdesign/replica/index.html` | **标杆站点深度复刻母板**：完整 7 区块滚动编排、Sticky 叠卡、悬浮胶囊 Dock 与微交互复刻 |
| `preview/studio.html` | **离线统一换肤预览台**：一键在 10 套风格基因间切换，实时对比同一套组件的材质、排版与色阶，并支持复制 CSS Token |

### 2. CLI 工具链速查

在仓库根目录执行（Windows PowerShell / 终端均可）：

```powershell
# 查看当前已收录的 10 套风格基因
node tools/vault-cli.mjs list

# 查看某套风格完整 JSON 基因
node tools/vault-cli.mjs show 01-swiss-industrial

# 将指定风格导出为 theme.tokens.css + DESIGN.md 到目标目录
node tools/vault-cli.mjs export 08-kyoto-editorial --out ./my-theme

# 扒取任意网址（或本地 HTML）的视觉基因并自动注册到目录与预览台
node tools/vault-cli.mjs extract "https://example.com" --slug my-ref --name "参考站风格" --category "产品站" --register

# 对标杆网站做全页 5 停靠点深度滚动扫描（提取 sticky/fixed/交互结构）
node tools/vault-cli.mjs inspect "https://example.com" --slug my-ref

# 真机多视口视觉 QA 审计（默认桌面 1440×900 顶/中/底 + 手机 390×844）
node tools/vault-cli.mjs qa "./examples/ziwei-celestial-workbench/index.html" --out ./_qa

# 自定义视口（桌面应用 / 浮窗按真实窗口尺寸审计）
node tools/vault-cli.mjs qa "http://127.0.0.1:1420/#island" --out ./_qa --viewport "island:264x42,workbench:1060x700"

# 修改 styles/catalog.json 后重新同步离线预览台数据包
node tools/vault-cli.mjs sync-preview
```

> `qa` 命令会在 `--out` 目录输出每个视口的 `qa-<label>-top.png`（可滚动页面另有 `-mid.png` / `-bottom.png`）与 `qa-report.json`，终端直接打印各视口的横向溢出像素、遮挡数、裂图数、空白渲染标记、控制台报错/未捕获异常与已加载 WebFont 列表。
>
> 浏览器不在默认探测路径时，用环境变量 `CHROME_PATH` 指向 Chromium 内核浏览器可执行文件。

---

## 内置风格基因目录（10 套）

| Style ID | 模式 | 主强调色 | 适用场景 | 风格名称 |
| :--- | :---: | :---: | :--- | :--- |
| `01-swiss-industrial` | `light` | `#FF4D00` | 工具站 | 瑞士精密工业仪器 |
| `02-neo-arcade` | `dark` | `#D9FF00` | 游戏站 | 赛博战术机能粗野 |
| `03-archival-index` | `light` | `#D9381E` | 导航站 | 新包豪斯档案索引 |
| `04-velour-sculpture` | `dark` | `#E6C79C` | 先锋产品站 | 雕塑光影与胶片暗曜 |
| `05-crt-terminal` | `dark` | `#FFB000` | 极客工具站 | 复古磷光 CRT 终端 |
| `06-cad-blueprint` | `dark` | `#FFE066` | 工程与文档站 | 建筑蓝图 CAD 工程图纸 |
| `07-tokyo-zine` | `light` | `#FF2E93` | 潮流与内容站 | 东京粗野独立杂志 Zine |
| `08-kyoto-editorial` | `light` | `#2E6F56` | 桌面软件与阅读 | 京都暖石与草木纸感 |
| `09-tesla-wrap` | `dark` | `#FAFAFA` | 3D 交互工具站 | 暗曜展台工业极简（外站扒取） |
| `10-jdesign-portfolio` | `dark` | `#BFEE16` | 先锋作品集 | 暗墨衬线叠卡展陈（外站扒取） |

---

## 配合 Agent Skill 使用（`ui-taste-engine` v3.0）

仓库内置了配套的全局 Skill 定义：[skill/ui-taste-engine/SKILL.md](skill/ui-taste-engine/SKILL.md)。

### 安装到全局 Skill 目录

**Windows PowerShell：**

```powershell
# 1. 克隆仓库至本地任意目录（如 ./ui-taste-vault）
git clone https://github.com/sxing77/ui-taste-vault.git
Set-Location ./ui-taste-vault

# 2. 复制 Skill 至全局 skills 目录，并将 <VAULT_ROOT> 替换为当前克隆目录绝对路径
$dest = "$env:USERPROFILE\.gemini\config\skills\ui-taste-engine"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
(Get-Content .\skill\ui-taste-engine\SKILL.md -Raw) -replace '<VAULT_ROOT>', (Get-Location).Path | Set-Content "$dest\SKILL.md" -Encoding UTF8
```

**macOS / Linux：**

```bash
git clone https://github.com/sxing77/ui-taste-vault.git
cd ui-taste-vault
mkdir -p "$HOME/.gemini/config/skills/ui-taste-engine"
sed "s|<VAULT_ROOT>|$(pwd)|g" ./skill/ui-taste-engine/SKILL.md > "$HOME/.gemini/config/skills/ui-taste-engine/SKILL.md"
```

### Skill v3.0 的五道强制自主交付闸门

1. **Gate 1 · 产品基因分诊**：区分展示型（Showcase）、工具工作台（Utility）与检索目录（Directory），严禁把密集表单塞进艺术展卡或把品牌首页画成后台。
2. **Gate 2 · 风格锚定与活站解构**：有参考 URL 时自动执行 `inspect` + `extract` 解构构图比例、明暗情绪与交互原语；严守版权边界，不照搬源站商业原图与品牌文案。
3. **Gate 3 · 26 条工艺底线与保功能手术协议**：强制真 WebFont 加载、Double-Bezel / 镜面高光等微物理材质、非对称空间编排，以及至少 3 项弹簧物理动态交互（`cubic-bezier(0.32, 0.72, 0, 1)`）；存量项目改造必签功能冻结清单。
4. **Gate 4 · 真机多视口 QA 与独立盲审闭环**：交付前强制跑 `vault-cli.mjs qa`（视口可按真实窗口尺寸自定义），并由未参与写代码的独立裁判对照全部真机截图打分；**< 90 分或存在硬告警时静默返工**。
5. **Gate 5 · 专业克制交付**：清理临时 QA 目录，直接交付可交互成品与关键设计判断。

---

## 版权与使用边界

- 本仓库中的抓站与复刻工具仅用于**学习标杆站点的视觉变量、布局语法与交互动效原语**。
- 在任何对外发布的项目中，请使用自有品牌标识、原创视觉素材与合规字体授权，切勿直接复用第三方参考站的受版权保护图片、商标或文案。
