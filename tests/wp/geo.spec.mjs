import { test, expect } from '@playwright/test';
import * as cheerio from 'cheerio';
import fs from 'node:fs';
import { manifest, setReal } from './audit-pages.mjs';

// Task 17: GEO content check. What an AI engine reads: the HTML as served (no JavaScript), the heading outline,
// image alternatives, the workshop facts, the internal links, and the agreement between JSON-LD, canonical,
// og:url, /llms.txt, the sitemap and robots.txt.
//
// Pages: the real Cinewright pages (manifest entries that are not "skip") and the home page, loaded the same way
// a11y.spec.mjs loads them (tests/wp/fixtures.php, option cw_test_real; on in beforeAll, off in afterAll).
// Fixture pages, the 404, search and the contact result views are not content assertions. Two fixture workshops
// (/ws-full/ with every fact, /ws-undated/ with none) are the reference for the workshop checks and the
// "no invented facts" structured-data checks.
//
// Why the live pages and not the snapshot: the default `npm test` does not build the snapshot (about 2.5
// minutes), and everything checked here is in the HTML WordPress serves, so this spec reads the pages from the
// running Playground (HTTP, parsed with cheerio) and uses a browser only for the JavaScript-off comparison.
//
// EXPECTED FAILURES. Where a check fails because of the owner's captured words (an empty captured alt text, the
// link text "here", an h2 with nothing under it, a link to a page that was not carried over, a workshop with no
// summary sentence) the failure is listed in EXPECTED with a reason, one entry per page and per check. The
// words are not rewritten and the check is not weakened for other pages. An entry that no longer fails makes
// the test fail ("remove the entry"), and an entry with a count pins the number of items, so the list cannot go
// stale. Each entry is also a row in docs/wp/geo-gaps.md.
const PORT = Number(process.env.CW_PORT || 9400);
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGIN = new URL(BASE).origin;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
const VAGUE_LINK_TEXT = new Set(['here', 'click here', 'click', 'learn more', 'read more', 'more', 'link', 'this link', 'this page', 'details']);
const FACT_WORDS = 1200;

const EXPECTED = {};
/** Adds an expected failure. count pins the number of failing items (omit when the number is not the point). */
function expectFail(slug, check, reason, count) {
  (EXPECTED[slug] ||= {})[check] = { reason, count };
}

// ---------------------------------------------------------------------------------------------------------
const PAGES = [{ slug: 'index', path: '/', template: '' }]
  .concat(manifest().filter((e) => e.status !== 'skip').map((e) => ({ slug: e.slug, path: `/${e.slug}/`, template: e.template || '' })));
const WORKSHOPS = PAGES.filter((p) => p.template === 'templates/workshop.php');
const REFERENCE = [{ slug: 'ws-full', path: '/ws-full/' }, { slug: 'ws-undated', path: '/ws-undated/' }];

const inventory = JSON.parse(fs.readFileSync(new URL('../../docs/wp/inventory.json', import.meta.url), 'utf8'));
const pathOf = (u) => new URL(u).pathname;
// A URL the theme can answer: the live-site URL of every inventory page that is carried over (archives included)
// and the single post.
const INVENTORY_PATHS = new Set(inventory.pages.filter((p) => p.migrate).map((p) => pathOf(p.url)).concat((inventory.posts.urls || []).map(pathOf)));
const NOT_CARRIED = new Map(inventory.pages.filter((p) => !p.migrate).map((p) => [pathOf(p.url), p]));
const SNAPSHOT_PATHS = new Set(PAGES.map((p) => p.path));

// Every page /llms.txt lists: the real pages plus the pages the test site also publishes (fixture workshops and
// posts that the home page and archives list). A link to any published page resolves.
let published;
const PUBLISHED_PATHS = () => (published ||= new Set([...SITE.llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => new URL(m[1]).pathname)));

const text = (s) => String(s).replace(/\s+/g, ' ').trim();
const short = (s, n = 60) => (text(s).length > n ? `${text(s).slice(0, n)}...` : text(s));

/** Loaded pages: slug -> { status, html, $, url, canonical }. */
const LOADED = new Map();
const SITE = {};

async function load(request, slug, path) {
  const res = await request.get(path);
  const html = await res.text();
  for (const w of NOTICE_WORDS) expect(html.replace(/<[^>]+>/g, ''), `${path} shows ${w}`).not.toContain(w);
  const $ = cheerio.load(html);
  const page = { slug, path, status: res.status(), html, $, url: `${ORIGIN}${path}`, canonical: $('link[rel="canonical"]').map((i, e) => $(e).attr('href')).get() };
  LOADED.set(slug, page);
  return page;
}

test.setTimeout(120_000);

test.beforeAll(async ({ request }) => {
  test.setTimeout(400_000);
  await setReal(request, true);
  for (const p of PAGES) await load(request, p.slug, p.path);
  for (const p of REFERENCE) await load(request, p.slug, p.path);
  SITE.llms = await (await request.get('/llms.txt')).text();
  SITE.robots = await (await request.get('/robots.txt')).text();
  const index = await (await request.get('/wp-sitemap.xml')).text();
  SITE.sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  SITE.sitemapUrls = [];
  for (const s of SITE.sitemaps) {
    const body = await (await request.get(s)).text();
    SITE.sitemapUrls.push(...[...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  }
});
test.afterAll(async ({ request }) => {
  await setReal(request, false);
});

/** Applies the expected-failure rule for one page and one check. */
function verdict(slug, check, failures) {
  const exp = EXPECTED[slug]?.[check];
  if (!exp) {
    expect(failures, `${slug}: ${check}`).toEqual([]);
    return;
  }
  expect(failures.length, `${slug}: ${check} is an expected failure (${exp.reason}) but no longer fails: remove the entry in EXPECTED and the row in docs/wp/geo-gaps.md\n`).toBeGreaterThan(0);
  if (exp.count !== undefined) expect(failures.length, `${slug}: ${check} expected ${exp.count} failing items (${exp.reason}), got:\n${failures.join('\n')}`).toBe(exp.count);
}

/** Every <script type="application/ld+json"> parsed; the nodes of every @graph flattened. */
function jsonld($) {
  const blocks = $('script[type="application/ld+json"]').map((i, e) => $(e).html()).get();
  const parsed = blocks.map((b) => JSON.parse(b));
  const nodes = parsed.flatMap((p) => (Array.isArray(p['@graph']) ? p['@graph'] : [p]));
  return { blocks, parsed, nodes };
}
const typesOf = (node) => [].concat(node['@type'] || []);

// ---------------------------------------------------------------------------------------------------------
// Owner content that fails a check. Reasons are the owner's words as captured; see docs/wp/geo-gaps.md.
// ---------------------------------------------------------------------------------------------------------
const NO_SUMMARY = 'the workshop has no one-sentence summary (meta _cw_summary is empty); the theme does not make one up';
for (const w of WORKSHOPS) expectFail(w.slug, 'workshop-summary', NO_SUMMARY);

const ALT = 'captured image has empty alt text; the owner decides which images are decorative and describes the rest (not rewritten)';
const H2 = 'captured heading used as styled text: the next element is another heading, an image or a button, not a paragraph (not rewritten)';
const WORDING = 'captured link text is generic ("here", "LEARN MORE"); kept verbatim until the owner rewords it';
const LINK = 'captured link to an address that no page has (no such page in the inventory)';
// [page, check, number of failing items, reason]
const OWNER_CONTENT = [
  ['4-week-film-school-on-line', 'content-alt', 1, ALT],
  ['argentina', 'content-alt', 1, ALT],
  ['backwindow', 'content-alt', 2, ALT],
  ['buenos-aires', 'content-alt', 3, ALT],
  ['documentary-launching-pad', 'content-alt', 1, ALT],
  ['embrace', 'content-alt', 2, ALT],
  ['india-up-close', 'content-alt', 1, ALT],
  ['kayaking', 'content-alt', 3, ALT],
  ['mexico-maine-media-1', 'content-alt', 1, ALT],
  ['production-splash-page', 'content-alt', 7, ALT],
  ['rearwindowseries', 'content-alt', 2, ALT],
  ['sea-kayaking-mmw', 'content-alt', 1, ALT],
  ['spain', 'content-alt', 3, ALT],
  ['what-is-a-cinewright-2', 'content-alt', 1, ALT],
  ['who-we-are-4', 'content-alt', 1, ALT],
  ['why-a-workshop', 'content-alt', 1, ALT],
  ['artist-way', 'h2-sections', 1, H2],
  ['backwindow', 'h2-sections', 3, H2],
  ['buenos-aires', 'h2-sections', 1, H2],
  ['calendar', 'h2-sections', 27, H2],
  ['embrace', 'h2-sections', 4, H2],
  ['kayaking', 'h2-sections', 1, H2],
  ['production-splash-page', 'h2-sections', 2, H2],
  ['productions', 'h2-sections', 3, H2],
  ['rearwindowseries', 'h2-sections', 3, H2],
  ['registration-doc-school', 'h2-sections', 1, H2],
  ['spain', 'h2-sections', 1, H2],
  ['who-we-are-4', 'h2-sections', 1, H2],
  ['why-a-workshop', 'h2-sections', 1, H2],
  ['4-week-film-school-on-line', 'link-wording', 1, WORDING],
  ['calendar', 'link-wording', 11, WORDING],
  ['kayaking', 'link-wording', 1, WORDING],
  ['backwindow', 'internal-links', 1, LINK],
  ['ciff', 'internal-links', 1, LINK],
  ['cinewright', 'internal-links', 1, LINK],
  ['india-up-close', 'internal-links', 1, LINK],
  ['productions', 'internal-links', 3, LINK],
];
for (const [slug, check, count, reason] of OWNER_CONTENT) expectFail(slug, check, reason, count);
expectFail('_site', 'shared-descriptions', 'argentina and buenos-aires repeat the same captured text, so they share one description', 1);

// ---------------------------------------------------------------------------------------------------------
test.describe('pages: copy and structure', () => {
  for (const p of PAGES) {
    test(`${p.slug}: loads, one canonical, no PHP notice`, () => {
      const page = LOADED.get(p.slug);
      expect(page.status).toBe(200);
      expect(page.canonical, 'one canonical').toHaveLength(1);
    });

    test(`${p.slug}: body copy is in the HTML with JavaScript off (within 2%)`, async ({ browser }) => {
      const read = async (js) => {
        const ctx = await browser.newContext({ javaScriptEnabled: js });
        try {
          await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
          const page = await ctx.newPage();
          await page.goto(`${BASE}${p.path}`, { waitUntil: 'load' });
          if (js) await page.waitForTimeout(400);
          return text(await page.evaluate(() => document.querySelector('main').textContent));
        } finally {
          await ctx.close();
        }
      };
      const off = await read(false);
      const on = await read(true);
      expect(off.length, `${p.slug} has no text in main`).toBeGreaterThan(0);
      const diff = Math.abs(on.length - off.length) / Math.max(on.length, off.length);
      expect(diff, `text with JS off ${off.length}, on ${on.length}`).toBeLessThanOrEqual(0.02);
    });

    test(`${p.slug}: one h1, no skipped heading level`, () => {
      const { $ } = LOADED.get(p.slug);
      const failures = [];
      const heads = $('h1,h2,h3,h4,h5,h6').toArray().map((e) => ({ level: Number(e.tagName[1]), text: short($(e).text(), 40) }));
      const h1s = heads.filter((h) => h.level === 1);
      if (h1s.length !== 1) failures.push(`${h1s.length} h1 elements`);
      heads.forEach((h, i) => {
        const prev = i === 0 ? 0 : heads[i - 1].level;
        if (h.level > prev + 1) failures.push(`h${h.level} "${h.text}" follows ${i === 0 ? 'nothing' : `h${prev}`}`);
      });
      verdict(p.slug, 'headings', failures);
    });

    // A section that exists to hold a form (the contact form) counts as holding content; an h2 followed by nothing
    // readable, or by only a heading, image or button, does not.
    test(`${p.slug}: each h2 section holds a paragraph, a list, a table or a form`, () => {
      const { $ } = LOADED.get(p.slug);
      const els = $('main *').toArray();
      const failures = [];
      els.forEach((el, i) => {
        if (el.tagName !== 'h2') return;
        let has = false;
        for (let j = i + 1; j < els.length && !/^h[12]$/.test(els[j].tagName); j++) {
          const t = els[j].tagName;
          if (/^(p|ul|ol|dl|blockquote|table|form)$/.test(t) && text($(els[j]).text()) !== '') { has = true; break; }
        }
        if (!has) failures.push(`h2 "${short($(el).text(), 50)}" has no paragraph or list under it`);
      });
      verdict(p.slug, 'h2-sections', failures);
    });

    test(`${p.slug}: every image has alt; decorative ones have alt=""; content images have alt text`, () => {
      const { $ } = LOADED.get(p.slug);
      const contract = [];
      $('img').each((i, e) => {
        const src = short($(e).attr('src') || '', 50);
        if ($(e).attr('alt') === undefined) contract.push(`no alt attribute: ${src}`);
        const decorative = $(e).closest('[aria-hidden="true"],[role="presentation"],[role="none"]').length > 0;
        if (decorative && $(e).attr('alt') !== undefined && text($(e).attr('alt')) !== '') contract.push(`decorative image with alt text: ${src}`);
      });
      expect(contract, `${p.slug}: alt contract`).toEqual([]);
      const empty = $('.entry-content img').toArray().filter((e) => $(e).attr('alt') !== undefined && text($(e).attr('alt')) === '' && !$(e).closest('[aria-hidden="true"],[role="presentation"],[role="none"]').length)
        .map((e) => `content image with empty alt: ${short($(e).attr('src') || '', 70)}`);
      verdict(p.slug, 'content-alt', empty);
    });

    test(`${p.slug}: link wording says where the link goes`, () => {
      const { $ } = LOADED.get(p.slug);
      const failures = $('a[href]').toArray()
        .map((e) => ({ t: text($(e).attr('aria-label') || $(e).text()).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(), href: $(e).attr('href') }))
        .filter((l) => VAGUE_LINK_TEXT.has(l.t) && !/^https?:\/\/([a-z]+\.)?example\.(com|org|net)\//i.test(l.href)) // example.* is fixture data
        .map((l) => `"${l.t}" -> ${short(l.href, 60)}`);
      verdict(p.slug, 'link-wording', failures);
    });

    test(`${p.slug}: every internal link resolves to a page in the snapshot or the inventory`, () => {
      const { $, url } = LOADED.get(p.slug);
      const failures = [];
      const seen = new Set();
      $('a[href]').each((i, e) => {
        const href = $(e).attr('href').trim();
        if (/^(#|mailto:|tel:|sms:|javascript:)/i.test(href)) return;
        let u;
        try { u = new URL(href, url); } catch { failures.push(`unparseable link ${href}`); return; }
        if (u.origin !== ORIGIN) return;
        const path = /\.[a-z0-9]{2,4}$/i.test(u.pathname) || u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
        if (/^\/(wp-content|wp-admin|wp-json|wp-includes)\//.test(path) || /^\/(llms\.txt|robots\.txt|wp-sitemap|feed|wp-login\.php)/.test(path) || /\.[a-z0-9]{2,4}$/i.test(path)) return;
        if (u.search && path === '/') return; // /?s= style views of the home URL
        if (seen.has(path)) return;
        seen.add(path);
        if (SNAPSHOT_PATHS.has(path) || INVENTORY_PATHS.has(path) || PUBLISHED_PATHS().has(path)) return;
        const gone = NOT_CARRIED.get(path);
        failures.push(gone ? `link to a page not carried over (${gone.archetype === 'protected' ? 'password protected' : gone.archetype}): ${path}` : `link to a page that does not exist: ${path}`);
      });
      verdict(p.slug, 'internal-links', failures);
    });

    test(`${p.slug}: canonical, og:url, JSON-LD and breadcrumb URLs agree (host, trailing slash)`, () => {
      const { $, url, canonical } = LOADED.get(p.slug);
      const failures = [];
      if (canonical[0] !== url) failures.push(`canonical ${canonical[0]} is not ${url}`);
      const og = $('meta[property="og:url"]').map((i, e) => $(e).attr('content')).get();
      if (og.length !== 1 || og[0] !== canonical[0]) failures.push(`og:url ${JSON.stringify(og)} is not the canonical`);
      const { nodes } = jsonld($);
      const same = (value, where) => {
        let u;
        try { u = new URL(value); } catch { failures.push(`${where}: not an absolute URL ${value}`); return; }
        if (u.origin !== ORIGIN) return; // another site (sameAs, embeds, the live-site thumbnails)
        if (!u.pathname.endsWith('/') && !/\.[a-z0-9]{2,4}$/i.test(u.pathname)) failures.push(`${where}: ${value} has no trailing slash`);
      };
      for (const n of nodes) {
        for (const key of ['url', 'item', '@id']) if (typeof n[key] === 'string') same(n[key].split('#')[0], `${typesOf(n)} ${key}`);
        if (typesOf(n).includes('WebPage') && n.url !== canonical[0]) failures.push(`WebPage.url ${n.url} is not the canonical`);
        if (typesOf(n).includes('Event') && n.url !== canonical[0]) failures.push(`Event.url ${n.url} is not the canonical`);
        if (typesOf(n).includes('BreadcrumbList')) {
          for (const li of n.itemListElement || []) if (li.item) same(li.item, `breadcrumb ${li.name}`);
          const last = (n.itemListElement || []).at(-1);
          if (last && last.item && last.item !== canonical[0]) failures.push(`last breadcrumb item ${last.item} is not the canonical`);
        }
      }
      if (p.slug !== 'index' && !nodes.some((n) => typesOf(n).includes('WebPage'))) failures.push('no WebPage node');
      if (!SITE.llms.includes(`](${canonical[0]})`)) failures.push('canonical is not a link in /llms.txt');
      if (!SITE.sitemapUrls.includes(canonical[0])) failures.push('canonical is not in the sitemap');
      verdict(p.slug, 'urls-agree', failures);
    });

    test(`${p.slug}: meta description is set and under 160 characters`, () => {
      const { $ } = LOADED.get(p.slug);
      const d = $('meta[name="description"]').map((i, e) => $(e).attr('content')).get();
      expect(d, 'exactly one description').toHaveLength(1);
      expect(text(d[0]).length, 'description is not empty').toBeGreaterThan(0);
      expect(d[0].length, `description is ${d[0].length} characters`).toBeLessThanOrEqual(160);
    });

    test(`${p.slug}: structured data parses and states no empty value`, () => {
      const { $ } = LOADED.get(p.slug);
      const { blocks, nodes } = jsonld($);
      expect(blocks.length, 'at least one JSON-LD block').toBeGreaterThan(0);
      const bad = [];
      const walk = (v, path) => {
        if (v === null || v === '' || (Array.isArray(v) && v.length === 0)) bad.push(path);
        else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
        else if (typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
        else if (typeof v === 'string' && /placeholder/i.test(v)) bad.push(`${path} says placeholder`);
      };
      nodes.forEach((n, i) => walk(n, `${typesOf(n)}#${i}`));
      expect(bad).toEqual([]);
    });
  }
});

// ---------------------------------------------------------------------------------------------------------
test.describe('workshop pages: summary and facts first, and no invented facts in structured data', () => {
  const first = (page) => {
    const $ = cheerio.load(page.html);
    const main = $('main');
    const facts = main.find('dl.facts').first();
    const summary = main.find('.summary').first();
    if (facts.length) facts.before('§FACTS§');
    if (summary.length) summary.before('§SUMMARY§');
    const t = text(main.text());
    return { factsAt: t.indexOf('§FACTS§'), summaryAt: t.indexOf('§SUMMARY§'), summaryText: summary.length ? text(summary.text()) : '' };
  };

  for (const w of [...WORKSHOPS, ...REFERENCE]) {
    test(`${w.slug}: dl.facts within the first ${FACT_WORDS} characters of the main text`, () => {
      const r = first(LOADED.get(w.slug));
      verdict(w.slug, 'workshop-facts', r.factsAt >= 0 && r.factsAt <= FACT_WORDS ? [] : [`dl.facts at ${r.factsAt}`]);
    });
    if (w.slug !== 'ws-undated') test(`${w.slug}: the summary sentence within the first ${FACT_WORDS} characters of the main text`, () => {
      const r = first(LOADED.get(w.slug));
      verdict(w.slug, 'workshop-summary', r.summaryAt >= 0 && r.summaryAt <= FACT_WORDS && r.summaryText !== '' ? [] : [`summary at ${r.summaryAt}`]);
    });
    test(`${w.slug}: JSON-LD ${w.slug === 'ws-full' ? 'has an Event with every fact' : 'has no Event, offers or dates (nothing entered, nothing invented)'}`, () => {
      const { $ } = LOADED.get(w.slug);
      const { blocks, nodes } = jsonld($);
      const raw = blocks.join('\n');
      if (w.slug === 'ws-full') {
        const ev = nodes.find((n) => typesOf(n).includes('Event'));
        expect(ev, 'Event node').toBeTruthy();
        expect(ev.startDate).toBe('2099-03-02');
        expect(ev.endDate).toBe('2099-03-09');
        expect(ev.location.name).toBe('Test place F');
        expect(ev.offers.price).toBe('5100');
        expect(ev.offers.priceCurrency).toBe('USD');
        expect(ev.maximumAttendeeCapacity).toBe(7);
        expect(ev.description).toBe('Full summary sentence.');
      } else {
        expect(nodes.filter((n) => typesOf(n).includes('Event')), 'Event nodes').toEqual([]);
        for (const key of ['offers', 'startDate', 'endDate', 'maximumAttendeeCapacity', 'priceCurrency']) expect(raw, `${w.slug} states ${key}`).not.toContain(`"${key}"`);
      }
    });
  }

  test('every other real page also states no Event', () => {
    const states = PAGES.filter((p) => !WORKSHOPS.includes(p)).filter((p) => jsonld(LOADED.get(p.slug).$).nodes.some((n) => typesOf(n).includes('Event'))).map((p) => p.slug);
    expect(states).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------
test.describe('site: /llms.txt, sitemap, robots.txt, descriptions', () => {
  const noindex = (slug) => /noindex/i.test(LOADED.get(slug).$('meta[name="robots"]').attr('content') || '');

  test('/llms.txt lists every published, indexable real page', () => {
    const missing = PAGES.filter((p) => !noindex(p.slug)).filter((p) => !SITE.llms.includes(`](${LOADED.get(p.slug).canonical[0]})`)).map((p) => p.slug);
    expect(missing).toEqual([]);
  });

  test('/llms.txt lists no noindex, password-protected or skipped page', () => {
    const urls = [...SITE.llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    const skip = manifest().filter((e) => e.status === 'skip' && e.slug !== 'index').map((e) => `${ORIGIN}/${e.slug}/`);
    expect(urls.filter((u) => skip.includes(u)), 'skipped manifest pages').toEqual([]);
    expect(urls.filter((u) => /private-videos|4-week-doc-school-private|videos-2/.test(u)), 'locked pages').toEqual([]);
    expect(PAGES.filter((p) => noindex(p.slug)).map((p) => p.slug).filter((s) => urls.includes(LOADED.get(s).canonical[0])), 'noindex pages').toEqual([]);
  });

  test('/llms.txt: every link is on this host and ends with a slash', () => {
    const urls = [...SITE.llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(5);
    const bad = urls.filter((u) => {
      const x = new URL(u);
      return x.origin !== ORIGIN || !x.pathname.endsWith('/');
    });
    expect(bad).toEqual([]);
  });

  test('sitemap: every URL is on this host and ends with a slash; none is a noindex page', () => {
    const bad = SITE.sitemapUrls.filter((u) => new URL(u).origin !== ORIGIN || !new URL(u).pathname.endsWith('/'));
    expect(bad).toEqual([]);
    expect(PAGES.filter((p) => noindex(p.slug)).map((p) => p.slug).filter((s) => SITE.sitemapUrls.includes(LOADED.get(s).canonical[0]))).toEqual([]);
  });

  test('robots.txt: one Sitemap line, on this host, and it answers', async ({ request }) => {
    const lines = SITE.robots.split('\n').filter((l) => /^Sitemap:/i.test(l));
    expect(lines).toHaveLength(1);
    const url = lines[0].replace(/^Sitemap:\s*/i, '').trim();
    expect(new URL(url).origin).toBe(ORIGIN);
    expect((await request.get(url)).status()).toBe(200);
    expect(SITE.sitemaps.every((s) => new URL(s).origin === ORIGIN)).toBe(true);
  });

  test('robots.txt allows the AI crawlers and search bots', () => {
    const groups = new Map();
    let agents = [];
    let open = false;
    for (const raw of SITE.robots.split('\n')) {
      const line = raw.trim();
      const m = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
      if (!m) continue;
      const key = m[1].toLowerCase();
      if (key === 'user-agent') {
        if (open) { agents = []; open = false; }
        agents.push(m[2]);
        for (const a of agents) if (!groups.has(a)) groups.set(a, []);
      } else if (key === 'allow' || key === 'disallow') {
        open = true;
        for (const a of agents) groups.get(a).push([key, m[2]]);
      }
    }
    const blocked = [];
    for (const bot of BOTS) {
      const rules = groups.get(bot);
      if (!rules) { blocked.push(`${bot}: no group (falls back to *)`); continue; }
      if (!rules.some(([k, v]) => k === 'allow' && v === '/')) blocked.push(`${bot}: no "Allow: /"`);
      if (rules.some(([k, v]) => k === 'disallow' && (v === '/' || v === ''))) blocked.push(`${bot}: disallowed`);
    }
    expect(blocked).toEqual([]);
  });

  test('an editor can write the description of a page that has no text (pages have the Excerpt box)', async ({ request }) => {
    const out = await (await request.get('/?cw_test_geo=supports')).json();
    expect(out.page_excerpt).toBe(true);
  });

  test('meta descriptions: no two real pages share one, except the site tagline used when a page has no text', () => {
    const tagline = text(SITE.llms.match(/^> (.+)$/m)[1]);
    const by = new Map();
    for (const p of PAGES) {
      const d = text(LOADED.get(p.slug).$('meta[name="description"]').attr('content') || '');
      by.set(d, [...(by.get(d) || []), p.slug]);
    }
    const dup = [...by].filter(([d, slugs]) => slugs.length > 1 && d !== tagline).map(([d, slugs]) => `${slugs.join(', ')}: ${short(d, 50)}`);
    verdict('_site', 'shared-descriptions', dup);
  });
});
