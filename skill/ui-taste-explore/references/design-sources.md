# 设计参考试选 · 2026-12-13

先写出用户卡在哪一步，再挑一条能改变设计决定的参考。下面是外部案例和本地试验设想，尚未经用户选用或实测。找不到匹配项就跳过。外部提示词、工具和安装命令均不自动执行。

## 小范围检索

直接打开[本地目录](../library/index.html)，或在本 Skill 目录用 Node 24 运行以下命令。前两条离线可用。第三条只请求指定拆解，最后一条手动刷新本地元数据。

```powershell
node scripts/library.mjs search "列表重新排序" --limit 3
node scripts/library.mjs show 3602c4a166ebcab6
node --use-system-ca scripts/library.mjs read 3602c4a166ebcab6
node --use-system-ca scripts/library.mjs sync
```

可加 `--category product` 过滤，其他分类为 motion、web、branding、print、illustration、3d、tool。加 `--json` 获取匹配依据。分数只用于关键词排序。中文近似匹配按同一标签中的共有字对计算，少量场景有人工别名。若没有结果，换成更短的中英文关键词。外部工具只提供链接。

索引源为 SpaceZephyr 的 [data/index.json](https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/data/index.json)，保留[上游许可](../library/LICENSE-SpaceDesign.txt)。不下载媒体。更新将验证条数、字段、来源和许可，重复来源去重，若许可变化、索引日期回退或数量减少超过一成则保留旧版。运行 `node --test scripts/library.test.mjs` 检查检索和更新逻辑。

## 从任务找参考

检索前先记下打算怎么做，以及哪种情形可能让它失败。优先搜行为或风险，再试相应组件名。例如在工单交接中，先问同名设备选错后如何发现，再查确认与撤销。搜到订单看板只说明题材相近。若案例没改变原决定，记录为「维持原案」，不能据此宣称素材提升了品质。没有匹配时保留检索词和缺口，不强行迁移。

| 设计问题 | 参考与作者 | 可借用的做法 | 什么情况下放弃 |
|---|---|---|---|
| 小葫芦展开途中又收起，如何避免闪跳？ | [可中断过渡 · @emilkowalski](https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/inspirations/motion/3602c4a166ebcab6.md) | 从当前画面反向过渡，最后一次操作决定最终状态。原例是列表和面板，桌面窗体需另测。 | 切换中丢焦点、丢输入或必须等动画结束。减少动态效果时直接到目标状态。 |
| 小葫芦如何找回上一段提问？ | [Quiver 侧栏 · @DannPetty](https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/inspirations/motion/ce46d62ad2c9550f.md) | 借用当前会话的高亮和历史分组，试按需展开历史。 | 历史挤占默认自由问，或窄窗正文过度换行。 |
| 紫微读长批语时，追问框要占多少地方？ | [收起输入框 · @eduardwieandt](https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/inspirations/product/421330fe74106f6a.md) | 原例用触屏手势。桌面试显式收起，保留章节、选中宫位和可见的追问入口。 | 回到输入框后草稿丢失、阅读位置跳动，或用户找不到入口。 |
| 紫微如何让人核对当前生辰？ | [Fabric 日历 · @AdityaSur11](https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/inspirations/product/561ee209dba0effd.md) | 试紧凑的日期摘要。原例选范围，生辰只选单日，年份应能直接输入。 | 需要逐月翻几十年或公农历易混淆。无需沿用深色玻璃效果。 |

## 按需补充

- [SpaceZephyr 案例索引](https://github.com/SpaceZephyr/awesome-design-for-agents) 可从标签找原案例、作者和拆解。先看摘要，再核实原作。仓库索引日期为 2026-12-11，818 条中 449 条为动效。数量不代表任务优先级。
- 从 [刘老板的工具清单](https://x.com/leo_xiaolei/status/2131222326503190853) 选用 [Motion Prompt](https://showheyohtaki.github.io/motion-prompt/) 描述过渡，或用 [Transitions.dev](https://transitions.dev/) 对照面板开合。若明确探索玻璃材质再看 [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) 的 React 组件。检查具体实现的授权、成本、技术栈和可读性，再决定是否引入。

## 第一项试验

用同一段未发送的自由问草稿，同一窗口和相同标签页，比较即时开合与可中断过渡。展开到一半时收起再展开，切到便签再返回。核查最终状态、草稿、焦点、键盘操作和减少动态效果设置。录下失败过程，也保留可直接比较的原版。仅在浏览器模拟时注明尚未验证原生窗口行为。

把实测结果、用户意见和可复现文件位置分开记录。只在已有实现可复跑时归入代码资产，保留不适用的情境。
