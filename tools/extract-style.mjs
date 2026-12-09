import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { STYLES_DIR, CATALOG_PATH, readCatalog, syncStudioBundle } from './build-tokens.mjs';

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

function findLocalBrowser() {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function parseRgb(str) {
  if (!str) return null;
  const m = String(str).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (m) {
    const a = m[4] === undefined ? 1 : Number(m[4]);
    if (a < 0.08) return null;
    return { r: Math.round(Number(m[1])), g: Math.round(Number(m[2])), b: Math.round(Number(m[3])), a };
  }
  const hex = String(str).trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1
    };
  }
  return null;
}

function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function luminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.7152 * 0 + 0.0722 * bs;
}

// Perceptual chroma (0..1) avoids false positives on near-white pastels like #FEE2E2
function chroma({ r, g, b }) {
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
}

function hsvSaturation({ r, g, b }) {
  const max = Math.max(r, g, b);
  if (max === 0) return 0;
  return (max - Math.min(r, g, b)) / max;
}

function shiftColor(rgb, delta) {
  return {
    r: Math.max(0, Math.min(255, rgb.r + delta)),
    g: Math.max(0, Math.min(255, rgb.g + delta)),
    b: Math.max(0, Math.min(255, rgb.b + delta)),
    a: 1
  };
}

function contrastRatio(c1, c2) {
  const l1 = luminance(c1);
  const l2 = luminance(c2);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function cleanFontStack(raw, fallbackZh = '"PingFang SC", "Microsoft YaHei", sans-serif') {
  if (!raw) return fallbackZh;
  const genericRe = /^(sans-serif|serif|monospace|system-ui|ui-sans-serif|ui-monospace)$/i;
  const isSerif = /\bserif\b|song|ming|georgia|garamond|playfair|editorial/i.test(raw) && !/sans-serif/i.test(raw);
  const isMono = /\bmono\b|consolas|courier|fira code|jetbrains/i.test(raw);
  const parts = String(raw)
    .split(',')
    .map(p => p.trim().replace(/^["']|["']$/g, ''))
    .filter(p => p && !/fallback|__nextjs|__variable/i.test(p))
    .map(p => (p.toLowerCase() === 'inter' ? 'Inter' : p))
    .map(p => (/\s/.test(p) ? `"${p}"` : p));
  const named = [...new Set(parts.filter(p => !genericRe.test(p)))].slice(0, 3);
  const generics = [...new Set(parts.filter(p => genericRe.test(p)))];
  if (isSerif) {
    if (!named.some(p => /Songti|STSong|SimSun|Noto Serif/i.test(p))) {
      named.push('"Songti SC"', '"STSong"', '"SimSun"', 'Georgia');
    }
    return [...named, 'serif'].join(', ');
  }
  if (isMono) {
    return [...new Set([...named, 'Consolas', 'monospace'])].join(', ');
  }
  if (!named.some(p => /PingFang|YaHei|Heiti/i.test(p))) {
    named.push('"PingFang SC"', '"Microsoft YaHei"');
  }
  const tail = generics.length ? generics : ['system-ui', 'sans-serif'];
  return [...named, ...tail].join(', ');
}

function cleanShadow(raw) {
  if (!raw || raw === 'none') return 'none';
  // Split shadow layers safely ignoring commas inside rgb()/oklab()/color()
  const layers = [];
  let cur = '';
  let depth = 0;
  for (const ch of String(raw)) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      layers.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) layers.push(cur.trim());

  const valid = layers.filter(l => {
    if (/rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/i.test(l)) return false;
    if (/0px\s+0px\s+0px\s+0px/i.test(l)) return false;
    return true;
  });
  return valid.length ? valid.join(', ') : 'none';
}

async function waitForDevToolsWs(port, timeoutMs = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Timeout waiting for headless browser DevTools endpoint');
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          const id = ++seq;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(event, fn) {
          if (!listeners.has(event)) listeners.set(event, []);
          listeners.get(event).push(fn);
        },
        close() {
          try { ws.close(); } catch {}
        }
      });
    });

    ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });

    ws.addEventListener('error', err => reject(err));
  });
}

// Universal browser-side normalizer: resolves oklch(), oklab(), color(display-p3), CSS vars into exact RGBA!
const DOM_AUDIT_EXPR = `(() => {
  const cv = document.createElement('canvas');
  cv.width = 1; cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });

  const normColor = (val) => {
    if (!val || val === 'transparent' || val === 'rgba(0, 0, 0, 0)') return null;
    try {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0,0,0,0)';
      cx.fillStyle = val;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      if (d[3] < 22) return null;
      const a = +(d[3] / 255).toFixed(2);
      return a >= 0.99 ? \`rgb(\${d[0]}, \${d[1]}, \${d[2]})\` : \`rgba(\${d[0]}, \${d[1]}, \${d[2]}, \${a})\`;
    } catch {
      return null;
    }
  };

  const bump = (map, raw, w = 1) => {
    const c = normColor(raw);
    if (!c) return;
    map.set(c, (map.get(c) || 0) + w);
  };

  const body = document.body;
  const html = document.documentElement;
  const bodyCs = getComputedStyle(body);
  const htmlCs = getComputedStyle(html);

  // Detect true rendered canvas background (handles full-bleed wrapper divs common in Next.js / Tailwind)
  let trueCanvas = normColor(bodyCs.backgroundColor) || normColor(htmlCs.backgroundColor);
  const probes = [[80, 180], [window.innerWidth - 80, 180], [80, window.innerHeight - 120]];
  const canvasVotes = new Map();
  if (trueCanvas) bump(canvasVotes, trueCanvas, 3);
  for (const [px, py] of probes) {
    const stack = document.elementsFromPoint(px, py) || [];
    for (const el of stack) {
      const r = el.getBoundingClientRect();
      if (r.width >= window.innerWidth * 0.75 && r.height >= window.innerHeight * 0.45) {
        bump(canvasVotes, getComputedStyle(el).backgroundColor, 5);
        break;
      }
    }
  }
  const topCanvas = [...canvasVotes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (topCanvas) trueCanvas = topCanvas;

  // Read :root CSS custom properties (shadcn / Tailwind v4 design tokens!)
  const rootVars = {};
  const varNames = ['--background', '--foreground', '--card', '--primary', '--primary-foreground', '--secondary', '--muted', '--accent', '--border', '--radius'];
  for (const vn of varNames) {
    const raw = htmlCs.getPropertyValue(vn).trim() || bodyCs.getPropertyValue(vn).trim();
    if (raw) {
      rootVars[vn] = vn === '--radius' ? raw : (normColor(raw) || raw);
    }
  }

  const bgCounts = new Map();
  const surfaceCounts = new Map();
  const inkCounts = new Map();
  const ctaCandidates = [];
  const accentCandidates = new Map();
  const radii = [];
  const borders = [];
  const shadows = [];
  const clips = [];

  const nodes = Array.from(document.querySelectorAll('body, header, nav, main, section, article, aside, div, h1, h2, h3, p, a, button, input')).slice(0, 420);
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.15) continue;

    const areaWeight = Math.min(10, Math.max(1, (rect.width * rect.height) / 28000));
    const normBg = normColor(cs.backgroundColor);
    const normInk = normColor(cs.color);

    if (normBg) {
      bump(bgCounts, normBg, areaWeight);
      if (rect.width >= 180 && rect.width <= window.innerWidth * 0.85 && rect.height >= 60 && normBg !== trueCanvas) {
        bump(surfaceCounts, normBg, areaWeight);
      }
    }
    if (normInk) bump(inkCounts, normInk, 1);

    const tag = el.tagName.toLowerCase();
    const isCta = (tag === 'button' || (tag === 'a' && rect.height >= 30 && rect.width >= 72)) && rect.top < 1100;
    if (isCta && normBg && normBg !== trueCanvas) {
      ctaCandidates.push({
        text: (el.innerText || '').trim().slice(0, 24),
        bg: normBg,
        ink: normInk,
        radius: cs.borderRadius,
        border: normColor(cs.borderTopColor),
        area: rect.width * rect.height
      });
    }

    if (tag === 'button' || tag === 'a' || el.className?.toString().match(/btn|cta|accent|primary|brand|badge/i)) {
      if (normBg) bump(accentCandidates, normBg, 3);
      if (normInk) bump(accentCandidates, normInk, 2);
    }

    if (cs.borderRadius && cs.borderRadius !== '0px') radii.push(cs.borderRadius);
    if (cs.borderTopWidth && parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') {
      const bc = normColor(cs.borderTopColor);
      if (bc) borders.push({ width: cs.borderTopWidth, color: bc });
    }
    if (cs.boxShadow && cs.boxShadow !== 'none') shadows.push(cs.boxShadow);
    if (cs.clipPath && cs.clipPath !== 'none') clips.push(cs.clipPath);
  }

  const h1 = document.querySelector('h1, h2');
  const code = document.querySelector('code, pre, kbd');
  const h1Cs = h1 ? getComputedStyle(h1) : bodyCs;
  const codeCs = code ? getComputedStyle(code) : null;

  const topEntries = map => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);

  return {
    title: document.title || location.hostname || 'Untitled',
    url: location.href,
    canvasBg: trueCanvas || normColor(bodyCs.backgroundColor),
    bodyInk: normColor(h1Cs.color) || normColor(bodyCs.color),
    rootVars,
    displayFont: h1Cs.fontFamily,
    displayWeight: h1Cs.fontWeight,
    bodyFont: bodyCs.fontFamily,
    monoFont: codeCs ? codeCs.fontFamily : '"JetBrains Mono", Consolas, monospace',
    bgTop: topEntries(bgCounts),
    surfaceTop: topEntries(surfaceCounts),
    inkTop: topEntries(inkCounts),
    ctaCandidates: ctaCandidates.slice(0, 12),
    accentTop: topEntries(accentCandidates),
    radii: radii.slice(0, 36),
    borders: borders.slice(0, 24),
    shadows: shadows.slice(0, 12),
    clips: clips.slice(0, 6)
  };
})()`;

async function extractViaBrowser(targetUrl, heroShotPath, foldShotPath, waitMs = 2600) {
  const browserBin = findLocalBrowser();
  if (!browserBin) throw new Error('No local Chrome/Edge found');

  const port = 19222 + Math.floor(Math.random() * 1000);
  const userDataDir = path.join(process.env.TEMP || 'C:\\Windows\\Temp', `utv-cdp-${Date.now()}-${Math.floor(Math.random() * 999)}`);
  const child = spawn(browserBin, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=1440,900',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  let cdp = null;
  try {
    const wsUrl = await waitForDevToolsWs(port, 12000);
    cdp = await createCdpClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: 900, deviceScaleFactor: 1, mobile: false
    });

    const loadDone = new Promise(res => {
      cdp.on('Page.loadEventFired', () => res());
      setTimeout(res, 15000);
    });
    await cdp.send('Page.navigate', { url: targetUrl });
    await loadDone;
    await new Promise(r => setTimeout(r, waitMs));

    // Wait out splash preloaders / GSAP reveal transitions until visible hero content paints
    const readinessStart = Date.now();
    while (Date.now() - readinessStart < 6500) {
      const check = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const hs = Array.from(document.querySelectorAll('h1, h2, nav a, header a, button'));
          let visibleCount = 0;
          for (const el of hs) {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (r.top >= -20 && r.top < 860 && r.width > 12 && r.height > 12 && parseFloat(cs.opacity) > 0.45 && cs.visibility !== 'hidden') {
              visibleCount++;
            }
          }
          const loader = document.querySelector('[class*="preload" i], [class*="splash" i], [class*="loading-screen" i]');
          const loaderBlocking = loader && parseFloat(getComputedStyle(loader).opacity) > 0.3 && getComputedStyle(loader).display !== 'none';
          return { visibleCount, loaderBlocking };
        })()`,
        returnByValue: true
      });
      const v = check?.result?.value;
      if (v && v.visibleCount >= 2 && !v.loaderBlocking) break;
      await new Promise(r => setTimeout(r, 650));
    }

    let savedHero = null;
    let savedFold = null;
    if (heroShotPath) {
      let shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      // If hero capture looks nearly blank (< 18KB PNG), gently trigger scroll/reveal and retry once
      if (shot?.data && Buffer.from(shot.data, 'base64').length < 18000) {
        await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0, 120); true;' });
        await new Promise(r => setTimeout(r, 900));
        await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0); true;' });
        await new Promise(r => setTimeout(r, 1400));
        shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      }
      if (shot?.data) {
        fs.mkdirSync(path.dirname(heroShotPath), { recursive: true });
        fs.writeFileSync(heroShotPath, Buffer.from(shot.data, 'base64'));
        savedHero = heroShotPath;
      }
    }

    const evalRes = await cdp.send('Runtime.evaluate', {
      expression: DOM_AUDIT_EXPR,
      returnByValue: true
    });
    const audit = evalRes?.result?.value;
    if (!audit) throw new Error('Failed to evaluate DOM styles');

    if (foldShotPath) {
      await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0, 860); true;' });
      await new Promise(r => setTimeout(r, 1100));
      const shot2 = await cdp.send('Page.captureScreenshot', { format: 'png' });
      if (shot2?.data) {
        fs.mkdirSync(path.dirname(foldShotPath), { recursive: true });
        fs.writeFileSync(foldShotPath, Buffer.from(shot2.data, 'base64'));
        savedFold = foldShotPath;
      }
    }

    return { audit, method: 'headless-cdp-v3', screenshot: savedHero, foldScreenshot: savedFold };
  } finally {
    if (cdp) cdp.close();
    try { child.kill(); } catch {}
    setTimeout(() => { try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {} }, 400);
  }
}

async function extractViaStaticFetch(target) {
  let html = '';
  if (fs.existsSync(target)) {
    html = fs.readFileSync(target, 'utf8');
  } else {
    const res = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0 UITasteExtractor/2.0' } });
    html = await res.text();
  }
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const hexMatches = html.match(/#[0-9a-fA-F]{6}\b/g) || [];
  const counts = new Map();
  for (const h of hexMatches) {
    const u = h.toUpperCase();
    counts.set(u, (counts.get(u) || 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const fontMatch = html.match(/font-family\s*:\s*([^;"}]+)/i);
  const radMatch = html.match(/border-radius\s*:\s*([^;"}]+)/i);

  return {
    method: 'static-fallback',
    screenshot: null,
    foldScreenshot: null,
    audit: {
      title: titleMatch ? titleMatch[1].trim() : target,
      url: target,
      canvasBg: sorted[0]?.[0] || '#F4F1EA',
      bodyInk: sorted[1]?.[0] || '#161513',
      rootVars: {},
      displayFont: fontMatch ? fontMatch[1].trim() : '"PingFang SC", sans-serif',
      displayWeight: '700',
      bodyFont: fontMatch ? fontMatch[1].trim() : '"PingFang SC", sans-serif',
      monoFont: '"JetBrains Mono", Consolas, monospace',
      bgTop: sorted.slice(0, 6),
      surfaceTop: [],
      inkTop: sorted.slice(0, 6),
      ctaCandidates: [],
      accentTop: sorted.slice(0, 12),
      radii: radMatch ? [radMatch[1].trim()] : ['0px'],
      borders: [],
      shadows: [],
      clips: []
    }
  };
}

function synthesizeGene(audit, opts) {
  const rv = audit.rootVars || {};
  const canvasRgb =
    parseRgb(audit.canvasBg) ||
    parseRgb(rv['--background']) ||
    parseRgb(audit.bgTop?.[0]?.[0]) ||
    { r: 244, g: 241, b: 234, a: 1 };

  const isDark = luminance(canvasRgb) < 0.32;

  const detectedSurface = parseRgb(rv['--card']) || parseRgb(audit.surfaceTop?.[0]?.[0]);
  const surfaceRgb =
    detectedSurface && Math.abs(luminance(detectedSurface) - luminance(canvasRgb)) < 0.25
      ? detectedSurface
      : shiftColor(canvasRgb, isDark ? 12 : -10);

  const elevatedRgb = shiftColor(surfaceRgb, isDark ? 10 : 8);

  let inkRgb = parseRgb(rv['--foreground']) || parseRgb(audit.bodyInk);
  if (!inkRgb || contrastRatio(canvasRgb, inkRgb) < 4.5) {
    inkRgb = isDark ? { r: 245, g: 245, b: 245, a: 1 } : { r: 20, g: 20, b: 19, a: 1 };
  }
  const secondaryRgb = shiftColor(inkRgb, isDark ? -75 : 65);
  const mutedRgb = shiftColor(inkRgb, isDark ? -125 : 110);

  // Pick accent intelligently:
  // 1) Check true high-chroma accent (chroma >= 0.25 & hsvSat >= 0.45 -> filters out washed pastels like #FEE2E2!)
  // 2) Or honor monochrome luxury primary CTA (e.g. crisp white CTA on deep obsidian canvas!)
  let accentRgb = null;
  let bestScore = -1;
  for (const [col, weight] of [...(audit.accentTop || []), ...(audit.bgTop || [])]) {
    const rgb = parseRgb(col);
    if (!rgb) continue;
    const ch = chroma(rgb);
    const sat = hsvSaturation(rgb);
    const cr = contrastRatio(canvasRgb, rgb);
    if (ch < 0.25 || sat < 0.42 || cr < 2.2) continue;
    const score = ch * 4 + sat * 2 + Math.min(3, Math.log10(weight + 1)) + (cr > 3.5 ? 1.2 : 0);
    if (score > bestScore) {
      bestScore = score;
      accentRgb = rgb;
    }
  }

  // Prefer prominent Hero CTA button fill if it's a deliberate monochrome high-contrast design
  const heroCta = (audit.ctaCandidates || []).find(c => {
    const rgb = parseRgb(c.bg);
    return rgb && contrastRatio(canvasRgb, rgb) >= 7.0;
  });
  if (heroCta && (!accentRgb || bestScore < 4.5)) {
    const ctaRgb = parseRgb(heroCta.bg);
    if (ctaRgb) accentRgb = ctaRgb;
  }

  if (!accentRgb) {
    accentRgb = isDark ? { r: 245, g: 245, b: 245, a: 1 } : { r: 20, g: 20, b: 19, a: 1 };
  }

  const accentInk = luminance(accentRgb) > 0.42 ? '#0A0A0B' : '#FFFFFF';
  const primaryRadius = (() => {
    if (rv['--radius'] && /^\d*\.?\d+(px|rem)$/.test(rv['--radius'])) {
      const m = rv['--radius'].match(/^(\d*\.?\d+)(px|rem)$/);
      return m[2] === 'rem' ? `${Math.round(parseFloat(m[1]) * 16)}px` : `${Math.round(parseFloat(m[1]))}px`;
    }
    const nums = (audit.radii || [])
      .map(r => parseFloat(r))
      .filter(n => !Number.isNaN(n) && n <= 28);
    if (!nums.length) return '0px';
    nums.sort((a, b) => a - b);
    return `${Math.round(nums[Math.floor(nums.length * 0.5)])}px`;
  })();

  const borderSample = audit.borders?.[0];
  const borderWidth = borderSample ? borderSample.width : '1px';
  const cleanShadows = (audit.shadows || []).map(cleanShadow).filter(s => s !== 'none');
  const primaryShadow = cleanShadows[0] || (isDark ? '0 16px 40px rgba(0,0,0,0.42)' : '0 2px 10px rgba(20,20,19,0.08)');
  const primaryClip = audit.clips?.[0] || 'none';

  const slug = opts.slug || String(audit.title || 'extracted')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28) || `extracted-${Date.now().toString().slice(-4)}`;

  const accentHex = rgbToHex(accentRgb);
  const canvasHex = rgbToHex(canvasRgb);

  return {
    id: slug,
    name: opts.name || `${audit.title}（提取风格）`,
    enName: slug.replace(/^\d+-/, '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    bestFor: opts.category ? [opts.category] : ['网站改造', '参考站复用'],
    inspiration: [audit.url],
    summary: `由真实目标站点 (${audit.url}) 自动抽离的${isDark ? '深色' : '浅色'}视觉基因，已通过 Canvas 2D 色彩归一化（支持 OKLCH/OKLAB）与对比度校验。`,
    extractedFrom: {
      url: audit.url,
      capturedAt: new Date().toISOString().slice(0, 10),
      mode: isDark ? 'dark' : 'light',
      rootVars: rv,
      heroCtaSample: heroCta || null
    },
    tokens: {
      '--ut-bg-canvas': canvasHex,
      '--ut-bg-surface': rgbToHex(surfaceRgb),
      '--ut-bg-elevated': rgbToHex(elevatedRgb),
      '--ut-bg-inverted': rgbToHex(inkRgb),
      '--ut-ink-primary': rgbToHex(inkRgb),
      '--ut-ink-secondary': rgbToHex(secondaryRgb),
      '--ut-ink-muted': rgbToHex(mutedRgb),
      '--ut-ink-on-inverted': canvasHex,
      '--ut-border-subtle': isDark ? 'rgba(255,255,255,0.11)' : 'rgba(20,20,19,0.12)',
      '--ut-border-strong': isDark ? 'rgba(255,255,255,0.26)' : rgbToHex(inkRgb),
      '--ut-accent': accentHex,
      '--ut-accent-hover': rgbToHex(shiftColor(accentRgb, isDark ? -18 : 18)),
      '--ut-accent-soft': `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.14)`,
      '--ut-accent-ink': accentInk,
      '--ut-danger': '#E82127',
      '--ut-success': '#16A34A',
      '--ut-radius-card': primaryRadius,
      '--ut-radius-control': primaryRadius,
      '--ut-radius-pill': parseFloat(primaryRadius) >= 8 ? '999px' : primaryRadius,
      '--ut-border-width': borderWidth,
      '--ut-clip-card': primaryClip,
      '--ut-clip-control': 'none',
      '--ut-shadow-card': primaryShadow,
      '--ut-shadow-control': 'none',
      '--ut-shadow-control-active': 'none',
      '--ut-press-y': '1px',
      '--ut-grain-opacity': isDark ? '0.025' : '0.015',
      '--ut-grid-pattern': 'none',
      '--ut-grid-size': '24px 24px',
      '--ut-backdrop-blur': isDark ? '12px' : '0px',
      '--ut-font-display': cleanFontStack(audit.displayFont),
      '--ut-font-body': cleanFontStack(audit.bodyFont),
      '--ut-font-mono': cleanFontStack(audit.monoFont, '"JetBrains Mono", Consolas, monospace'),
      '--ut-display-weight': String(audit.displayWeight || '700'),
      '--ut-display-tracking': '-0.025em',
      '--ut-ease': 'cubic-bezier(0.22, 1, 0.36, 1)',
      '--ut-duration': '160ms'
    },
    layoutGrammar: [
      `保持与参考站 (${audit.url}) 一致的${isDark ? '深色低噪展台层级' : '浅色出版物呼吸感'}与主次视觉锚点`,
      `容器几何延续提取出的 ${primaryRadius} 圆角与 ${borderWidth} 极细边框秩序`,
      '禁止只做表面换色：须在二次多模态精炼步骤结合首屏与二屏截图补全真实布局结构语法'
    ],
    signatureMoves: [
      `主强调色 ${accentHex} 精准锁定主行动点与激活态，绝不滥用杂色`,
      '通过画布/表面/浮层三级微色差建立现代工业精致度'
    ],
    forbidden: [
      '严禁复制参考站的品牌 Logo、原图文案、受版权保护的 3D/插画素材与临时节日装饰',
      '禁止混入与提取基因冲突的默认紫蓝渐变或杂乱彩色标签'
    ]
  };
}

export async function extractStyleFromTarget(target, opts = {}) {
  const isLocalFile = fs.existsSync(target);
  const targetUrl = isLocalFile ? pathToFileURL(path.resolve(target)).href : target;
  const slugHint = opts.slug || `ext-${Date.now().toString().slice(-5)}`;
  const heroRel = `captures/${slugHint}.png`;
  const foldRel = `captures/${slugHint}-fold.png`;
  const heroAbs = path.join(STYLES_DIR, heroRel);
  const foldAbs = path.join(STYLES_DIR, foldRel);

  let result;
  try {
    result = await extractViaBrowser(targetUrl, heroAbs, foldAbs, opts.waitMs || 2600);
  } catch (err) {
    result = await extractViaStaticFetch(target);
    result.fallbackReason = err.message;
  }

  const gene = synthesizeGene(result.audit, opts);
  const fileName = `${gene.id}.json`;
  const outPath = path.join(STYLES_DIR, fileName);
  fs.writeFileSync(outPath, JSON.stringify(gene, null, 2), 'utf8');

  if (opts.register) {
    const catalog = readCatalog();
    const existingIdx = catalog.styles.findIndex(s => s.id === gene.id);
    const entry = {
      id: gene.id,
      file: fileName,
      name: gene.name,
      category: opts.category || '外部提取',
      accent: gene.tokens['--ut-accent'],
      canvas: gene.tokens['--ut-bg-canvas'],
      mode: gene.extractedFrom.mode,
      capture: result.screenshot ? heroRel : null,
      foldCapture: result.foldScreenshot ? foldRel : null
    };
    if (existingIdx >= 0) catalog.styles[existingIdx] = entry;
    else catalog.styles.push(entry);
    catalog.updatedAt = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(CATALOG_PATH, JSON.stringify(catalog, null, 2), 'utf8');
    syncStudioBundle();
  }

  return {
    gene,
    outPath,
    method: result.method,
    screenshot: result.screenshot,
    foldScreenshot: result.foldScreenshot,
    fallbackReason: result.fallbackReason || null
  };
}
