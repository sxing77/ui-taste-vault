const fs = require("node:fs"),
  path = require("node:path"),
  chart = require("../source/chart.json"),
  icons = require("../source/icons.json");
const dir = process.argv[2];
if (!dir) throw Error("Supply a new output path");
fs.mkdirSync(dir);
const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
const d = (k, s) => '<div class="' + k + '">' + s + "</div>",
  r = (s, k = "") => d("row " + k, s),
  i = (n) => icons[n],
  sm = (s) => "<small>" + s + "</small>",
  b = (s) => "<b>" + s + "</b>",
  p = (s) => "<p>" + s + "</p>",
  h = (s) => "<h1>" + s + "</h1>",
  sub = (s) => "<h2>" + s + "</h2>",
  u = "<u></u>",
  span = (s, k = "") => '<span class="' + k + '">' + s + "</span>",
  tab = (a, j = 0) => r(a.map((s, k) => span(s, k === j ? "on" : "")).join(""), "tabs"),
  btn = (s) => r(s + i("ArrowRight"), "btn"),
  field = (s) => r(s + u + i("ChevronDown"), "field");
const nav = (t) =>
  "<header>" +
  r(d("mark", t === "b" ? "<i></i>".repeat(4) : "紫") + b("紫微命盘"), "brand") +
  r(
    span("紫微排盘", "chosen") +
      "<span>双人合盘</span><span>古籍原典</span><span>星曜录</span><span>定价</span>",
    "nav",
  ) +
  r(i("Bookmark") + "我的报告　" + i("Moon") + span("登录", "login"), "account") +
  "</header>";
const bottom = "<footer>仅供成年人作传统文化研习与娱乐参考" + u + "示例资料　·　未校正真太阳时</footer>";
function write(k, s) {
  fs.writeFileSync(
    path.join(dir, k + ".html"),
    "<!doctype html><html lang=zh-CN><meta charset=utf-8><style>" +
      css +
      '</style><body class="' +
      k[0] +
      '"><main>' +
      nav(k[0]) +
      s +
      bottom +
      "</main></body></html>",
  );
}
const link = (s) => r(s + i("ChevronDown"), "val");
write(
  "a",
  d(
    "sheet",
    r(i("PenLine") + "写下你的出生信息" + u + i("History") + "载入已存资料", "pre") +
      r(
        "我出生在" + link("公历") + link("1990") + "年" + link("6") + "月" + link("15") + "日，",
        "sentence",
      ) +
      r("北京时间" + link("12") + "时" + link("00") + "分，性别为" + link("女") + "。", "sentence") +
      r(
        i("Plus") + "添加出生地" + sm("按当地经度校正时间") + u + i("Plus") + "添加姓名　　□　时辰不详",
        "options",
      ) +
      r(btn("生成命盘") + "查看示例盘" + i("ArrowUpRight"), "continue"),
  ),
);
const days = Array.from({ length: 35 }, (_, n) =>
  span(n < 4 ? n + 28 : n === 34 ? "1" : n - 3, n < 4 || n === 34 ? "muted" : n === 18 ? "selected" : ""),
).join("");
const cal =
  r(
    b("1990 年") +
      i("ChevronDown") +
      "　" +
      b("六月") +
      i("ChevronDown") +
      u +
      i("ChevronLeft") +
      "　" +
      i("ChevronRight"),
    "month",
  ) + d("week", Array.from("一二三四五六日", (w) => span(w)).join("") + days);
const hours = Array.from("子丑寅卯辰巳午未申酉戌亥", (s, k) =>
  span(s + sm(((k * 2 + 23) % 24).toString().padStart(2, "0")), k === 6 ? "selected" : ""),
).join("");
write(
  "c",
  d(
    "almanac",
    r(b("生辰历") + u + tab(["公历", "农历"]), "mast") +
      d(
        "calendar",
        d("calendar-left", cal) +
          d(
            "calendar-right",
            r(sub("午时") + u + "北京时间　12 : 00 " + i("ChevronDown")) +
              d("hours", hours) +
              r("性别" + u + tab(["男", "女"], 1), "line") +
              r("出生地" + u + "未选择　" + i("ChevronDown"), "line") +
              r(i("Plus") + "添加姓名" + u + "□　时辰不详", "options"),
          ),
      ) +
      r(
        b("1990.06.15") + span("星期五　 /　 农历五月廿三　 /　 午时") + u + "看示例　" + btn("生成命盘"),
        "summary",
      ),
  ),
);
const order = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];
const board = d(
  "grid",
  order
    .map((n) => {
      const g = chart.palaces.find((x) => x.branch === n);
      const groups = g.stars.map((st) =>
        span(
          st.name + (st.siHua ? "<sup>" + st.siHua + "</sup>" : ""),
          st.type === "major" ? "major" : "minor",
        ),
      );
      return d(
        "cell " + (n === 4 ? "focus" : [8, 10, 0].includes(n) ? "related" : ""),
        r(b(g.name) + u + sm("甲乙丙丁戊己庚辛壬癸"[g.stem] + "子丑寅卯辰巳午未申酉戌亥"[n])) +
          d("group", groups.join("")) +
          r(
            sm(g.daXianAge.join("–") + " 岁") +
              u +
              sm(n === 4 ? "本宫" : n === 10 ? "对宫" : n === 8 || n === 0 ? "三合" : ""),
            "ages",
          ),
      );
    })
    .join("") +
    d(
      "core",
      sm("示例命盘　/　火六局") +
        sub("庚午年　五月廿三") +
        d("pillars", chart.lunarInfo.fourPillars.map((g) => span(g)).join("")) +
        sm("命主　贪狼　　　身主　火星"),
    ),
);
const diagram = d(
  "diagram",
  r(tab(["本命", "大限", "流年"]) + u + "三方四正" + span("", "check") + "　" + i("MoveDiagonal"), "bar") +
    board,
);
const item = (title, v) => d("item", sm(title) + v);
const form =
  r(sub("出生资料") + u + tab(["公历", "农历"])) +
  item("出生日期", r(field("1990 年") + field("6 月") + field("15 日"))) +
  item("出生时间 · 北京时间", r(field("12 时") + field("00 分"))) +
  item("性别", tab(["男", "女"], 1)) +
  item("出生地 · 可选，用于真太阳时校正", r(field("省份") + field("城市 / 区县"))) +
  r(i("Plus") + "添加姓名" + u + "□　时辰不详", "options") +
  btn("按此资料排盘");
const label = (s) => r(span("官禄宫", "badge") + s + u + i("Bookmark"), "label");
const rel = ["官禄宫　紫微、天相", "命宫　　武曲、天府", "财帛宫　廉贞", "夫妻宫　破军"]
  .map((s, k) => r(b(s) + u + sm(["本宫", "三合", "三合", "对宫"][k]) + i("ChevronRight"), "rel"))
  .join("");
const info =
  label("庚辰") +
  h("紫微与天相") +
  p("官禄宫常用来观察人在工作中的角色。读这一宫时，可以把命宫、财帛宫和对宫一起看。") +
  rel +
  btn("阅读事业批语");
const read =
  label("第二章　/　事业") +
  h("事业与选择") +
  p("你习惯先理清标准，再带着别人把事情做好。") +
  sub("先看官禄，再看命宫") +
  p(
    "紫微、天相同坐官禄宫。前者常用来谈统筹，后者看重协调。回想最近一次合作，大家意见不一时，会不会请你来定方向？",
  ) +
  sub("你更享受哪一段工作？") +
  p(
    "命宫武曲化权，与天府同宫。你可能更在意事情能否落实。想想最有成就感的一刻，是亲手解决难题，还是让同伴也能独立完成？",
  ) +
  r(i("ChevronLeft") + " 上一章" + u + btn("就这一章追问") + u + "下一章 " + i("ChevronRight"), "end");
const toc = d(
  "panel toc",
  r(i("BookOpen") + sub("批语目录")) +
    ["命格概览", "事业与选择", "财帛与积累", "关系与相处", "十年大限"]
      .map((s, k) => r(sm("0" + (k + 1)) + s + u + (k === 1 ? i("ChevronRight") : ""), k === 1 ? "here" : ""))
      .join("") +
    u +
    r(i("Layers3") + "本章关联宫位") +
    r(span("官禄宫", "badge") + span("命宫", "badge")) +
    r(i("ChevronLeft") + "返回十二宫", "back"),
);
const turn = (q, a) => d("turn", r(span("问", "badge") + b(q)) + p(a));
const ask =
  label("已关联 · 事业与选择") +
  h("实盘追问") +
  turn(
    "我该继续做专业工作，还是带团队？",
    "先带一个小项目，给自己留一部分专业工作。结束时比较一下，自己更享受解决难题，还是协调团队。",
  ) +
  r(i("Link2") + "官禄宫 · 紫微天相　 /　 命宫 · 武曲化权", "ref") +
  turn("如果我不喜欢管人呢？", "可以从技术评审或带教新人开始，看看是否喜欢把自己的方法教给别人。") +
  d("compose", "继续追问…" + r(i("History") + " 追问记录" + u + span(i("ArrowUp"), "send")));
[form, info, read, ask].forEach((s, j) =>
  write(
    "b" + j,
    r(
      i("Layers3") +
        b("排盘工作台") +
        sm("　" + (j === 0 ? "示例预览 · 修改资料后重新排盘" : "阳女　/　1990.06.15　午时")) +
        u +
        tab(["出生资料", "十二宫", "完整批语", "实盘追问"], j) +
        u +
        i("Share2") +
        " 分享　" +
        i("Download") +
        " 导出",
      "head",
    ) + d("work" + (j === 2 ? " reading" : ""), (j === 2 ? toc : diagram) + d("panel state" + j, s)),
  ),
);
