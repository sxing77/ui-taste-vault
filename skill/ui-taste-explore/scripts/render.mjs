// Batch-render trusted local HTML drafts under identical viewing conditions.
// Usage: node render.mjs <draft-directory> <new-output-directory> [width height dpr]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import {
  createCdpClient,
  launchHeadless,
  waitForPageWs,
  scheduleProfileCleanup,
} from "../../../tools/browser.mjs";

const [input, output, w = "1440", h = "900", d = "1"] = process.argv.slice(2);
const width = Number(w),
  height = Number(h),
  deviceScaleFactor = Number(d);
if (
  !input ||
  !output ||
  ![width, height].every((n) => Number.isInteger(n) && n > 0) ||
  !(deviceScaleFactor > 0 && deviceScaleFactor <= 4) ||
  width * height * deviceScaleFactor ** 2 > 40000000
)
  throw Error("Usage: node render.mjs <trusted-input> <new-output> [width height dpr]");
const files = fs
  .readdirSync(input, { withFileTypes: true })
  .filter((f) => f.isFile() && f.name.endsWith(".html"))
  .map((f) => f.name)
  .sort();
if (!files.length) throw Error("No .html files");
fs.mkdirSync(output);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "taste-preview-"));
const port = 0;
let client, child;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function render(file) {
  const send = (method, params) => client.send(method, params);
  const url = pathToFileURL(path.resolve(input, file)).href;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
  const ready = new Promise((done) => {
    const off = client.on("Page.loadEventFired", () => {
      off();
      done();
    });
  });
  const nav = await send("Page.navigate", { url });
  if (nav.errorText) throw Error(nav.errorText);
  await ready;
  const result = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(img=>img.decode().catch(()=>null)))
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const problems=[]
    if(!document.body.innerText.trim()&&!document.querySelector('svg,img,canvas'))problems.push('blank')
    for(const img of document.images) if(!img.naturalWidth) problems.push('image: '+img.getAttribute('src'))
    for(const el of document.querySelectorAll('html,main,[data-fit]')){
      if(el.scrollWidth>el.clientWidth+1)problems.push(el.tagName+' horizontal overflow')
      if(el.tagName!=='HTML'&&el.scrollHeight>el.clientHeight+1)problems.push(el.tagName+' vertical overflow')
    }
    return problems
  })()`,
  });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
  const png = path.basename(file, ".html") + ".png";
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(output, png), Buffer.from(data, "base64"), { flag: "wx" });
  return { file, png, problems: result.result.value };
}
try {
  child = launchHeadless({ port, width, height, userDataDir });
  const active = path.join(userDataDir, "DevToolsActivePort");
  for (let i = 0; !fs.existsSync(active) && i < 120; i++) await pause(100);
  const localPort = Number(fs.readFileSync(active, "utf8").split("\n")[0]);
  client = await createCdpClient(await waitForPageWs(localPort));
  const rows = [];
  for (const file of files) {
    let timer;
    try {
      rows.push(
        await Promise.race([
          render(file),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error("Timeout: " + file)), 20000);
          }),
        ]),
      );
    } finally {
      clearTimeout(timer);
    }
  }
  fs.writeFileSync(
    path.join(output, "report.json"),
    JSON.stringify({ width, height, deviceScaleFactor, rows }, null, 2),
  );
  const errors = rows.filter((r) => r.problems.length);
  console.log(files.length + " rendered, " + errors.length + " flagged");
  if (errors.length) {
    console.error(errors);
    process.exitCode = 1;
  }
} finally {
  client?.close();
  child?.kill();
  scheduleProfileCleanup(userDataDir);
}
