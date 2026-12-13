import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { parseArgs } from "node:util";
import { randomUUID } from "node:crypto";
import lib from "../library/search.js";

const base = "https://raw.githubusercontent.com/SpaceZephyr/awesome-design-for-agents/main/";
const file = fileURLToPath(new URL("../library/catalog.js", import.meta.url));
const prefix =
  "// Metadata from SpaceZephyr/awesome-design-for-agents. See LICENSE-SpaceDesign.txt\nconst tasteCatalog = ";
const license = new URL("../library/LICENSE-SpaceDesign.txt", import.meta.url);

export function clean(data) {
  if (
    !Array.isArray(data?.items) ||
    data.items.length !== data.count ||
    !data.count ||
    !/^\d{4}-\d\d-\d\d$/.test(data.updatedAt)
  )
    throw Error("索引日期或条数有误");
  const seen = new Map(),
    sources = new Set();
  for (const row of data.items) {
    const { id, title, creator, categorySlug: category, sourceUrl: source, tags, tagsZh, summary } = row;
    if (
      ![title, creator, source, id, category, summary].every(
        (v) => typeof v === "string" && v.trim() && v.length < 2000,
      ) ||
      !/^[0-9a-f]{12,24}$/.test(id) ||
      !/^[a-z0-9-]+$/.test(category) ||
      row.file !== "inspirations/" + category + "/" + id + ".md" ||
      !/^https:\/\/x\.com\/[a-zA-Z0-9_]+\/status\/\d+$/.test(source) ||
      ![tags, tagsZh].every(
        (v) => Array.isArray(v) && v.every((t) => typeof t === "string" && t.length < 160),
      )
    )
      throw Error("不支持的元数据 " + id);
    if (seen.has(id) && seen.get(id).source !== source) throw Error("同一 ID 指向不同来源 " + id);
    if (sources.has(source)) continue;
    seen.set(id, { id, title, creator, category, source, tags, tagsZh, summary });
    sources.add(source);
  }
  return { updatedAt: data.updatedAt, items: [...seen.values()] };
}

export async function load(target = file) {
  const text = (await fs.readFile(target, "utf8")).replaceAll("\r\n", "\n");
  if (!text.startsWith(prefix)) throw Error("本地索引格式异常");
  return JSON.parse(text.slice(prefix.length));
}

async function download(key) {
  const r = await fetch(base + key, { signal: AbortSignal.timeout(20000), redirect: "error" });
  if (!r.ok) throw Error("无法加载 " + key + " HTTP " + r.status);
  return r.text();
}

export async function save(data, target = file) {
  const previous = await load(target).catch((e) => {
    if (e.code !== "ENOENT") throw e;
  });
  if (previous && (data.updatedAt < previous.updatedAt || data.items.length < previous.items.length * 0.9))
    throw Error("上游日期回退或条目骤减，保留原索引");
  const body =
    prefix +
    '{"updatedAt":' +
    JSON.stringify(data.updatedAt) +
    ',"items":[\n' +
    data.items.map((x) => JSON.stringify(x)).join(",\n") +
    "\n]}\n";
  if (previous && JSON.stringify(data) === JSON.stringify(previous)) return false;
  const temp = target + "." + randomUUID() + ".tmp";
  try {
    await fs.writeFile(temp, body, { flag: "wx" });
    await fs.rename(temp, target);
  } finally {
    await fs.rm(temp, { force: true });
  }
  return true;
}

export function sections(text) {
  const selected = text
    .split(/^## /m)
    .filter((s) => /^(Design Highlights|Techniques|Best Used For|Pitfalls to Avoid)\b/.test(s));
  return selected
    .map((s) => "## " + s.trim())
    .join("\n\n")
    .slice(0, 2400);
}

async function main() {
  const {
    values,
    positionals: [action, ...words],
  } = parseArgs({
    allowPositionals: true,
    options: {
      category: { type: "string" },
      limit: { type: "string", default: "3" },
      json: { type: "boolean" },
    },
  });
  if (action === "sync") {
    const [remote, local, raw] = await Promise.all([
      download("LICENSE"),
      fs.readFile(license, "utf8"),
      download("data/index.json"),
    ]);
    if (remote.replaceAll("\r", "").trim() !== local.replaceAll("\r", "").trim())
      throw Error("上游许可变化，先人工核对");
    const data = clean(JSON.parse(raw));
    console.log((await save(data)) ? "已更新" : "无变化", data.updatedAt, data.items.length);
    return;
  }
  if (!["search", "show", "read"].includes(action)) {
    console.log(
      "library.mjs sync | search 关键词 [--category product] [--limit 3] [--json] | show ID | read ID（联网）",
    );
    if (action) process.exitCode = 1;
    return;
  }
  const data = await load();
  const query = words.join(" ").trim();
  if (action === "search") {
    const n = Number(values.limit);
    if (!Number.isInteger(n) || n < 1 || n > 20) throw Error("limit 应为 1 到 20 的整数");
    if (!query && !values.category) throw Error("请提供关键词或分类");
    const results = lib.search(data.items, query, values.category).slice(0, n);
    if (values.json) console.log(JSON.stringify(results, null, 2));
    else
      console.log(
        results
          .map((x) =>
            [x.id + " · " + x.title + " · " + x.category, x.summary, x.note, lib.link(x)]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n") || "没有匹配项。可拆分问题重试，或跳过参考。",
      );
    return;
  }
  const row = lib.search(data.items, "").find((x) => x.id === query);
  if (!row) throw Error("没有该 ID");
  if (action === "show") {
    console.log(JSON.stringify({ ...row, url: lib.link(row) }, null, 2));
    return;
  }
  if (row.category === "tool") throw Error("工具请用 show 查看链接");
  const detail = sections(await download(lib.card(row)));
  if (!detail) throw Error("没有可提取的章节，请核对原卡");
  console.log("外部参考，仅供分析。 " + lib.link(row) + "\n" + detail);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((e) => {
    console.error(e.message, e.cause?.message ?? "");
    process.exitCode = 1;
  });
