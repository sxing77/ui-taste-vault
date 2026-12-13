# 紫微命盘 · 盘面与解读如何共存

用户此前否定了类似塔罗网站的视觉方案。保留现站暖石底色、中文导航、真实星曜密度，在研习与阅读两种需求之间探索。只迁移小葫芦中「多轮对话期间，哪些信息应该保持可见」的问题。

仓库 examples/ziwei-study/index.html 收录 20 张静态设计和本机首页的三处滚动截图。新稿使用 ChartWorkspace.tsx 内置示例输入，调用 lib/ziwei/algorithm.ts 的 generateChart，1990 年 6 月 15 日、午时（时辰索引 6）、女，未校正经度。结果存于 source/chart.json。四化来自项目 sihua.ts，原典摘录来自项目 lib/classics/data/gusuifu.ts，批语与回复为设计演示。现站截图展示另一公开示例，不能逐星比较。

| 设计 | 要测试的取舍 |
|---|---|
| 01 一页通读 | 目录与旁注能否减少长文阅读时的跳转？ |
| 02 原典对读 | 典籍与星曜同时呈现是否值得占用阅读宽度？ |
| 03 盘文联动 | 连续追问时保持盘面可见，右栏是否够宽？ |
| 04 三年对照 | 流年变化与本命四化是否容易区分？ |
| 05 从问题入手 | 选择话题能否帮初次使用者找到关键段落？ |

## 从入口到整站

前一轮五个入口有四个依赖大幅配图。第二轮 [入口与跨页对照](../../../examples/ziwei-study/directions/index.html) 保留同一示例资料，把第一步分别放进可编辑句子、命盘旁的资料栏和日历。句子便于通读但长字段会换行，盘面能直观预览但可能让新手误以为已有个人结果，日历方便核对公农历但跨年选择需要快捷输入。三者同时改变了布局与视觉，只能比较整套方向。

用工作台演示统一过程。蓝底白字标记选中项和主操作，浅蓝提示关联，顶部任务导航与宫位名称保持一致。看盘与追问时保留命盘，长文改用章节目录、关联宫位和返回入口。静态检查时对照“官禄宫”在这三个状态下是否可追踪。下一步可用可交互原型检查返回后是否仍定位到原宫位。

两轮均待用户评选。未做正式交互、移动端或同模型有无 Skill 的控制实验。复现静态效果图时从仓库根目录运行，使用新输出目录。

```powershell
node examples/ziwei-study/source/build.cjs ./ziwei-html
node skill/ui-taste-explore/scripts/render.mjs ./ziwei-html ./ziwei-png 1440 960 1
node examples/ziwei-study/directions/build.cjs ./entry-html
node skill/ui-taste-explore/scripts/render.mjs ./entry-html ./entry-png 1440 960 1
```
