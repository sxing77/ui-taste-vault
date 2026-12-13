const fs = require("node:fs"),
  path = require("node:path"),
  data = require("./chart.json"),
  icons = require("./icons.json");
const out = process.argv[2];
if (!out) throw Error("Choose a new output directory");
fs.mkdirSync(out);
for (let file of ["art.png", "Lucide-LICENSE.txt"])
  fs.copyFileSync(path.join(__dirname, file), path.join(out, file));
let css = fs.readFileSync(path.join(__dirname, "styles.css"), "utf8");
const i = (n) =>
    icons[n] ||
    (() => {
      throw Error(n);
    })(),
  d = (cls, s = "") =>
    "<div " +
    (/^(page |cell |primary$|core$|form$|discussion$|side$|margin$|copy$|chart$)/.test(cls)
      ? "data-fit "
      : "") +
    'class="' +
    cls +
    '">' +
    s +
    "</div>",
  row = (s, c = "") => d("row " + c, s),
  f = "<u></u>",
  b = (s) => "<b>" + s + "</b>",
  sm = (s) => "<small>" + s + "</small>",
  em = (s) => "<em>" + s + "</em>",
  p = (s) => "<p>" + s + "</p>",
  h = (s) => "<h1>" + s + "</h1>",
  h2 = (s) => "<h2>" + s + "</h2>",
  tag = (s) => d("tag", s),
  cta = (s, k = "ArrowRight") => row(s + i(k), "cta"),
  ey = (s) => d("ey", s),
  art = (j, c = "") => d("art a" + j + " " + c, '<img src="art.png">');
const birth = "1990 年 6 月 15 日　午时",
  subject = "示例命盘",
  question = "我该继续做专业工作，还是开始带团队？",
  lead = "你习惯先理清标准，再带着别人把事情做好。",
  intro =
    "紫微、天相同坐官禄宫。前者常被用来谈统筹，后者着眼于协调和分寸。把这两个意象放到工作里，一个值得观察的问题是：当意见不一时，大家会不会请你来定方向？";
const yearData = [
  ["2026", "丙午", "天同", "天机", "文昌", "廉贞"],
  ["2027", "丁未", "太阴", "天同", "天机", "巨门"],
  ["2028", "戊申", "贪狼", "太阴", "右弼", "天机"],
];
const sh = (s) => '<span class="sh h' + "禄权科忌".indexOf(s) + '">' + s + "</span>";
const years = d(
  "years",
  yearData
    .map(([y, a, ...st], j) =>
      d(
        "yr",
        row(b(y) + a + f + (j ? "" : sm("今年"))) +
          d("yearstars", st.map((s, k) => row(sh("禄权科忌"[k]) + s)).join("")),
      ),
    )
    .join(""),
);
const links = [
  ["官禄宫", "紫微 · 天相", "本宫"],
  ["命宫", "武曲 · 天府", "三合"],
  ["财帛宫", "廉贞", "三合"],
  ["夫妻宫", "破军", "对宫"],
];
const rel = d(
  "rel",
  links.map(([l, m, s], j) => row(b(l) + sm(s) + f + m + i("ChevronRight"), j ? "" : "current")).join(""),
);
const stars = d(
  "tokens",
  ["太阳", "武曲", "太阴", "天同"].map((s, k) => row(sh("禄权科忌"[k]) + s)).join(""),
);
const switcher = (arr, idx = 0, cl = "") =>
  row(arr.map((s, j) => d(j === idx ? "on" : "", s)).join(""), "switch " + cl);
const chapters = d(
  "chapters",
  ["命格总览", "事业与选择", "财帛与积累", "感情与相处", "三年流年"]
    .map((s, j) =>
      row(sm("0" + (j + 1)) + s + f + (j === 1 ? i("ChevronRight") : ""), j === 1 ? "current" : ""),
    )
    .join(""),
);
const seal =
  '<svg class="seal" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="2" width="32" height="32" rx="8"/><path d="M18 6L30 18L18 30L6 18Z M18 11L25 18L18 25L11 18Z"/><circle cx="18" cy="18" r="2" fill="currentColor"/></svg>';
const head =
  "<header>" +
  row(seal + d("word", "紫微命盘" + sm("ZIWEI ATELIER")), "brand") +
  "<nav>" +
  ["紫微排盘", "双人合盘", "古籍原典", "星曜录", "定价"].map((s, j) => d(j ? "" : "active", s)).join("") +
  "</nav>" +
  row(i("Bookmark") + "我的报告<s></s>繁　" + i("Moon") + d("login", "登录"), "account") +
  "</header>";
const field = (v, k = "") => row((k ? i(k) : "") + v + f + i("ChevronDown"), "field");
const item = (name, html, cl = "") => d("item " + cl, sm(name) + html);
const formFields =
  item("出生日期", row(field("1990 年") + field("6 月") + field("15 日")), "date") +
  item("出生时间 · 北京时间", row(field("12 时", "Clock3") + field("00 分")), "hour") +
  item("性别", switcher(["男", "女"], 1), "gender") +
  item(
    "出生地 · 可选，用于真太阳时校正",
    row(field("省份 / 直辖市", "MapPin") + field("城市 / 区县")),
    "city",
  );
const form = d(
  "form",
  row(h2("出生资料") + f + switcher(["公历", "农历"]), "formtitle") +
    d("fields", formFields) +
    row(i("Plus") + "添加姓名" + f + "□　时辰不详", "extras") +
    cta("生成命盘") +
    row("仅作文化娱乐参考　·　限 18 岁以上", "disclaimer"),
);
const tab = ["十二宫命盘", "完整批语", "实盘追问"];
function section(k) {
  return row(
    b("示例命盘") +
      sm("阳女　/　" + birth + "　/　火六局") +
      f +
      switcher(tab, k, "view") +
      f +
      i("PenLine") +
      "修改资料　" +
      i("Share2") +
      "分享",
    "section",
  );
}
const branches = "子丑寅卯辰巳午未申酉戌亥",
  stem = "甲乙丙丁戊己庚辛壬癸";
function board() {
  const cells = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]
    .map((n) => {
      let a = data.palaces.find((x) => x.branch === n);
      let main = a.stars.filter((s) => s.type === "major"),
        minor = a.stars.filter((s) => s.type !== "major");
      let stars = main
        .map((s) => row(b(s.name) + sm(s.brightnessRaw) + (s.siHua ? sh(s.siHua) : ""), "major"))
        .join("");
      let smalls = minor.map((s) => "<span>" + s.name + (s.siHua ? sh(s.siHua) : "") + "</span>").join("");
      return d(
        "cell " + (n === 4 ? "focus" : [0, 8, 10].includes(n) ? "linked" : ""),
        row(b(a.name) + (a.isShenGong ? tag("身") : "") + f + sm(stem[a.stem] + branches[n]), "cap") +
          row(stars || sm("空宫"), "primary") +
          d("minors", smalls) +
          row(
            sm(a.daXianAge.join("–") + " 岁") +
              f +
              (n === 4
                ? "本宫"
                : [0, 8].includes(n)
                  ? "三合"
                  : n === 10
                    ? "对宫"
                    : n === 9
                      ? "当前大限"
                      : ""),
            "age",
          ),
      );
    })
    .join("");
  return d(
    "board",
    cells +
      d(
        "core",
        ey("本 命 · 十 二 宫") +
          h2("庚午年　五月廿三") +
          d("meta", "阳女　　午时　　火六局") +
          row(data.lunarInfo.fourPillars.map((x) => d("pillar", x)).join(""), "pillars") +
          sm("命主　贪狼　　　身主　火星") +
          stars,
      ),
  );
}
const controls = row(
  switcher(["本命", "大限", "流年"]) + f + sm("三方四正") + d("toggle") + i("MoveDiagonal"),
  "controls",
);
const chart = d("chart", controls + board());
const quote = d(
  "quote",
  ey("原典摘读") +
    p("「紫微为帝座之星，得辅弼则贵，得昌曲则秀。」") +
    row("《骨髓赋》" + f + "查阅原典 " + i("ArrowUpRight")),
);
const refs = d(
  "references",
  row(h2("官禄宫") + f + tag("戊辰")) +
    d("large", "紫微　天相") +
    p("同宫还有文昌、凤阁、寡宿、年解。") +
    rel,
);
const seg1 = h2("先看官禄，再看命宫") + p(intro);
const seg2 =
  h2("你更享受哪一段工作？") +
  p(
    "命宫的武曲化权与天府，常被解读为看重执行与秩序。回想最近一次合作：是亲手攻克难题更让你满足，还是把难题拆开，让同伴也能独立完成？",
  );
const seg3 =
  h2("给自己一次短期试验") +
  p(
    "下一次项目里，保留一项你想亲自钻研的任务，再带一位同伴完成另一项。结束后分别记下投入的时间、精力和成就感。",
  );
const title = ey("第二章　 /　 官禄宫") + h("事业与选择") + d("lead", lead);
const footnote = row(
  i("BookOpen") + "本命官禄　·　参看命宫、财帛宫与夫妻宫" + f + i("Bookmark") + "收藏本章",
  "footnote",
);
const startAsk = row("就这段批语继续问…" + f + cta("实盘追问", "ArrowUp"), "askstart");
const answer =
  "可以先试着带一个小项目，同时保留一部分专业工作。这样能分辨，自己喜欢的是拆解难题、协调团队，还是两者兼有。";
const follow = "如果我不喜欢管人呢？";
const reply =
  "可以从技术评审、带教新人开始。把经验整理成别人用得上的方法，也是一种协调能力，不必急着换岗位。";
const turn = (q, t, first) =>
  d(
    "turn",
    row(d("asker", "问") + b(q) + f + sm(first ? "14:20" : "14:23")) +
      d(
        "answer",
        p(t) +
          (first
            ? row(i("Link2") + "官禄宫 · 紫微天相　 /　 命宫 · 武曲化权" + f + i("Copy"), "refline")
            : ""),
      ),
  );
const chat = turn(question, answer, true) + turn(follow, reply, false);
const compose = d(
  "compose",
  row("继续追问…" + f + i("Maximize2")) +
    row(i("Link2") + "已关联 · 本命官禄" + f + sm("Enter 发送") + d("send", i("ArrowUp"))),
);
const discussion = d(
  "discussion",
  row(h2("实盘追问") + f + i("History") + "追问记录", "chathead") + chat + compose,
);
const step = d(
  "step",
  ey("本命研读　 /　 事业") +
    h("官禄宫") +
    d("lead", "紫微与天相，同坐辰宫。") +
    p(intro) +
    rel +
    cta("读完整批语"),
);
const homeLink = row(i("BookOpen") + "先读示例命盘　" + i("ArrowUpRight"), "example");
const top = (s) => row(h2(s) + f + i("Bookmark") + i("Share2"), "top");
const currentYear =
  ey("丙午年　 /　 2026") +
  h("文昌化科") +
  p("本命文昌在官禄宫。切换到 2026 年，可以把文昌化科与原局的紫微、天相放在一起看。");
const lineofyears = row(yearData.map(([y, g], k) => d(k ? "" : "on", b(y) + sm(g + "年"))).join(""), "yline");
const page = (c, s) => d("page " + c, s);
for (let v = 1; v <= 5; v++) {
  let pages;
  if (v === 1)
    pages = [
      page(
        "home",
        d(
          "ink",
          art(0) +
            d(
              "poem",
              ey("紫微斗数　 /　 在线排盘") +
                h("起一局澄明命盘，<br>细读满卷批语。") +
                p("从十二宫到三年流年，逐章读懂自己的命盘。") +
                homeLink,
            ),
        ) + form,
      ),
      page("chartpage", chart + step),
      page(
        "reading",
        d("index", ey("命书目录") + chapters) +
          d("copy", title + seg1 + seg2 + seg3 + startAsk) +
          d("margin", art(0) + ey("本章所涉宫位") + rel),
      ),
      page(
        "asking",
        d(
          "index",
          ey("追问记录") +
            ["事业与选择", "财帛与积累", "命格总览"]
              .map((s, j) =>
                d("session", b(s) + sm(["2 次追问 · 刚刚", "1 次追问 · 昨天", "3 次追问 · 12 月 10 日"][j])),
              )
              .join(""),
        ) +
          discussion +
          d("margin", ey("正在阅读") + h2("事业与选择") + p(lead) + rel),
      ),
    ];
  if (v === 2)
    pages = [
      page(
        "home",
        d(
          "book",
          art(1) +
            d(
              "booktext",
              ey("紫微命盘　·　研习室") +
                h("从命盘，读到原典。") +
                p("十二宫排盘　 /　 星曜释义　 /　 典籍对读") +
                homeLink,
            ),
        ) + form,
      ),
      page(
        "chartpage",
        chart +
          d(
            "side",
            top("本宫札记") +
              d("large", "官禄 · 紫微天相") +
              p(intro) +
              quote +
              row(btnLink("紫微"), "booklinks") +
              cta("对照原典读批语"),
          ),
      ),
      page(
        "reading",
        d("copy", title + seg1 + seg2 + footnote + startAsk) +
          d(
            "library",
            row(i("BookOpen") + b("原典对读") + f + "古籍原典" + i("ArrowUpRight")) +
              art(1) +
              quote +
              h2("从句中核对星曜") +
              p("“昌曲”指文昌与文曲。此盘文昌在官禄宫，文曲在夫妻宫，二者隔宫相对。") +
              row(tag("文昌 · 官禄") + tag("文曲 · 夫妻")),
          ),
      ),
      page(
        "asking",
        discussion + d("library", top("批语与出处") + h2("事业与选择") + p(intro) + quote + rel),
      ),
    ];
  if (v === 3)
    pages = [
      page(
        "home",
        d(
          "mount",
          art(2) +
            d(
              "mountText",
              ey("紫微斗数　·　在线排盘") +
                h("一盘在侧，随问随读。") +
                p("点选宫位，对照星曜与批语。") +
                homeLink,
            ),
        ) + form,
      ),
      page(
        "chartpage",
        chart +
          d(
            "side",
            ey("焦点宫位　 /　 05") +
              h("官禄宫 · 戊辰") +
              p("紫微、天相同宫，先从工作方式读起。") +
              rel +
              quote +
              cta("展开事业批语"),
          ),
      ),
      page("reading", chart + d("side", title + seg1 + seg2 + footnote + startAsk)),
      page("asking", chart + discussion),
    ];
  if (v === 4)
    pages = [
      page(
        "home",
        d(
          "hero4",
          ey("紫微斗数　 /　 本命 · 大限 · 流年") + h("先看本命，<br>再看三年变化。") + homeLink + years,
        ) + form,
      ),
      page(
        "chartpage",
        d(
          "left4",
          lineofyears +
            chart.replace(
              controls,
              row(
                b("本命宫位 · 流年对照") + f + sm("三方四正") + d("toggle") + i("MoveDiagonal"),
                "controls",
              ),
            ),
        ) + d("side", currentYear + years + cta("查看三年批语")),
      ),
      page(
        "reading",
        d("reading4", title + seg1 + seg2 + startAsk) +
          d(
            "side",
            ey("三年流年对照") +
              years +
              h2("从盘面回看") +
              p("2026 年看文昌所在的官禄宫，2027 年看天机与巨门所在的田宅宫，2028 年再对照天机化忌。") +
              row(tag("官禄　戊辰") + tag("田宅　丁卯")),
          ),
      ),
      page("asking", d("side", currentYear + years) + discussion),
    ];
  if (v === 5)
    pages = [
      page(
        "home",
        d(
          "floral",
          art(3) +
            d(
              "intro",
              ey("紫微斗数　/　个人命书") +
                h("想从哪里，<br>开始读自己？") +
                p("选择想了解的话题，排盘后直接阅读。") +
                row(["事业", "感情", "财帛", "流年"].map(tag).join("")) +
                homeLink,
            ),
        ) + form,
      ),
      page(
        "chartpage",
        d(
          "side",
          art(3) +
            ey("你关心的话题　 /　 事业") +
            h("我适合带团队吗？") +
            p("从官禄宫入手，点选关联宫位，再回到原问题。") +
            rel +
            cta("从这个问题开始读"),
        ) + chart,
      ),
      page(
        "reading",
        d(
          "questions",
          ey("事业篇　 /　 三个问题") +
            ["我适合带团队吗？", "我更看重哪种成就？", "怎样试一试？"]
              .map((s, j) => row(sm("0" + (j + 1)) + s + f + i("ChevronRight"), j ? "" : "current"))
              .join("") +
            art(3),
        ) +
          d(
            "copy",
            ey("官禄宫　·　紫微 天相") +
              h("我适合带团队吗？") +
              d("lead", lead) +
              seg1 +
              seg2 +
              seg3 +
              startAsk,
          ),
      ),
      page(
        "asking",
        d(
          "questions",
          ey("接着批语往下问") +
            h2("事业与选择") +
            p(lead) +
            art(3) +
            row(tag("官禄宫") + tag("命宫") + tag("财帛宫")),
        ) + discussion,
      ),
    ];
  pages.forEach((s, k) =>
    fs.writeFileSync(
      path.join(out, "0" + v + "-" + (k + 1) + ".html"),
      '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>' +
        css +
        '</style><body class="v' +
        v +
        " t" +
        k +
        '"><main>' +
        head +
        (k ? section(k - 1) : "") +
        s +
        "<footer>紫微命盘　·　Ziwei Atelier " +
        f +
        "示例资料与批语　 /　 仅作传统文化研习与娱乐参考</footer></main></body></html>",
    ),
  );
}
function btnLink() {
  return i("BookOpen") + "星曜录　 /　 紫微　　天相　　文昌" + f + i("ArrowUpRight");
}
