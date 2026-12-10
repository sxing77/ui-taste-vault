import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchHeadless, waitForPageWs, createCdpClient, scheduleProfileCleanup } from './browser.mjs';

export const DEFAULT_VIEWPORTS = 'desktop:1440x900,mobile:390x844';

export function parseViewports(spec) {
  const entries = String(spec || DEFAULT_VIEWPORTS).split(',').map(s => s.trim()).filter(Boolean);
  if (!entries.length) throw new Error('No viewports parsed from --viewport');

  const seen = new Set();
  return entries.map(entry => {
    const sep = entry.indexOf(':');
    const label = sep === -1 ? null : entry.slice(0, sep).trim();
    const size = sep === -1 ? entry : entry.slice(sep + 1).trim();
    const m = /^(\d+)x(\d+)$/i.exec(size);
    if (!m) throw new Error(`Invalid viewport "${entry}" (expected [label:]WxH)`);

    const width = Number(m[1]);
    const height = Number(m[2]);
    const mobile = width <= 480;
    const finalLabel = label || `${width}x${height}`;
    if (seen.has(finalLabel)) throw new Error(`Duplicate viewport label "${finalLabel}"`);
    seen.add(finalLabel);

    return { label: finalLabel, width, height, deviceScaleFactor: mobile ? 2 : 1, mobile };
  });
}

const AUDIT_EXPR = `(() => {
  const de = document.documentElement;
  const overflowX = Math.max(0, de.scrollWidth - window.innerWidth);
  const loadedFonts = [...new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/^["']|["']$/g, '') + ':' + f.weight))];
  const failedFonts = [...new Set([...document.fonts].filter(f => f.status === 'error').map(f => f.family))];

  const fixedEls = [];
  let visibleElements = 0;
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.2) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    visibleElements++;
    if (cs.position === 'fixed' && r.width > 16 && r.height > 16 && r.width < window.innerWidth * 0.9) fixedEls.push(el);
  }

  const targets = Array.from(document.querySelectorAll('h1, h2, h3, button, a[href], [role=button]')).filter(el => {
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

  const imgs = Array.from(document.querySelectorAll('img'));
  const srcOf = img => img.currentSrc || img.getAttribute('src') || '';
  const brokenImages = imgs.filter(img => img.complete && img.naturalWidth === 0 && srcOf(img)).map(srcOf);
  const pendingImages = imgs.filter(img => !img.complete).map(img => srcOf(img) || '(no src)').slice(0, 8);

  const textChars = (document.body ? document.body.innerText : '').replace(/\\s+/g, '').length;
  const media = Array.from(document.querySelectorAll('img, svg, canvas, video')).filter(el => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.2;
  }).length;

  return {
    viewport: window.innerWidth + 'x' + window.innerHeight,
    scrollHeight: de.scrollHeight,
    overflowX,
    loadedFonts,
    failedFonts,
    brokenImages,
    pendingImages,
    overlaps: overlaps.slice(0, 8),
    content: { textChars, media, visibleElements, blank: textChars < 12 && media === 0 }
  };
})()`;

export async function runVisualQa(target, outDir, waitMs = 1400, viewportSpec = DEFAULT_VIEWPORTS) {
  const targetUrl = fs.existsSync(target) ? pathToFileURL(path.resolve(target)).href : target;
  const saveDir = path.resolve(outDir || path.join(os.tmpdir(), 'utv-qa-out'));
  fs.mkdirSync(saveDir, { recursive: true });

  const viewports = parseViewports(viewportSpec);
  const port = 19740 + Math.floor(Math.random() * 200);
  const userDir = path.join(os.tmpdir(), `utv-qa-prof-${Date.now()}`);
  const child = launchHeadless({ port, userDataDir: userDir });

  const consoleErrors = [];
  const consoleWarnings = [];
  const exceptions = [];
  const logEntries = [];
  let cdp;

  try {
    cdp = await createCdpClient(await waitForPageWs(port));

    cdp.on('Runtime.consoleAPICalled', p => {
      if (p.type !== 'error' && p.type !== 'warning') return;
      const text = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ').trim();
      if (p.type === 'error') consoleErrors.push({ type: p.type, text: text.slice(0, 300) });
      else consoleWarnings.push({ type: p.type, text: text.slice(0, 300) });
    });
    cdp.on('Runtime.exceptionThrown', p => {
      const d = p.exceptionDetails || {};
      exceptions.push((d.exception?.description || d.text || 'Unknown exception').slice(0, 300));
    });
    cdp.on('Log.entryAdded', p => {
      if (p.entry?.level !== 'error') return;
      const url = p.entry.url ? ` (${p.entry.url})` : '';
      logEntries.push(`${p.entry.source || 'log'}: ${p.entry.text || ''}${url}`.slice(0, 300));
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const shots = [];
    const cap = async name => {
      const s = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const fp = path.join(saveDir, name);
      fs.writeFileSync(fp, Buffer.from(s.data, 'base64'));
      shots.push(fp);
    };
    const audit = async () => (await cdp.send('Runtime.evaluate', { expression: AUDIT_EXPR, returnByValue: true }))?.result?.value;
    const scrollTo = async y => {
      await cdp.send('Runtime.evaluate', { expression: `window.scrollTo({top:${y},behavior:'instant'}); true;` });
      await new Promise(r => setTimeout(r, 600));
    };
    const waitLoaded = (timeoutMs = 15000) => new Promise(res => {
      const off = cdp.on('Page.loadEventFired', () => { off(); res(); });
      setTimeout(() => { off(); res(); }, timeoutMs);
    });

    const results = [];
    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.deviceScaleFactor,
        mobile: vp.mobile
      });
      const blankLoaded = waitLoaded(2000);
      await cdp.send('Page.navigate', { url: 'about:blank' });
      await blankLoaded;
      const loaded = waitLoaded();
      await cdp.send('Page.navigate', { url: targetUrl });
      await loaded;
      await cdp.send('Runtime.evaluate', {
        awaitPromise: true,
        expression: `document.fonts.ready.then(() => new Promise(r => setTimeout(r, ${waitMs})))`
      });

      const top = await audit();
      await cap(`qa-${vp.label}-top.png`);

      const totalH = top?.scrollHeight || vp.height;
      let mid = null;
      let bottom = null;
      if (totalH > vp.height * 1.45) {
        await scrollTo(Math.round((totalH - vp.height) * 0.42));
        mid = await audit();
        await cap(`qa-${vp.label}-mid.png`);

        await scrollTo(Math.max(0, totalH - vp.height));
        bottom = await audit();
        await cap(`qa-${vp.label}-bottom.png`);
      }

      results.push({ ...vp, top, mid, bottom });
    }

    const report = { url: targetUrl, viewports: results, consoleErrors, consoleWarnings, exceptions, logEntries, shots };
    const reportPath = path.join(saveDir, 'qa-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
    return { report, reportPath };
  } finally {
    if (cdp) cdp.close();
    try { child.kill(); } catch {}
    scheduleProfileCleanup(userDir);
  }
}
