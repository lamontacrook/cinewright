import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import zlib from 'node:zlib';
import { auditPages, setReal } from './audit-pages.mjs';

// Task 15: accessibility gate. axe (WCAG 2.0/2.1/2.2 A and AA plus best practice) on every audited page at two
// viewports, plus keyboard and structure checks. The real Cinewright content is loaded for this file only
// (tests/wp/fixtures.php, option cw_test_real); it is switched off again in afterAll.
//
// No rule is disabled and no element is excluded: third-party iframes are not loaded before a click, so there is
// nothing to exclude.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VIEWPORTS = [[360, 740], [1440, 900]];
const PAGES = auditPages();
// Pages that also get the menu-open and reduced-motion axe runs (the shell and every template family).
const EXTRA_RUNS = new Set(['index', 'workshop-full', 'contact-fixture', 'contact', 'calendar-fixture', 'search-results', '404', 'single-post', 'spain', 'what-is-a-cinewright-2']);

test.setTimeout(120_000);

test.beforeAll(async ({ request }) => {
  await setReal(request, true);
  await request.get('/?cw_test_contact=reset');
});
test.afterAll(async ({ request }) => {
  await request.get('/?cw_test_contact=reset');
  await setReal(request, false);
});

// External hosts (the captured images still point at cinewright.com) are never fetched: the audit is about our markup.
// The converted pages point at uploads that exist only in the live Media Library; WordPress answers them with its HTML
// 404 page, which the browser shows as a 20px broken-image icon. Those get a flat 800x450 slate PNG.
function solidPng(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(type, 4); data.copy(out, 8); out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length); return out; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [0x10, 0x18, 0x30]).flat())]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => row)))), chunk('IEND', Buffer.alloc(0))]);
}
const PNG = solidPng(800, 450);
test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  await context.route(/^http:\/\/127\.0\.0\.1:\d+\/wp-content\/uploads\//, async (route) => {
    try {
      const res = await route.fetch();
      if (/text\/html/.test(res.headers()['content-type'] || '')) return await route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
      return await route.fulfill({ response: res });
    } catch {
      // The test ended while an image was still loading.
    }
  });
});

const fmt = (violations) => violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n` + v.nodes.slice(0, 5).map((n) => `    ${n.target.join(' ')}  ${n.failureSummary?.split('\n').slice(0, 3).join(' | ')}`).join('\n')).join('\n');

async function axe(page, label) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.length, `${label}\n${fmt(results.violations)}`).toBe(0);
}

/** Scrolls to the bottom in steps so every reveal state is final, then waits for animations to settle. */
async function settle(page) {
  await page.evaluate(async () => {
    const step = Math.max(300, innerHeight - 100);
    for (let y = 0; y < document.documentElement.scrollHeight + step; y += step) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForFunction(() => !document.querySelector('.is-pending'), null, { timeout: 5000 });
  // Only the stat count-up (1.2s) needs a wait; anything else is final once nothing is pending.
  await page.waitForTimeout((await page.locator('.stat__n').count()) ? 1400 : 250);
}

const urlOf = async (p, request) => (p.resolve ? p.resolve(request) : p.url);

// ---------------------------------------------------------------------------------------------------------
// Per page: axe at both viewports (after scrolling to the bottom) and the structure checks.
// ---------------------------------------------------------------------------------------------------------
for (const p of PAGES) {
  for (const [w, h] of VIEWPORTS) {
    test(`${p.label} at ${w}x${h}: axe, structure, targets`, async ({ page, request }) => {
      await page.setViewportSize({ width: w, height: h });
      const url = await urlOf(p, request);
      await page.goto(url);
      await settle(page);
      await axe(page, `${p.label} ${url} ${w}px`);

      const found = await page.evaluate(() => {
        const out = {};
        out.h1 = document.querySelectorAll('h1').length;
        const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((el) => el.getClientRects().length).map((el) => Number(el.tagName[1]));
        out.skips = levels.filter((l, i) => (i === 0 ? l !== 1 : l > levels[i - 1] + 1));
        out.landmarks = { main: document.querySelectorAll('main').length, header: document.querySelectorAll('body > header').length, footer: document.querySelectorAll('body > footer').length };
        out.noAlt = [...document.querySelectorAll('img:not([alt])')].map((i) => i.getAttribute('src'));
        out.overflow = document.documentElement.scrollWidth > window.innerWidth;
        // Scrollable regions must be focusable and named.
        out.scrollers = [...document.querySelectorAll('body *')].filter((el) => {
          const cs = getComputedStyle(el);
          return /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
        }).filter((el) => !(el.getAttribute('tabindex') === '0' && el.getAttribute('role') === 'region' && (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'))))
          .map((el) => `${el.tagName}.${el.className}`);
        out.small = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary')]
          .filter((el) => el.getClientRects().length && !el.closest('.screen-reader-text, .hp') && !(el.matches('a') && el.closest('p, li, dd, td, blockquote, figcaption') && el.parentElement.textContent.trim() !== el.textContent.trim()))
          .map((el) => [el, el.getBoundingClientRect()])
          .map(([el, r]) => (el.matches('input[type=checkbox],input[type=radio]') && el.closest('label') ? [el, el.closest('label').getBoundingClientRect()] : [el, r]))
          .filter(([el, r]) => r.height < 44 || (r.width < 44 && !el.matches('a')))
          .map(([el, r]) => `${el.tagName} "${(el.textContent || el.name || '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
        return out;
      });
      expect(found.h1, 'one h1').toBe(1);
      expect(found.skips, 'heading levels: first is h1, none skipped').toEqual([]);
      expect(found.landmarks, 'one main, header, footer').toEqual({ main: 1, header: 1, footer: 1 });
      expect(found.noAlt, 'images with no alt attribute').toEqual([]);
      expect(found.overflow, 'no horizontal page scroll').toBe(false);
      expect(found.scrollers, 'scrollable regions need tabindex, role=region and a name').toEqual([]);
      expect(found.small, 'interactive targets under 44px').toEqual([]);
    });
  }
}

// ---------------------------------------------------------------------------------------------------------
// Keyboard: skip link, focus indicators, focus order. Checked on every page at desktop width.
// ---------------------------------------------------------------------------------------------------------
for (const p of PAGES) {
  test(`${p.label}: skip link first and working, every focusable shows a focus indicator`, async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(await urlOf(p, request));
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => ({ href: document.activeElement.getAttribute('href'), cls: document.activeElement.className }));
    expect(first.href, 'first Tab stop is the skip link').toBe('#main');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement.id), 'the skip link moves focus to main').toBe('main');

    // Focus every focusable element by script after a key press (so :focus-visible applies) and compare styles.
    const missing = await page.evaluate(() => {
      const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
      const snap = (el) => { const cs = getComputedStyle(el); return { o: cs.outlineStyle + cs.outlineWidth + cs.outlineColor, b: cs.boxShadow }; };
      const bad = [];
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (!el.getClientRects().length || el.closest('.hp') || getComputedStyle(el).visibility === 'hidden') continue;
        // A link inside a closed <details> is not focusable.
        const det = el.closest('details:not([open])');
        if (det && !el.matches('summary')) continue;
        el.blur();
        const before = snap(el);
        el.focus({ focusVisible: true });
        if (document.activeElement !== el) continue;
        const after = snap(el);
        const outline = !after.o.startsWith('none') && !/^none|^0px/.test(after.o) && after.o !== before.o;
        const shadow = after.b !== 'none' && after.b !== before.b;
        const ownOutline = !after.o.startsWith('none') && !after.o.includes('0px');
        // A card keeps the ring on its frame (a:focus-visible { outline: none } and :has()): look up a few levels.
        let ring = false;
        for (let n = el.parentElement, i = 0; n && i < 5 && !ring; n = n.parentElement, i++) {
          const cs = getComputedStyle(n);
          ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
        }
        if (!(outline || shadow || ownOutline || ring)) bad.push(`${el.tagName}${el.className ? '.' + String(el.className).split(' ')[0] : ''} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}"`);
      }
      return bad;
    });
    expect(missing, 'focusable elements with no visible outline or box-shadow on focus').toEqual([]);
  });
}

// ---------------------------------------------------------------------------------------------------------
// The mobile menu (a details element): reachable by Tab, opens, Escape closes it and returns focus to the toggle.
// ---------------------------------------------------------------------------------------------------------
test.describe('mobile menu keyboard', () => {
  test('Tab reaches the toggle; Enter opens; Escape closes and focuses the toggle', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    let reached = false;
    for (let i = 0; i < 6 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement.matches('summary.nav-menu__toggle'));
    }
    expect(reached, 'the menu toggle is within the first few Tab stops').toBe(true);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.querySelector('details.nav-menu').open)).toBe(true);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.closest('nav') !== null), 'focus moves into the menu').toBe(true);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.querySelector('details.nav-menu').open), 'Escape closes the menu').toBe(false);
    expect(await page.evaluate(() => document.activeElement.matches('summary.nav-menu__toggle')), 'focus returns to the toggle').toBe(true);
  });

  test('Escape with the menu closed does nothing', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.querySelector('details.nav-menu').open)).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------
// axe after the menu is open (phone) and with prefers-reduced-motion, on the shell and each template family.
// ---------------------------------------------------------------------------------------------------------
for (const p of PAGES.filter((x) => EXTRA_RUNS.has(x.slug))) {
  test(`${p.label}: axe with the mobile menu open at 360px`, async ({ page, request }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(await urlOf(p, request));
    await page.locator('summary.nav-menu__toggle').click();
    expect(await page.evaluate(() => document.querySelector('details.nav-menu').open)).toBe(true);
    await page.waitForTimeout(300);
    await axe(page, `${p.label} menu open`);
  });

  for (const [w, h] of VIEWPORTS) {
    test(`${p.label}: axe with prefers-reduced-motion at ${w}px`, async ({ page, request }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: w, height: h });
      await page.goto(await urlOf(p, request));
      await settle(page);
      await axe(page, `${p.label} reduced motion ${w}px`);
    });
  }
}
