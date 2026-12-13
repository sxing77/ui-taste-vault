import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clean, save, load, sections } from "./library.mjs";
import lib from "../library/search.js";

const data = await load();
const find = (q, c) => lib.search(data.items, q, c);
const x = {
  ...data.items[0],
  sourceUrl: data.items[0].source,
  categorySlug: data.items[0].category,
  file: lib.card(data.items[0]),
};
const wrap = (items) => ({ items, count: items.length, updatedAt: "2026-12-11" });
test("快照编号和原作唯一，拆解地址指向上游卡片", () => {
  for (const key of ["id", "source"])
    assert.equal(new Set(data.items.map((x) => x[key])).size, data.items.length);
  for (const row of data.items) assert.ok(lib.link(row).endsWith("/" + lib.card(row)));
});
test("只对有效数据去重，拒绝畸形索引和冲突记录", () => {
  assert.equal(clean(wrap([x, x])).items.length, 1);
  assert.throws(() => clean(wrap([x, { ...x, sourceUrl: "https://x.com/a/status/1" }])));
  assert.throws(() => clean(wrap([{ ...x, sourceUrl: "javascript:void(0)" }])));
  assert.throws(() => clean(wrap([{ ...x, file: "../outside.md" }])));
  assert.throws(() => clean({ ...wrap([x]), count: 2 }));
});
test("重复同步无变更，日期回退和数量骤减时保留原快照", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "taste-sync-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "snapshot.js");
  assert.equal(await save(data, file), true);
  assert.equal(await save(data, file), false);
  await assert.rejects(save({ ...data, updatedAt: "2020-01-01" }, file));
  await assert.rejects(save({ ...data, items: [] }, file));
  assert.deepEqual(await load(file), data);
});
test("Windows 检出后的 CRLF 索引仍可读取", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "taste-crlf-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "catalog.js");
  const snapshot = clean(wrap([x]));
  await save(snapshot, file);
  const original = await readFile(file, "utf8");
  await writeFile(file, original.replaceAll("\n", "\r\n"));
  assert.deepEqual(await load(file), snapshot);
});
test("场景提示不覆盖分类过滤", () => {
  assert.equal(find("展开途中再收起")[0].id, "3602c4a166ebcab6");
  assert.equal(find("紫微长篇批语遮挡追问框")[0].id, "421330fe74106f6a");
  assert.ok(find("快速开关", "print").every((row) => row.category === "print"));
  assert.equal(find("motion prompt", "tool")[0].id, "motion-prompt");
});
test("中英文、作者、近似匹配和无命中", () => {
  assert.ok(find("typography", "web").length > 0);
  assert.ok(find("品牌识别").length > 0);
  assert.ok(find("@emilkowalski").some((row) => row.creator === "@emilkowalski"));
  assert.ok(find("列表重新排序").some((row) => row.tagsZh.includes("可排序列表")));
  assert.ok(find("滚动视差的作品集").some((row) => row.tagsZh.includes("视差滚动")));
  assert.equal(find("zz-nomatches-83832").length, 0);
});
test("按需读取只提取手法等指定章节，不转发提示词", () => {
  assert.equal(
    sections(
      "# Name\n## Prompt for AI Agents\nNot here\n## Techniques / 实现手法\nUseful\n## Practice Exercise\nSkip",
    ),
    "## Techniques / 实现手法\nUseful",
  );
});
