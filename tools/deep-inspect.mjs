import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { STYLES_DIR } from './build-tokens.mjs';

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

function findBrowser() {
  for (const p of BROWSER_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error('Chrome/Edge not found');
}

async function waitWs(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('CDP timeout');
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        const id = ++seq;
        return new Promise((res, rej) => {
          pending.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      close() { try { ws.close(); } catch {} }
    }));
    ws.addEventListener('message', ev => {
      const m = JSON.parse(String(ev.data));
      if (m.id && pending.has(m.id)) {
        const { res, rej } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) rej(new Error(m.error.message)); else res(m.result);
      }
    });
    ws.addEventListener('error', reject);
  });
}

const INSPECT_EXPR = `(() => {
  const scrollHeight = document.documentElement.scrollHeight;
  const sticky = [];
  const fixed = [];
  const interactive = [];

  for (const el of Array.from(document.querySelectorAll('*'))) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 20 || r.height < 16) continue;
    if (cs.position === 'sticky' && sticky.length < 15) {
      sticky.push({ tag: el.tagName, top: cs.top, h: Math.round(r.height), text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 60) });
    }
    if (cs.position === 'fixed' && fixed.length < 12) {
      fixed.push({ tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height), text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 50) });
    }
    if ((el.tagName === 'BUTTON' || el.tagName === 'A') && interactive.length < 24) {
      interactive.push({
        tag: el.tagName,
        text: (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 40),
        bg: cs.backgroundColor,
        color: cs.color,
        radius: cs.borderRadius,
        w: Math.round(r.width),
        h: Math.round(r.height)
      });
    }
  }

  const headings = Array.from(document.querySelectorAll('h1,h2,h3')).slice(0, 20).map(h => {
    const cs = getComputedStyle(h);
    return { tag: h.tagName, size: cs.fontSize, weight: cs.fontWeight, font: cs.fontFamily.slice(0, 50), text: (h.innerText || '').replace(/\\s+/g, ' ').slice(0, 60) };
  });

  return { title: document.title, scrollHeight, viewportH: window.innerHeight, sticky, fixed, headings, interactive };
})()`;

export async function deepInspectSite(url, slug = 'deep-site', waitMs = 4200) {
  const port = 19500 + Math.floor(Math.random() * 400);
  const userDir = path.join(process.env.TEMP || 'C:\\Windows\\Temp', `utv-deep-${Date.now()}`);
  const child = spawn(findBrowser(), [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--window-size=1440,900', `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  const outDir = path.join(STYLES_DIR, 'captures', `${slug}-deep`);
  fs.mkdirSync(outDir, { recursive: true });

  let cdp;
  try {
    cdp = await connectCdp(await waitWs(port));
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, waitMs));

    const evalRes = await cdp.send('Runtime.evaluate', { expression: INSPECT_EXPR, returnByValue: true });
    const structure = evalRes?.result?.value || {};
    const totalH = Math.max(900, structure.scrollHeight || 3600);
    const stops = [0.08, 0.25, 0.45, 0.68, 0.90];
    const shots = [];

    for (let i = 0; i < stops.length; i++) {
      const y = Math.round((totalH - 900) * stops[i]);
      await cdp.send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y}); true;` });
      await new Promise(r => setTimeout(r, 950));
      const cap = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(outDir, `scroll-${i + 1}-y${y}.png`);
      fs.writeFileSync(file, Buffer.from(cap.data, 'base64'));
      shots.push(file);
    }

    const reportPath = path.join(outDir, 'structure.json');
    fs.writeFileSync(reportPath, JSON.stringify({ url, capturedAt: new Date().toISOString(), structure, shots }, null, 2), 'utf8');
    return { reportPath, structure, shots };
  } finally {
    if (cdp) cdp.close();
    try { child.kill(); } catch {}
    setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} }, 400);
  }
}

if (process.argv[1] && process.argv[1].endsWith('deep-inspect.mjs') && process.argv[2]) {
  const url = process.argv[2];
  const slug = process.argv[3] || 'site';
  deepInspectSite(url, slug).then(r => {
    console.log(`Deep inspected ${url}`);
    console.log(`  ScrollHeight: ${r.structure.scrollHeight}px | Sticky: ${r.structure.sticky?.length} | Fixed: ${r.structure.fixed?.length}`);
    console.log(`  Report: ${r.reportPath}`);
    for (const s of r.shots) console.log(`  Shot: ${s}`);
  }).catch(e => { console.error(e); process.exit(1); });
}
