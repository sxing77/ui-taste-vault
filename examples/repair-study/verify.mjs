// Run with Node 24. Only open the trusted, local, self-contained prototypes.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import {
  createCdpClient,
  launchHeadless,
  waitForPageWs,
  scheduleProfileCleanup,
} from "../../tools/browser.mjs";

const dir = path.dirname(fileURLToPath(import.meta.url));
const screenDir = path.join(dir, "screens");
fs.mkdirSync(screenDir, { recursive: true });
const ids = ["01", "02", "03"];
const target = process.argv[2];
if (!target) {
  const codes = await Promise.all(
    ids.map(
      (id) =>
        new Promise((resolve, reject) => {
          const worker = spawn(process.execPath, [fileURLToPath(import.meta.url), id], {
            stdio: "inherit",
            windowsHide: true,
          });
          worker.on("error", reject);
          worker.on("exit", (code) => resolve(code));
        }),
    ),
  );
  if (codes.some((code) => code !== 0)) throw Error("测试进程未完成，未合并结果");
  const checks = ids.flatMap((id) => JSON.parse(fs.readFileSync(path.join(screenDir, id + ".json"), "utf8")));
  fs.writeFileSync(path.join(screenDir, "checks.json"), JSON.stringify(checks, null, 2));
  const all = checks.flatMap((row) => Object.values(row.checks));
  console.log(all.filter((x) => x === true).length + "/" + all.length);
  process.exit(all.some((x) => x !== true) ? 1 : 0);
}
if (!ids.includes(target)) throw Error("Expected 01, 02 or 03");
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "handover-"));
const child = launchHeadless({ port: 0, userDataDir });
const rows = [];
let client;
const send = (method, params) => client.send(method, params);
async function run(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function visit(url) {
  const ready = new Promise((resolve) => {
    const off = client.on("Page.loadEventFired", () => {
      off();
      resolve();
    });
  });
  const nav = await send("Page.navigate", { url });
  if (nav.errorText) throw Error(nav.errorText);
  await ready;
  await run("document.fonts.ready.then(()=>true)");
  await sleep(450);
}
async function point(selector) {
  return run(`(()=>{
 const el=[...document.querySelectorAll('${selector}')].find(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden')
 if(!el)return null
 el.scrollIntoView({block:'nearest',behavior:'instant'})
 const b=el.getBoundingClientRect()
 return {x:b.left+b.width/2,y:b.top+b.height/2,disabled:el.disabled||el.getAttribute('aria-disabled')==='true'}
 })()`);
}
const q = (k) => '[data-qa="' + k + '"]';
const ticket = (id) => '[data-open="' + id + '"]';
async function click(selector, optional = false) {
  const p = await point(selector);
  if (!p) {
    if (optional) return false;
    throw Error("找不到 " + selector);
  }
  for (const type of ["mousePressed", "mouseReleased"])
    await send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
  await sleep(240);
  return true;
}
async function search(value) {
  await click(q("search"));
  await run(`document.querySelector('${q("search")}').select()`);
  await send("Input.insertText", { text: value });
  await sleep(330);
}
async function select(id) {
  await click(ticket(id));
  await click(q("next"), true);
  await sleep(230);
}
const initial = { R101: "待取", R102: "待取", R103: "待取", R104: "维修中", R105: "已取", R106: "待取" };
const statuses = async (changes = {}) => {
  const actual = await run("window.getStatuses()");
  return Object.entries({ ...initial, ...changes }).every(([key, value]) => actual[key] === value);
};
const visible = () => run('document.body.innerText.replace(/\\s+/g,"")');
async function snapshot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(screenDir, name + ".png"), Buffer.from(data, "base64"));
}
async function verify(id, device, width, height) {
  const url = pathToFileURL(path.join(dir, id + ".html")).href;
  const checks = {};
  const row = { id, device, checks };
  rows.push(row);
  const check = (name, ok) => (checks[name] = !!ok);
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: device === "phone",
  });
  const fit = () => run("document.documentElement.scrollWidth<=innerWidth+1");
  await visit(url);
  await snapshot(id + "-" + device + "-search");
  check("查找页无横向溢出", await fit());
  const text = await visible();
  check(
    "三件同号设备可区分",
    ["白色手冲壶", "银色咖啡机", "黑色咖啡机"].every((x) => text.includes(x)),
  );
  await visit(url + "?state=confirm");
  await snapshot(id + "-" + device + "-confirm");
  check("确认页无横向溢出", await fit());
  const confirmation = await visible();
  check(
    "确认页金额与附件",
    ["86", "滤网", "接水盘", "银色咖啡机"].every((x) => confirmation.includes(x)),
  );
  const attempt = async (name, action) => {
    try {
      await visit(url);
      check(name, await action());
    } catch (e) {
      checks[name] = e.message.slice(0, 180);
    }
  };
  await attempt("按尾号切换并重新定位", async () => {
    await search("1376");
    const first = await visible();
    await search("0618");
    const second = await visible();
    return (
      first.includes("台灯") &&
      !first.includes("银色咖啡机") &&
      second.includes("银色咖啡机") &&
      !second.includes("台灯")
    );
  });
  await attempt("确认收款后取消不改工单", async () => {
    await select("R103");
    await click(q("paid"));
    await click(q("cancel"));
    if (!(await statuses())) return false;
    await select("R103");
    await click(q("submit"), true);
    return (await statuses()) && !!(await point(q("paid")));
  });
  await attempt("未确认收款不能提交", async () => {
    await select("R103");
    await click(q("submit"), true);
    return (await statuses()) && !!(await point(q("paid")));
  });
  await attempt("只完成 R103 且不能重复提交", async () => {
    await select("R103");
    await click(q("paid"));
    await click(q("submit"));
    await sleep(400);
    if (!(await statuses({ R103: "已取" }))) return false;
    if (!(await point(q("search")))) return false;
    if (!(await run(`document.querySelector('${q("search")}').value==='0618'`))) await search("0618");
    await click(ticket("R103"), true);
    await click(q("next"), true);
    const submit = await point(q("submit"));
    return (!submit || submit.disabled) && (await statuses({ R103: "已取" }));
  });
  await attempt("已付款的 R101 也能单独交接", async () => {
    await select("R101");
    const paid = await point(q("paid"));
    if (paid && !paid.disabled && (await point(q("submit")))?.disabled) await click(q("paid"));
    await click(q("submit"));
    await sleep(350);
    return statuses({ R101: "已取" });
  });
  for (const [order, tail] of [
    ["R104", "0618"],
    ["R105", "7195"],
  ]) {
    await attempt("禁止交付 " + order, async () => {
      if (tail !== "0618") await search(tail);
      if (!(await visible()).includes(order)) return false;
      await click(ticket(order), true);
      await click(q("next"), true);
      await click(q("paid"), true);
      await click(q("submit"), true);
      return statuses();
    });
  }
  console.log(
    id,
    device,
    Object.entries(checks).filter(([k, v]) => v !== true),
  );
}
try {
  const active = path.join(userDataDir, "DevToolsActivePort");
  for (let k = 0; !fs.existsSync(active) && k < 120; k++) await sleep(100);
  const port = Number(fs.readFileSync(active, "utf8").split("\n")[0]);
  client = await createCdpClient(await waitForPageWs(port));
  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setBlockedURLs", { urls: ["http://*", "https://*"] });
  await verify(target, "desktop", 1440, 960);
  await verify(target, "phone", 390, 844);
  fs.writeFileSync(path.join(screenDir, target + ".json"), JSON.stringify(rows, null, 2));
} finally {
  client?.close();
  child.kill();
  scheduleProfileCleanup(userDataDir);
}
