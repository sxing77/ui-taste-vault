import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const FIXED_CANDIDATES = [
  '%PROGRAMFILES%\\Google\\Chrome\\Application\\chrome.exe',
  '%PROGRAMFILES(X86)%\\Google\\Chrome\\Application\\chrome.exe',
  '%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe',
  '%PROGRAMFILES%\\Microsoft\\Edge\\Application\\msedge.exe',
  '%PROGRAMFILES(X86)%\\Microsoft\\Edge\\Application\\msedge.exe',
  '%LOCALAPPDATA%\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
  '/snap/bin/chromium'
];

const PATH_BINARIES = [
  'chrome.exe',
  'msedge.exe',
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
  'microsoft-edge'
];

function expandEnv(p) {
  let missing = false;
  const out = p.replace(/%([^%]+)%/g, (_, name) => {
    const val = process.env[name];
    if (!val) missing = true;
    return val || '';
  });
  return missing ? '' : out;
}

export function findBrowser() {
  const tried = [];
  const override = process.env.CHROME_PATH;
  if (override) {
    if (fs.existsSync(override)) return override;
    tried.push(`${override} (CHROME_PATH)`);
  }

  for (const raw of FIXED_CANDIDATES) {
    const p = expandEnv(raw);
    if (!p) continue;
    if (fs.existsSync(p)) return p;
    tried.push(p);
  }

  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue;
    for (const bin of PATH_BINARIES) {
      const p = path.join(dir, bin);
      if (fs.existsSync(p)) return p;
    }
  }

  throw new Error(
    `Local Chrome/Edge not found. Set CHROME_PATH to a Chromium-based browser binary. Tried: ${tried.join(', ')}`
  );
}

export function launchHeadless({ port, width = 1440, height = 900, userDataDir }) {
  return spawn(findBrowser(), [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });
}

export async function waitForPageWs(port, timeoutMs = 12000) {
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
  throw new Error(`Timeout waiting for headless browser DevTools endpoint on port ${port}`);
}

export function createCdpClient(wsUrl) {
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
          if (!listeners.has(event)) listeners.set(event, new Set());
          const set = listeners.get(event);
          set.add(fn);
          return () => set.delete(fn);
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
        for (const fn of [...listeners.get(msg.method)]) fn(msg.params);
      }
    });

    ws.addEventListener('error', err => reject(err));
  });
}

export function scheduleProfileCleanup(userDataDir, delayMs = 400) {
  setTimeout(() => {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }, delayMs);
}
