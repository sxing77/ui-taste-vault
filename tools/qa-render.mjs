import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

function findBrowser() {
  for (const p of BROWSER_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error('Local Chrome/Edge not found');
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

const AUDIT_EXPR = `(() => {
  const overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
  const loadedFonts = [...new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/^["']|["']$/g, '') + ':' + f.weight))];
  const failedFonts = [...new Set([...document.fonts].filter(f => f.status === 'error').map(f => f.family))];

  // Check fixed element overlap against visible headings and buttons
  const fixedEls = Array.from(document.querySelectorAll('*')).filter(el => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.position === 'fixed' && parseFloat(cs.opacity) > 0.2 && cs.visibility !== 'hidden' && r.width > 16 && r.height > 16 && r.width < window.innerWidth * 0.9;
  });
  const targets = Array.from(document.querySelectorAll('h1, h2, h3, button, a.volt-btn')).filter(el => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.position !== 'fixed' && !el.closest('[style*="position: fixed"]') && parseFloat(cs.opacity) > 0.2 && r.width > 16 && r.height > 14 && r.top >= 0 && r.bottom <= window.innerHeight;
  });

  const overlaps = [];
  for (const fx of fixedEls) {
    const fr = fx.getBoundingClientRect();
    for (const tg of targets) {
      if (fx.contains(tg) || tg.contains(fx)) continue;
      const tr = tg.getBoundingClientRect();
      const ix = Math.max(0, Math.min(fr.right, tr.right) - Math.max(fr.left, tr.left));
      const iy = Math.max(0, Math.min(fr.bottom, tr.bottom) - Math.max(fr.top, tr.top));
      if (ix * iy > 180) {
        overlaps.push({
          fixed: (fx.innerText || fx.className || fx.tagName).toString().replace(/\\s+/g, ' ').slice(0, 32),
          target: (tg.innerText || tg.tagName).toString().replace(/\\s+/g, ' ').slice(0, 32),
          area: Math.round(ix * iy)
        });
      }
    }
  }

  // Check broken images
  const brokenImages = Array.from(document.querySelectorAll('img')).filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));

  return {
    viewport: window.innerWidth + 'x' + window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    overflowX,
    loadedFonts,
    failedFonts,
    brokenImages,
    overlaps: overlaps.slice(0, 8)
  };
})()`;

export async function runVisualQa(target, outDir, waitMs = 1400) {
  const targetUrl = fs.existsSync(target) ? pathToFileURL(path.resolve(target)).href : target;
  const saveDir = path.resolve(outDir || path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'utv-qa-out'));
  fs.mkdirSync(saveDir, { recursive: true });

  const port = 19740 + Math.floor(Math.random() * 200);
  const userDir = path.join(process.env.TEMP || 'C:\\Windows\\Temp', `utv-qa-prof-${Date.now()}`);
  const child = spawn(findBrowser(), [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1440,900',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  const consoleErrors = [];
  let cdp;
  try {
    cdp = await connectCdp(await waitWs(port));
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

    await cdp.send('Page.navigate', { url: targetUrl });
    await cdp.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `document.fonts.ready.then(() => new Promise(r => setTimeout(r, ${waitMs})))`
    });

    const desktopTop = (await cdp.send('Runtime.evaluate', { expression: AUDIT_EXPR, returnByValue: true }))?.result?.value;
    const shots = [];
    const cap = async name => {
      const s = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const fp = path.join(saveDir, name);
      fs.writeFileSync(fp, Buffer.from(s.data, 'base64'));
      shots.push(fp);
    };

    await cap('qa-desktop-top.png');

    const totalH = desktopTop?.scrollHeight || 900;
    let desktopMid = null;
    if (totalH > 1300) {
      const midY = Math.round((totalH - 900) * 0.42);
      await cdp.send('Runtime.evaluate', { expression: `window.scrollTo({top:${midY},behavior:'instant'}); true;` });
      await new Promise(r => setTimeout(r, 600));
      desktopMid = (await cdp.send('Runtime.evaluate', { expression: AUDIT_EXPR, returnByValue: true }))?.result?.value;
      await cap('qa-desktop-mid.png');

      await cdp.send('Runtime.evaluate', { expression: `window.scrollTo({top:${Math.max(0, totalH - 900)},behavior:'instant'}); true;` });
      await new Promise(r => setTimeout(r, 600));
      await cap('qa-desktop-bottom.png');
    }

    // Mobile 390x844 check
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Runtime.evaluate', { expression: `window.scrollTo({top:0,behavior:'instant'}); true;` });
    await new Promise(r => setTimeout(r, 600));
    const mobileTop = (await cdp.send('Runtime.evaluate', { expression: AUDIT_EXPR, returnByValue: true }))?.result?.value;
    await cap('qa-mobile-top.png');

    const report = { url: targetUrl, desktopTop, desktopMid, mobileTop, consoleErrors, shots };
    const reportPath = path.join(saveDir, 'qa-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
    return { report, reportPath };
  } finally {
    if (cdp) cdp.close();
    try { child.kill(); } catch {}
    setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} }, 400);
  }
}
