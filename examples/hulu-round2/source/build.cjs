// Frozen local artwork and Lucide SVGs. See Lucide-LICENSE.txt.
const fs = require("node:fs"),
  path = require("node:path"),
  data = require("./icons.json");
const logo = data.logo,
  i = (k) => {
    if (!data[k]) throw Error("Unknown icon " + k);
    return data[k];
  },
  icons = (s) => s.split(" ").map(i).join("");
if (!process.argv[2]) throw Error("Specify a new output folder");
const out = path.resolve(process.argv[2]);
fs.mkdirSync(out);
fs.copyFileSync(path.join(__dirname, "../hangzhou.png"), path.join(out, "atlas.png"));
fs.copyFileSync(path.join(__dirname, "../../hulu-five/lake.png"), path.join(out, "lake.png"));
fs.copyFileSync(path.join(__dirname, "Lucide-LICENSE.txt"), path.join(out, "Lucide-LICENSE.txt"));
const css = fs.readFileSync(path.join(__dirname, "desktop.css"), "utf8");
let names = ["自由问", "微信日报", "便签与记忆", "旅行地图"],
  pics = ["MessageCircle", "MessagesSquare", "NotebookPen", "MapPin"];
const U = "<u></u>",
  sm = (s) => "<small>" + s + "</small>",
  b = (s) => "<b>" + s + "</b>",
  h1 = (s) => "<h1>" + s + "</h1>",
  h2 = (s) => "<h2>" + s + "</h2>",
  p = (s) => "<p>" + s + "</p>",
  box = (cl, s) => '<div class="' + cl + '">' + s + "</div>",
  r = (s, cl = "") => box("row " + cl, s),
  btn = (s, k) => r((k ? i(k) : "") + s, "btn"),
  img = (n, out = "") => box("img pic" + n + " " + out, '<img src="atlas.png">'),
  wrap = (arr, cl = "") => box(cl, arr.join("")),
  span = (s, cl = "") => '<span class="' + cl + '">' + s + "</span>";
const fruit = span("<i></i>", "fruit"),
  mark = box("logo", logo);
const groups = ["周末出逃小队", "产品设计交流群", "独立开发者", "家人群", "杭州同城摄影", "读书小组"],
  briefs = [
    "周六 9:30 集合，雨天改看展",
    "新版首页评审时间已定",
    "分享会报名周五截止",
    "周日晚上一起吃饭",
    "征集西湖晨雾照片",
    "本月共读书单更新",
  ],
  counts = [86, 78, 62, 48, 36, 18];
const events = [
  ["09:30", "凤起路地铁站", "B 口集合，确认人数", "TrainFront"],
  ["10:00", "浙江省博物馆", "参观常设展，附近午餐", "Landmark"],
  ["13:30", "中国美院美术馆", "预留两小时，随后自由活动", "GalleryHorizontalEnd"],
];
const task = ["确认周六集合地点", "预约两处场馆", "带上折叠伞和证件"];
const quotes = [
  ["09:12", "小夏", "九点半在凤起路站 B 口见吧。"],
  ["09:37", "阿舟", "要是下雨就去看展，下午再去美院怎么样？"],
  ["10:06", "小林", "我来约场馆，大家今晚之前确认人数。"],
];
const mems = [
  ["今天", "微信日报", "周末出逃小队 · 出行安排", "下雨就去看展。周六 9:30 在凤起路站 B 口集合。"],
  ["12 月 8 日", "个人偏好", "旅行偏好 · 放慢节奏", "每天安排两个主要地点，午饭后留一段休息时间。"],
  ["11 月 21 日", "旅行记录", "杭州旧游 · 常去的地方", "喜欢沿北山街散步，也喜欢在孤山附近看展。"],
];
const noteList = [
  ["杭州出行清单", ""],
  ["周一产品评审", "准备新版工作台的五张对比图。"],
  ["冬日读书单", "读完《江南三书》，整理读书笔记。"],
];
const tasklines = task
  .map((t, j) => r(i(j ? "Square" : "SquareCheck") + span(t), "task " + (j ? "" : "done")))
  .join("");
const author = (m) => r(m + b("小葫芦") + sm("10:26"), "author");
const question = "周六杭州可能下雨，帮我把群里的行程改成室内版。";
const source = r(i("MessagesSquare") + "周末出逃小队 " + span("· 8 条消息") + i("ChevronRight"), "source");
const actions = r(
  i("Copy") + "复制　" + i("StickyNote") + "转便签　" + i("PanelsTopLeft") + "活卡片",
  "actions",
);
const rail = r(
  i("ListTodo") +
    "待办  1/3　" +
    i("MessagesSquare") +
    "6 份日报　" +
    i("AlarmClock") +
    "周五查天气" +
    U +
    i("PanelRightOpen") +
    "案头",
  "shelf",
);
const comp = box(
  "comp",
  r("继续问小葫芦…" + U + i("Maximize2"), "hint") +
    r(
      icons("Image AtSign Slash") +
        "<s></s>自动选择" +
        i("ChevronDown") +
        U +
        sm("Enter 发送") +
        span(i("ArrowUp"), "send"),
      "tools",
    ),
);
const bar = r(
  i("History") + "今天" + i("ChevronDown") + U + i("Archive") + "归档　" + i("PanelRight") + "案头",
  "bar",
);
const routelist = events
  .map(([t, l, k, ic], j) => r(span(t, "time") + span(i(ic), "stop") + box("place", b(l) + sm(k)), "leg"))
  .join("");
const tiles = events
  .map(([t, l, k, ic], j) => box("tile", img([0, 1, 2][j]) + r(span(t, "time") + i(ic)) + b(l) + sm(k)))
  .join("");
const route = box("route", routelist);
const q = box("q", question),
  answer = "集合时间不变，把西湖徒步换成两场展览。下午四点前就能结束。";
const notice = r(i("Bell") + "周五 20:00 再查天气" + U + btn("设为提醒", "Plus"), "notice");
function map() {
  let road =
    '<svg width="100%" height="100%" viewBox="0 0 600 400" preserveAspectRatio="none"><defs><pattern id="st" patternTransform="rotate(-12)" width="88" height="58" patternUnits="userSpaceOnUse"><rect width="88" height="58" fill="var(--block)"/><path d="M0 0H88V58H0Z M44 0V58 M0 28H44" fill="none" stroke="var(--street)" stroke-width="4"/></pattern></defs><rect width="600" height="400" fill="url(#st)"/><path fill="var(--land)" d="M0 0H190L94 84L71 142L0 196ZM0 292L140 238L240 383L252 400H0ZM330 0L298 85L422 30L400 0Z"/><path fill="var(--water)" d="M44 197Q45 120 148 124T290 151L340 204L260 343Q49 397 44 197"/><g stroke="var(--street)" stroke-width="8" fill="none"><path d="M0 106L215 140L600 37M57 194L312 160M203 400L472 196L600 199M330 0L426 400M437 0L535 400M0 276L600 254M294 0L364 400M90 0L148 400"/></g><path d="M462 86L380 104L200 144L328 215L342 274L414 300" fill="none" stroke="var(--ac)" stroke-width="4" stroke-linejoin="round" stroke-dasharray="8 6"/><text x="170" y="233" fill="var(--sea)" font-size="20">西　湖</text></svg>';
  return box(
    "map",
    road +
      ["凤起路", "浙博", "美院"]
        .map(
          (n, j) =>
            '<label style="left:' +
            [77, 33, 69][j] +
            "%;top:" +
            [21, 36, 75][j] +
            '%">' +
            (j + 1) +
            "　" +
            n +
            "</label>",
        )
        .join("") +
      sm("行程示意 · 非导航"),
  );
}
for (let n = 1; n <= 5; n++) {
  const a = n === 1,
    j = n === 2,
    f = n === 3,
    z = n === 4,
    y = n === 5;
  const mascot = j || y ? fruit : mark;
  const dark = z;
  function header(t) {
    let tabs =
      "<nav>" +
      names.map((l, k) => r((j || f ? "" : i(pics[k])) + l, k === t ? "active" : "")).join("") +
      "</nav>";
    return (
      "<header>" +
      r(mascot + "小葫芦", "brand") +
      tabs +
      r(icons("StickyNote Settings Minus X"), "win") +
      "</header>"
    );
  }
  let ask;
  if (a)
    ask = box(
      "center",
      r(i("History") + "今天" + i("ChevronDown") + U + i("Archive") + "归档", "bar") +
        q +
        author(mascot) +
        h1("杭州周六，改成室内看展") +
        p(answer) +
        box("inline", map() + route) +
        r(source + U + actions) +
        comp +
        rail,
    );
  if (j)
    ask = box(
      "journal",
      r(author(fruit) + U + q) +
        box(
          "letter",
          r(h1("杭州雨天，去看两场展。") + U + source) +
            p(answer) +
            box("tiles", tiles) +
            r(actions + U + i("AlarmClock") + sm("周五 20:00 查天气")),
        ) +
        comp,
    );
  if (f)
    ask = box(
      "split",
      box(
        "dialog",
        bar +
          q +
          author(mark) +
          p("九点半照常集合，改去浙博和美院，下午四点前结束。") +
          source +
          r(i("PanelsTopLeft") + b("杭州周六 · 雨天备选") + U + i("ArrowRight"), "file") +
          box("follow", "两家都要提前约吗？") +
          p("要分别核对预约规则。先确认人数，再看两个场馆还有哪些时段。") +
          actions +
          comp,
      ) +
        box(
          "ticket",
          r(i("PanelsTopLeft") + b("活卡片") + U + icons("Pin Maximize2 X"), "tickethead") +
            img(0) +
            box(
              "ticketbody",
              r(sm("12 月 19 日　星期六") + U + i("CloudRain")) +
                h1("杭州 · 雨天备选") +
                route +
                r(btn("转便签", "StickyNote") + U + btn("放入旅行地图", "Map")),
            ),
        ),
    );
  if (z)
    ask = box(
      "console",
      r(i("History") + "今天　/　自由问" + U + i("Archive") + "归档　" + i("PanelRight") + "案头", "bar") +
        r(i("CornerDownRight") + b(question) + U + sm("10:26"), "prompt") +
        box(
          "trace",
          box("response", r(mark + h1("杭州周六 · 雨天备选")) + p(answer) + route + actions) +
            box(
              "refs",
              r(b("参考消息") + U + i("MessagesSquare")) +
                sm("周末出逃小队　·　8 条") +
                quotes.map(([t, w, m]) => box("line", r(b(w) + U + sm(t)) + p(m))).join(""),
            ),
        ) +
        comp,
    );
  if (y)
    ask = box(
      "friend",
      box(
        "thread",
        bar + q + author(fruit) + p(answer) + box("plain", route) + r(source + U + actions) + comp,
      ) +
        box(
          "desk",
          r(b("我的案头") + U + i("Plus"), "desktitle") +
            box("art", img(3) + h2("周六，记得带伞") + sm("杭州周末游　·　12 月 19 日")) +
            r(i("AlarmClock") + "周五 20:00 查天气" + U + i("ChevronRight"), "remind") +
            r(b("出发清单") + U + sm("1 / 3"), "cap") +
            tasklines +
            r(i("MessagesSquare") + b("微信日报") + U + sm("6 个群") + i("ChevronRight"), "inbox"),
        ),
    );
  const groupMenu = box(
    "groupmenu",
    r(b("今日群聊") + U + i("Search"), "grouphead") +
      groups
        .map((g, k) =>
          r(
            span(i(["Mountain", "PenTool", "Code", "House", "Camera", "BookOpen"][k]), "avatar av" + k) +
              box("lines", b(g) + sm(briefs[k])) +
              U +
              sm(counts[k]),
            "group " + (!k ? "selected" : ""),
          ),
        )
        .join(""),
  );
  const groupTitle = r(h1("周末出逃小队") + U + btn("问小葫芦", "MessageCircle"));
  const excerpt =
    "周六 9:30 在凤起路地铁站 B 口集合。下雨改成看展，小林负责预约。今晚确认人数，周五再看天气。";
  let meta = r("12 月 13 日　·　86 条消息　·　12 人参与" + U + i("CheckCheck") + "已存入记忆", "meta");
  let people = box(
    "people",
    quotes
      .map(([t, w, m], k) => r(span(w[1], "person av" + k) + box("words", r(b(w) + sm(t)) + p(m)), "quote"))
      .join(""),
  );
  let headline = box("headline", h2("周六集合时间已定") + p(excerpt));
  let report = box("report", groupTitle + meta + headline + people + actions);
  if (j)
    report = box(
      "report",
      meta +
        h1("周末出逃小队") +
        box("front", img(2) + box("deck", h2("周六集合时间已定") + p(excerpt))) +
        people +
        r(actions + U + btn("问小葫芦", "MessageCircle")),
    );
  if (z)
    report = box(
      "report",
      groupTitle +
        meta +
        r(
          [
            3, 7, 5, 2, 6, 10, 8, 15, 20, 42, 29, 18, 7, 4, 1, 7, 5, 3, 9, 8, 19, 12, 7, 3, 2, 4, 6, 9, 3, 5,
            2, 5,
          ]
            .map((x, k) => '<i style="height:' + x + 'px"></i>')
            .join("") +
            U +
            sm("活跃高峰　09:00"),
          "bars",
        ) +
        headline +
        people +
        actions,
    );
  let wechat = box(
    "wechat",
    r(h2("微信日报") + sm("今日 6 个群　·　328 条") + U + btn("重新生成", "RefreshCw"), "title") +
      box("news", groupMenu + report),
  );
  let notes = box(
    "paperlist",
    r(h2("桌面便签") + U + btn("新建便签", "Plus")) +
      box(
        "scraps",
        noteList
          .map(([l, m], k) =>
            box(
              "scrap t" + k,
              r(b(l) + U + i(k === 2 ? "EyeOff" : "Pin")) +
                (k ? p(m) + sm(k === 1 ? "贴在桌面" : "已收起") : tasklines),
            ),
          )
          .join(""),
      ),
  );
  let memory = box(
    "memory",
    r(h2("长期记忆") + U + sm("LBM 已连接")) +
      r(i("Search") + "杭州" + U + sm("3 条结果") + i("X"), "search") +
      box("memlist", mems.map(([t, g, l, m], k) => box("hit", r(sm(g) + U + sm(t)) + b(l) + p(m))).join("")) +
      r("记下一条新想法…" + U + btn("写入记忆", "Plus"), "write"),
  );
  let files = box("files", notes + memory);
  if (f)
    files = box(
      "files",
      r(h2("便签与记忆") + U + btn("新建便签", "Plus"), "fullhead") +
        box(
          "scraps",
          noteList
            .map(([l, m], k) =>
              box(
                "scrap t" + k,
                r(b(l) + U + i(k === 2 ? "EyeOff" : "Pin")) +
                  (k ? p(m) + sm(k === 1 ? "贴在桌面" : "已收起") : tasklines),
              ),
            )
            .join(""),
        ) +
        r(
          h2("长期记忆") +
            U +
            r(i("Search") + "杭州" + U + sm("3 条结果"), "search") +
            btn("写入记忆", "Plus"),
          "fullhead",
        ) +
        wrap(
          mems.map(([t, g, l, m], k) =>
            r(
              span(i(["MessagesSquare", "Heart", "MapPin"][k]), "avatar av" + k) +
                box("snippet", b(l) + p(m)) +
                U +
                sm(g + "　·　" + t) +
                i("ChevronRight"),
              "memrow",
            ),
          ),
          "memrows",
        ),
    );
  if (z)
    wechat = box(
      "wechat",
      r(h2("微信日报") + sm("今日 6 个群　·　328 条") + U + btn("重新生成", "RefreshCw"), "title") +
        box("news", report + groupMenu),
    );
  let day = r(btn("周六 19") + span("周日 20") + U + sm("预算 ¥800"), "day");
  let itinerary = box(
    "itinerary",
    h1("杭州周末游") + sm("12 月 19 日 — 20 日　·　2 天 1 晚") + day + h2("雨天备选") + route,
  );
  let pack = box("pack", r(b("出发清单") + U + sm("1 / 3")) + tasklines);
  let travel = box("travel", itinerary + box("landscape", img(j || y ? 2 : 0) + map()) + pack);
  if (a) travel = box("travel", map() + box("floating", itinerary + pack));
  if (j) travel = box("travel", box("leftbook", img(2) + itinerary) + box("rightbook", map() + pack));
  if (z)
    travel = box(
      "travel",
      r(h1("杭州周末游") + sm("12 月 19 日 — 20 日　·　2 天 1 晚") + U + day) +
        box("col", map() + box("plan", h2("雨天备选") + route + pack)),
    );
  [ask, wechat, files, travel].forEach((s, k) => {
    fs.writeFileSync(
      path.join(out, "0" + n + "-" + (k + 1) + ".html"),
      "<!doctype html><meta charset=utf-8 lang=zh-CN><style>" +
        css +
        '</style><main class="v' +
        n +
        " k" +
        k +
        '">' +
        header(k) +
        s +
        "</main>",
    );
  });
}
