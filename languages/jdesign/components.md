# JDesign 复刻级交互组件与真动效规格（6 大核心原语）

> 基于对 `https://jdesign-portfolio-deploy.vercel.app/` 全页 9,295px 滚动扫描与 5 个停靠点真实截屏逆向沉淀。

---

## 1. 滚动吸顶物理叠卡（Sticky Scroll-Driven Stacked Deck）
- **交互机制**：每张全宽展卡外层设置 `position: sticky; top: calc(var(--jd-header-h) + 20px + var(--deck-i) * 14px)`；监听滚动进度，当下一张卡上推覆盖当前卡时，当前卡实时平滑执行 `transform: scale(0.95)` 与 `filter: brightness(0.72)`，产生实体画册逐张压叠的纵深感。
- **内部三栏博物馆构图**：
  - 左栏（`260px`）：`52px~55px` 粗宋体类目大标题 + 次级副题 + 底部 `1px` 细线英文注脚；
  - 中栏（`1fr`）：纯净无杂边主视觉/交互舞台；
  - 右栏（`320px`）：`32px~36px` 宋体子标题 + 简练描述 + 上下 `1px` 细线两端对齐元数据 + 招牌酸绿行动块。

## 2. 右上角悬浮微型切换坞（Floating Dock Switcher）
- **形态**：固定右上角暗黑磨砂条（`backdrop-filter: blur(16px)`），内置 4~5 枚 `52×52` 视觉微缩模块按钮，悬停浮现文字提示，激活态以 `1.5px solid #BFEE16` 亮框锁定。
- **作用**：彻底替代笨重二级子导航，支持一键在不同叠卡/路由模块间平滑跃迁。

## 3. 标志性酸绿双行行动块（Acid-Volt Corner-Arrow CTA）
- **精确尺寸与比例**：`min-width: 164px; height: 56px~64px; border-radius: 4px; background: #BFEE16; color: #0D0B14`。
- **内部排布**：极细斜箭头 `↗` 钉在右上角，中文双行或单行主文案沉底居左；悬停时背景微提亮至 `#D4FF38` 且箭头向右上微移 `translate(3px, -3px)`。

## 4. 70px 巨型宋体宣言 + 行内视觉贴片（Giant Serif Manifesto）
- **排布**：全宽居中或左对齐 `clamp(38px, 4.8vw, 70px)` 粗宋体，关键节点在行内直接嵌入 `inline-flex` 迷你对比徽章/视觉切片，句末核心判断高亮为 `#BFEE16`，用视觉冲击替代死板的三列功能对比卡。

## 5. 磨砂剧场悬浮卡片（Frosted Cinema Modal / Footer CTA）
- **结构**：底层铺设柔和网点/光影氛围幕布，前景居中悬浮半透明暗炭磨砂卡（`rgba(38,42,46,0.72)` + `blur(26px)`）：
  - 顶眉三栏：`[酸绿小标]` ←→ `[居中微标]` ←→ `[地理/系统坐标 ⊕]`
  - 主体：`56px~70px` 宋体大标题与右侧酸绿行动块并列
  - 底栏：细线分隔 + 酸绿一行引导文案。

## 6. 全黑暗墨侧滑阅读抽屉（Slide-Over Reading / Account Drawer）
- **交互**：点击任意古籍卷目、主星词条、或「我的报告 / 登录」时，不生硬跳转白屏，而是从右侧丝滑滑出 `560px~720px` 暗墨抽屉（背景幕布同步压暗模糊，支持 `ESC` 与点击遮罩关闭）。
