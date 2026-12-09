# UI Taste Vault 演进日志

## v3.0（2026-12-09）— 资深前端设计总监活体交付协议
- **治愈「平面线框死板症」**：在 `core/craft-heuristics.md` 扩充至 **26 条代码级工艺硬底线**（新增反隐性 AI 味 21–23 条 + 反平面线框死板 / 破横切宣传单 / 物理动效生命力 24–26 条）。
- **独立盲审与真机多视口 QA 闭环**：落地 `tools/qa-render.mjs`（`vault-cli.mjs qa`），自动启动本地无头 Chrome/Edge 对桌面 `1440×900`（首屏 / 中段 / 页尾）与移动 `390×844` 执行零溢出、零遮挡、零裂图、WebFont 真加载校验，并配合独立盲审裁判把关（`< 90` 分静默返工）。
- **全局设计总监 Skill 升级至 v3.0**：同步收录于 `skill/ui-taste-engine/SKILL.md`，内建五道强制自主交付闸门（产品基因分诊 → 活站解构 → 工艺底线与手术协议 → 真机 QA + 盲审闭环 → 克制交付）。
- **交付旗舰活体原型示范**：新增 `examples/ziwei-celestial-workbench/`（玄砚曜石 × 拉丝暖金活体星仪工作台，支持一键切换素宣日览、物理弹簧胶囊导航、大限/流年动态四化叠盘、三方四正动态 SVG 绘线、交互式 1990 成都真太阳时拨盘、流式追问与侧滑原典抽屉，独立盲审二轮 **94 / 100** 通过）。

## v1.0（2026-12-08）— 全局审美内核与抓站工具链起步
- 建立 `$0` 成本、零 npm 依赖的统一语义 Token 契约（`core/tokens.contract.css`）、8 条反 AI 味红线与 100 分独立裁判量表（`core/anti-slop.md`）、保功能 AI 布局整容手术协议（`core/layout-surgery-protocol.md`）。
- 沉淀 10 套风格基因（8 套内置 + `09-tesla-wrap`、`10-jdesign-portfolio` 两套真实外站扒取）与离线统一换肤预览台（`preview/studio.html`）。
- 落地 `tools/extract-style.mjs`（支持 Tailwind v4 `oklch/oklab` 归一化与开屏重拍）与 `tools/deep-inspect.mjs`（全页 5 停靠点深度扫描）。
- 完成首个 4 件套完整设计语言包与 1:1 复刻母板：`languages/jdesign/`（含 `languages/jdesign/replica/`）。
