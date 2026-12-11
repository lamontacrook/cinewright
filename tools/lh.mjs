#!/usr/bin/env node
// Lighthouse CI over the static snapshot.
//
//   npm run lh                         every page in dist/snapshot/pages.json, mobile preset, 3 runs, with the assertions
//   node tools/lh.mjs --desktop        same with the desktop preset
//   node tools/lh.mjs --only=a,b       only these slugs (for iterating); --runs=1 for a quick look
//   node tools/lh.mjs --no-assert      collect and write results without asserting
//
// lighthouserc.json cannot read pages.json, so this script writes dist/lighthouserc.run.json: lighthouserc.json plus
// ci.collect.url (one http URL per page, "/<slug>/index.html", served by LHCI's own static server over dist/snapshot),
// the preset, and an output folder per preset. It then runs `lhci autorun`. Chrome: the system Google Chrome is found by
// chrome-launcher; set CHROME_PATH to use another (for example Playwright's Chromium).
// Writes .lighthouseci/<preset>/ (reports, git-ignored) and dist/lh-<preset>.json (one row per page: median-run scores and metrics).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const preset = process.argv.includes('--desktop') ? 'desktop' : 'mobile';
const only = arg('only').split(',').filter(Boolean);
const runs = Number(arg('runs')) || 3;
const noAssert = process.argv.includes('--no-assert');

const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/snapshot/pages.json'), 'utf8'));
const chosen = only.length ? pages.filter((p) => only.includes(p.slug)) : pages;
if (!chosen.length) throw new Error('no pages selected');

const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'lighthouserc.json'), 'utf8'));
base.ci.collect.url = chosen.map((p) => `/${p.file}`);
base.ci.collect.numberOfRuns = runs;
// Mobile is Lighthouse's default (Moto G Power, simulated slow 4G, 4x CPU); the desktop run adds the desktop preset.
base.ci.collect.settings = { ...(base.ci.collect.settings || {}), ...(preset === 'desktop' ? { preset: 'desktop' } : {}) };
base.ci.upload.outputDir = `.lighthouseci/${preset}`;
if (noAssert) delete base.ci.assert;
const rc = path.join(ROOT, 'dist/lighthouserc.run.json');
fs.writeFileSync(rc, JSON.stringify(base, null, 2));
fs.rmSync(path.join(ROOT, base.ci.upload.outputDir), { recursive: true, force: true });

const bin = path.join(ROOT, 'node_modules/.bin/lhci');
const r = spawnSync(bin, ['autorun', `--config=${rc}`], { cwd: ROOT, stdio: 'inherit', env: process.env });

// Summary: the median run (by performance, as LHCI picks it) of every page.
const dir = path.join(ROOT, base.ci.upload.outputDir);
const byUrl = new Map();
for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
  if (!/\.report\.json$/.test(f)) continue;
  const lhr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const key = new URL(lhr.finalUrl).pathname;
  if (!byUrl.has(key)) byUrl.set(key, []);
  byUrl.get(key).push(lhr);
}
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rows = [];
for (const [key, list] of byUrl) {
  const cat = (id) => Math.round(med(list.map((l) => l.categories[id].score)) * 100);
  const aud = (id) => med(list.map((l) => l.audits[id].numericValue));
  rows.push({
    slug: key.split('/')[1], runs: list.length,
    performance: cat('performance'), accessibility: cat('accessibility'), bestPractices: cat('best-practices'), seo: cat('seo'),
    lcp: Math.round(aud('largest-contentful-paint')), cls: Number(aud('cumulative-layout-shift').toFixed(4)), tbt: Math.round(aud('total-blocking-time')),
    version: list[0].lighthouseVersion, chrome: list[0].environment.hostUserAgent,
  });
}
rows.sort((a, b) => a.slug.localeCompare(b.slug));
fs.writeFileSync(path.join(ROOT, `dist/lh-${preset}.json`), JSON.stringify(rows, null, 2));
console.log(`lh: ${rows.length} pages (${preset}); summary in dist/lh-${preset}.json`);
process.exit(r.status === null ? 1 : r.status);
