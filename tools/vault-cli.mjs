#!/usr/bin/env node
import { readCatalog, loadStyle, exportStyle, syncStudioBundle } from './build-tokens.mjs';
import { extractStyleFromTarget } from './extract-style.mjs';
import { deepInspectSite } from './deep-inspect.mjs';
import { runVisualQa, DEFAULT_VIEWPORTS } from './qa-render.mjs';

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[k] = true;
      } else {
        flags[k] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { pos, flags };
}

function usage() {
  console.log(`UI Taste Vault CLI (v1.0)
Usage:
  vault-cli.mjs list
  vault-cli.mjs show <style-id>
  vault-cli.mjs export <style-id> --out <dir>
  vault-cli.mjs extract <url-or-html-path> [--slug <id>] [--name <title>] [--category <cat>] [--register]
  vault-cli.mjs inspect <url> [--slug <id>] [--wait <ms>]
  vault-cli.mjs qa <url-or-html-path> [--out <dir>] [--wait <ms>] [--viewport "[label:]WxH,..."]
  vault-cli.mjs sync-preview`);
}

async function main() {
  const { pos, flags } = parseFlags(process.argv.slice(2));
  const cmd = pos[0];

  if (!cmd || cmd === 'help' || flags.help) {
    usage();
    return;
  }

  if (cmd === 'list') {
    const cat = readCatalog();
    console.log(`\nUI Taste Vault (${cat.styles.length} styles | updated ${cat.updatedAt})\n`);
    for (const s of cat.styles) {
      console.log(`  ${s.id.padEnd(22)} | ${s.mode.padEnd(5)} | ${s.accent.padEnd(7)} | ${s.category.padEnd(10)} | ${s.name}`);
    }
    console.log('');
    return;
  }

  if (cmd === 'show') {
    const id = pos[1];
    if (!id) throw new Error('Missing <style-id>');
    const style = loadStyle(id);
    console.log(JSON.stringify(style, null, 2));
    return;
  }

  if (cmd === 'export') {
    const id = pos[1];
    const out = flags.out || './ui-taste-export';
    if (!id) throw new Error('Missing <style-id>');
    const { cssPath, mdPath } = exportStyle(id, out);
    console.log(`Exported style "${id}":`);
    console.log(`  CSS : ${cssPath}`);
    console.log(`  SPEC: ${mdPath}`);
    return;
  }

  if (cmd === 'extract') {
    const target = pos[1];
    if (!target) throw new Error('Missing <url-or-html-path>');
    console.log(`Extracting visual DNA from: ${target} ...`);
    const res = await extractStyleFromTarget(target, {
      slug: flags.slug,
      name: flags.name,
      category: flags.category,
      waitMs: flags.wait ? Number(flags.wait) : undefined,
      register: Boolean(flags.register)
    });
    console.log(`Done! Method: ${res.method}`);
    if (res.fallbackReason) console.log(`  (CDP fallback note: ${res.fallbackReason})`);
    console.log(`  Style ID  : ${res.gene.id}`);
    console.log(`  Canvas    : ${res.gene.tokens['--ut-bg-canvas']} | Accent: ${res.gene.tokens['--ut-accent']}`);
    console.log(`  Saved JSON: ${res.outPath}`);
    if (res.screenshot) console.log(`  Screenshot: ${res.screenshot}`);
    if (flags.register) console.log(`  Registered into catalog.json & synced preview studio.`);
    return;
  }

  if (cmd === 'inspect') {
    const target = pos[1];
    if (!target) throw new Error('Missing <url>');
    const res = await deepInspectSite(target, flags.slug || 'site', flags.wait ? Number(flags.wait) : 4200);
    console.log(`Deep inspected ${target}`);
    console.log(`  ScrollHeight: ${res.structure.scrollHeight}px | Sticky: ${res.structure.sticky?.length || 0} | Fixed: ${res.structure.fixed?.length || 0}`);
    console.log(`  Report: ${res.reportPath}`);
    for (const s of res.shots) console.log(`  Shot  : ${s}`);
    return;
  }

  if (cmd === 'qa') {
    const target = pos[1];
    if (!target) throw new Error('Missing <url-or-html-path>');
    const { report, reportPath } = await runVisualQa(
      target,
      flags.out,
      flags.wait ? Number(flags.wait) : 1400,
      flags.viewport || DEFAULT_VIEWPORTS
    );

    console.log(`\nVisual QA Completed: ${target}`);
    for (const vp of report.viewports) {
      const stops = [['top', vp.top], ['mid', vp.mid], ['bottom', vp.bottom]].filter(([, a]) => a);
      for (const [stop, a] of stops) {
        const parts = [
          `overflowX=${a.overflowX}px`,
          `overlaps=${a.overlaps?.length || 0}`,
          `brokenImgs=${a.brokenImages?.length || 0}`,
          a.content?.blank ? 'BLANK-RENDER' : null
        ].filter(Boolean);
        console.log(`  [${vp.label} ${vp.width}x${vp.height} ${stop}] ${parts.join(' | ')}`);
        if (a.overlaps?.length) console.log(`    [WARN] overlaps:`, JSON.stringify(a.overlaps));
        if (a.brokenImages?.length) console.log(`    [WARN] broken images:`, JSON.stringify(a.brokenImages));
        if (a.pendingImages?.length) console.log(`    [INFO] pending images:`, JSON.stringify(a.pendingImages));
      }
      console.log(`  [${vp.label}] WebFonts: ${(vp.top?.loadedFonts || []).join(', ') || '(NONE — system fonts or fallback)'}`);
      if (vp.top?.failedFonts?.length) console.log(`    [WARN] failed fonts:`, JSON.stringify(vp.top.failedFonts));
    }
    if (report.consoleErrors.length) console.log(`  [WARN] console errors (${report.consoleErrors.length}):`, JSON.stringify(report.consoleErrors.slice(0, 5)));
    if (report.consoleWarnings?.length) console.log(`  [INFO] console warnings (${report.consoleWarnings.length}):`, JSON.stringify(report.consoleWarnings.slice(0, 5)));
    if (report.exceptions.length) console.log(`  [WARN] uncaught exceptions (${report.exceptions.length}):`, JSON.stringify(report.exceptions.slice(0, 5)));
    if (report.logEntries.length) console.log(`  [WARN] browser log errors (${report.logEntries.length}):`, JSON.stringify(report.logEntries.slice(0, 5)));
    console.log(`  Report             : ${reportPath}`);
    for (const s of report.shots) console.log(`  Shot               : ${s}`);
    console.log('');
    return;
  }

  if (cmd === 'sync-preview') {
    const { bundlePath, count } = syncStudioBundle();
    console.log(`Synced ${count} styles -> ${bundlePath}`);
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
