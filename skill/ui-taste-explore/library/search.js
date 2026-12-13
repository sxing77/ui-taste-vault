// Same local ranking for the browser and the Node CLI. No external requests.
const tasteSearch = (() => {
  const labels = {
    product: "产品界面",
    motion: "动效",
    web: "网页",
    branding: "品牌",
    print: "印刷与编辑",
    illustration: "插画",
    "3d": "3D",
    tool: "工具",
  };
  const tools = [
    [
      "motion-prompt",
      "Motion Prompt",
      "https://showheyohtaki.github.io/motion-prompt/",
      "看动效示范，查动作术语和实现参考。",
      "动效词库 motion vocabulary",
    ],
    [
      "transitions",
      "Transitions.dev",
      "https://transitions.dev/",
      "对照面板、菜单的开合过渡。部分服务收费。",
      "过渡 转场 panel reveal",
    ],
    [
      "glass-ui",
      "Liquid Glass UI",
      "https://liquidglass.onemorethink.dev/docs",
      "React 玻璃材质组件。选用前复查背景对比度。",
      "液态玻璃 React",
    ],
    [
      "copybook",
      "Copybook",
      "https://copybook.page/",
      "查找设计提示和评审方法，按任务筛选。",
      "提示词 prompt",
    ],
    [
      "awwwards",
      "Awwwards",
      "https://www.awwwards.com/",
      "探索网站的构图与视觉方向，另查实际操作体验。",
      "网站 创意",
    ],
  ].map(([id, title, source, summary, keys]) => ({
    id,
    title,
    source,
    summary,
    tags: keys.split(" "),
    tagsZh: [],
    category: "tool",
    creator: "外部工具",
  }));
  // Local hypotheses only. These never override category filtering.
  const notes = {
    "3602c4a166ebcab6": [
      "连续开合 窗口收起 窗口展开 反向过渡 闪跳 rapid toggle",
      "试从当前位置反向过渡。若丢焦点、丢草稿或阻塞操作，就保留即时开合。",
    ],
    ce46d62ad2c9550f: [
      "会话历史 历史记录 找回提问 聊天记录 侧栏 chat history",
      "试按需展开并标出当前会话。窄窗若挤占自由问，放弃常驻侧栏。",
    ],
    "421330fe74106f6a": [
      "追问框 隐藏输入框 长文阅读 批语阅读 收起输入框 hide input",
      "试收起输入框，把空间留给正文。若找不到追问入口或丢失阅读位置，就保留常驻入口。",
    ],
    "561ee209dba0effd": [
      "生辰 日期选择 出生日期 生日 日历 date picker",
      "只借日期摘要。若出生年份需要逐月翻找，放弃这套选法。",
    ],
  };
  const aliases = [
    [/反复开合|连续开合|可中断|展开.*收起|收起.*展开|快速开关|interruptible|rapid toggle/i, "可中断动画"],
    [/追问框|输入框.*(收起|挡|阅读)|收起输入框|长文.*(输入|追问)|批语.*追问|hide input/i, "输入框收起"],
    [/历史会话|找回.*提问|会话历史|聊天记录|chat history/i, "历史会话"],
    [/出生日期|生辰|生日|date picker/i, "日期范围选择器"],
  ];
  function card(x) {
    return "inspirations/" + x.category + "/" + x.id + ".md";
  }
  function link(x) {
    return x.category === "tool"
      ? x.source
      : "https://github.com/SpaceZephyr/awesome-design-for-agents/blob/main/" + card(x);
  }
  const norm = (s) => s.normalize("NFKC").toLowerCase().replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
  function search(items, query = "", category = "") {
    const q = norm(query);
    const words = [...new Set(q.split(" ").filter((w) => w.length > 1))];
    const hints = aliases.filter(([re]) => re.test(q)).map(([, s]) => s);
    const pairs = new Set(Array.from(q.matchAll(/(?=([\u4e00-\u9fff]{2}))/g), (m) => m[1]));
    const hits = [];
    for (const x of [...items, ...tools]) {
      if (category && category !== x.category) continue;
      const [extra, note] = notes[x.id] ?? ["", ""];
      const tags = [...x.tagsZh, ...x.tags].map(norm);
      const name = norm(x.title);
      const all = [
        name,
        ...tags,
        norm(extra),
        norm(x.summary),
        norm(x.creator),
        x.id,
        x.category,
        labels[x.category],
      ].join(" ");
      let score = 0,
        reason = "";
      if (q) {
        if (q === x.id || q === name) {
          score = 120;
          reason = "名称或编号";
        } else if (tags.includes(q)) {
          score = 90;
          reason = "标签";
        } else if (name.includes(q) || tags.some((t) => t.includes(q))) {
          score = 70;
          reason = "标题或标签";
        } else if (all.includes(q)) {
          score = 55;
          reason = "摘要、作者或场景";
        } else if (words.length > 1 && words.every((w) => all.includes(w))) {
          score = 42;
          reason = "多词匹配";
        }
        for (const hint of hints)
          if (all.includes(hint) && score < 65) {
            score = 65;
            reason = "场景关联 · " + hint;
          }
        // Match interrupted or reordered terms only within a single tag.
        if (!score && pairs.size > 1 && !hints.length) {
          for (const tag of x.tagsZh) {
            if (tag.length < 3) continue;
            const shared = [...pairs].filter((pair) => tag.includes(pair));
            if (shared.length >= 2) {
              const weight =
                20 +
                Math.min(10, shared.length * 2) +
                (q.includes(tag) ? 5 : 0) +
                Math.min(8, [...pairs].filter((pair) => all.includes(pair)).length);
              if (weight > score) {
                score = weight;
                reason = "近似 · " + tag;
              }
            }
          }
        }
        if (!score) continue;
      }
      hits.push({ ...x, note, reason, score });
    }
    return hits.sort((a, b) => b.score - a.score);
  }
  return { labels, search, card, link };
})();
if (typeof module !== "undefined") module.exports = tasteSearch;
