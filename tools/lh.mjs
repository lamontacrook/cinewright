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

// Documented exceptions: SEO audits a page cannot pass, each with the reason. Everything else on these pages is still
// asserted at 1.0 (Performance, Accessibility, Best practices, the other SEO audits one by one, LCP, CLS, TBT).
// An exception needs a reason string. The list is printed at the end of every run.
const NOINDEX = 'noindex by design: this view must not be indexed (404, search and form-result views), so is-crawlable cannot pass';
const NODESC = 'no meta description by design: the theme prints none for this view';
const EXCEPTIONS = [
  { slug: '404', audits: ['is-crawlable', 'meta-description'], reason: `${NOINDEX}; ${NODESC}` },
  { slug: 'search-empty', audits: ['is-crawlable', 'meta-description'], reason: `${NOINDEX}; ${NODESC}` },
  { slug: 'search-results', audits: ['is-crawlable', 'meta-description'], reason: `${NOINDEX}; ${NODESC}` },
  { slug: 'contact-sent', audits: ['is-crawlable'], reason: 'noindex by design: the contact page after sending (?sent=1) must not be indexed' },
  { slug: 'contact-error', audits: ['is-crawlable'], reason: 'noindex by design: the contact page showing a stored form error must not be indexed' },
  { slug: 'contact-fixture-sent', audits: ['is-crawlable'], reason: 'noindex by design: the contact form after sending (?sent=1), on a test fixture page' },
  { slug: 'contact-fixture-error', audits: ['is-crawlable'], reason: 'noindex by design: the contact form showing a stored error, on a test fixture page' },
  { slug: 'locked-page', audits: ['meta-description'], reason: 'password protected fixture: the theme withholds the description of locked content on purpose' },
  { slug: '4-week-film-school-on-line', audits: ['link-text'], reason: 'captured link text "here" (scholarships link) is kept verbatim; owner to reword' },
  { slug: 'kayaking', audits: ['link-text'], reason: 'captured link text "LEARN MORE" (faculty page) is kept verbatim; owner to reword' },
];
for (const e of EXCEPTIONS) if (!e.reason || !e.audits.length) throw new Error(`exception for ${e.slug} needs a reason and audits`);
// Every audit in Lighthouse's SEO category (checked against the installed lighthouse's default config; the manual
// structured-data audit has no score). A page with exceptions asserts each one not excepted, so nothing is skipped.
const SEO_AUDITS = ['is-crawlable', 'document-title', 'meta-description', 'http-status-code', 'link-text', 'crawlable-anchors', 'robots-txt', 'image-alt', 'hreflang', 'canonical'];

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
else {
  // assertMatrix: every page gets the three categories and the three metrics; a page without exceptions also gets the
  // SEO category; a page with exceptions gets each SEO audit not excepted, one by one.
  const all = base.ci.assert.assertions;
  const seo = { 'categories:seo': all['categories:seo'] };
  const common = Object.fromEntries(Object.entries(all).filter(([k]) => k !== 'categories:seo'));
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const slugs = EXCEPTIONS.map((e) => e.slug).filter((sl) => chosen.some((p) => p.slug === sl));
  const matrix = [{ matchingUrlPattern: '.*', assertions: common }];
  matrix.push({ matchingUrlPattern: slugs.length ? `^(?!.*/(?:${slugs.map(esc).join('|')})/index\\.html$).*` : '.*', assertions: seo });
  for (const e of EXCEPTIONS.filter((x) => slugs.includes(x.slug))) {
    matrix.push({
      matchingUrlPattern: `/${esc(e.slug)}/index\\.html$`,
      assertions: Object.fromEntries(SEO_AUDITS.filter((a) => !e.audits.includes(a)).map((a) => [a, ['error', { minScore: 1 }]])),
    });
  }
  base.ci.assert = { assertMatrix: matrix };
}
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
if (!noAssert) {
  console.log('\nlh: documented exceptions (audit not asserted on that page; everything else is):');
  for (const e of EXCEPTIONS.filter((x) => chosen.some((p) => p.slug === x.slug))) {
    const row = rows.find((x) => x.slug === e.slug);
    console.log(`  ${e.slug}: ${e.audits.join(', ')} - ${e.reason}${row ? '' : ' (page not run)'}`);
  }
}
console.log(`lh: ${rows.length} pages (${preset}); summary in dist/lh-${preset}.json`);
process.exit(r.status === null ? 1 : r.status);
