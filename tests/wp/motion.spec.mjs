import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// Task 11: the one motion script (assets/js/motion.js). Nothing here may reach Vimeo or YouTube:
// every request to those hosts is aborted and recorded, and the iframe src is asserted instead.
const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SCRIPT = new URL('../../wp-theme/cinewright/assets/js/motion.js', import.meta.url);
const EXTERNAL = /^https?:\/\/([^/]*\.)?(vimeo\.com|vimeocdn\.com|youtube\.com|youtube-nocookie\.com|youtu\.be|ytimg\.com)\//;
const STATS = ['30+', '200+', '6']; // captured defaults, see inc/home.php
const VIMEO = 'a.vimeo-facade[data-vimeo]';
const YOUTUBE = 'a.video-facade[data-youtube]';

/** Blocks the external video hosts and returns the list of attempted URLs. */
async function blockVideoHosts(page) {
  const seen = [];
  await page.route(EXTERNAL, (route) => { seen.push(route.request().url()); return route.abort(); });
  page.on('request', (r) => { if (EXTERNAL.test(r.url()) && !seen.includes(r.url())) seen.push(r.url()); });
  return seen;
}
const inlineCss = async (request, p) => (await (await request.get(p)).text()).match(/<style id=["']cw-css["'][^>]*>([\s\S]*?)<\/style>/)?.[1] ?? '';

test.describe('motion script: file and loading', () => {
  test('motion.js is at most 3072 bytes, has no scroll listener, innerHTML or library', () => {
    const size = fs.statSync(SCRIPT).size;
    test.info().annotations.push({ type: 'bytes', description: String(size) });
    expect(size).toBeGreaterThan(200);
    expect(size).toBeLessThanOrEqual(3072);
    const src = fs.readFileSync(SCRIPT, 'utf8');
    expect(src).not.toMatch(/scroll/i);
    expect(src).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|jQuery|\$\(/);
  });

  for (const path of ['/', '/classic/', '/ws-full/', '/embeds/']) {
    test(`${path}: one deferred footer script, no jQuery, no inline handlers, no inline script that hides or marks anything`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const tags = [...html.matchAll(/<script\b[^>]*>/gi)].map((m) => m[0]);
      const external = tags.filter((t) => /\ssrc=/i.test(t));
      expect(external, tags.join('\n')).toHaveLength(1);
      expect(external[0]).toMatch(/assets\/js\/motion\.js\?ver=[\w.-]+/);
      expect(external[0]).toMatch(/\sdefer\b/);
      expect(html).not.toMatch(/jquery/i);
      // Footer placement: after the page content and before </body>.
      const at = html.indexOf('assets/js/motion.js');
      expect(at).toBeGreaterThan(html.indexOf('</main>'));
      expect(at).toBeLessThan(html.indexOf('</body>'));
      // Content is visible by default: no html.js class script is needed any more.
      expect(html).not.toMatch(/classList\.add\(["']js["']\)/);
      // No inline event handlers anywhere.
      expect(html).not.toMatch(/<[a-z][^>]*\son[a-z]+\s*=/i);
    });
  }

  test('the script is not printed in admin-less contexts that are not the front end (feed)', async ({ request }) => {
    const feed = await (await request.get('/?feed=rss2')).text();
    expect(feed).not.toContain('motion.js');
  });

  test('the pages run without console errors', async ({ page }) => {
    const paths = ['/', '/classic/', '/ws-full/', '/embeds/', '/contact/', '/cal-test/', '/tpl-post-a/', '/category/uncategorized/', '/?s=zebraquartz', '/no-such-page-here/'];
    for (const path of paths) {
      const errors = [];
      const onConsole = (m) => { if (m.type() === 'error') errors.push(m.text()); };
      page.on('console', onConsole);
      page.on('pageerror', (e) => errors.push(String(e)));
      await blockVideoHosts(page);
      await page.goto(path);
      await page.waitForLoadState('load');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      // The 404 page's own status is logged by the browser; nothing else may be.
      expect(errors.filter((e) => !(path.includes('no-such') && /status of 404/.test(e))), path).toEqual([]);
      page.removeAllListeners('console');
      page.removeAllListeners('pageerror');
    }
  });
});

test.describe('motion script: reveal', () => {
  test('the hero, the page head and the largest elements carry no data-reveal', async ({ request }) => {
    const home = await (await request.get('/')).text();
    const hero = home.match(/<section[^>]*data-section="hero"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(hero.length).toBeGreaterThan(100);
    expect(hero).not.toContain('data-reveal');
    const ws = await (await request.get('/ws-full/')).text();
    const head = ws.match(/<section[^>]*data-section="page-head"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(head.length).toBeGreaterThan(100);
    expect(head).not.toContain('data-reveal');
  });

  for (const path of ['/', '/ws-full/']) {
    test(`${path}: off-screen [data-reveal] get is-pending, then is-visible once scrolled into view; in-view ones are never touched`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(path);
      await page.waitForLoadState('load');
      const total = await page.locator('[data-reveal]').count();
      expect(total, 'data-reveal elements on ' + path).toBeGreaterThan(0);
      await page.waitForTimeout(250);
      const kinds = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].map((e, i) => {
        const r = e.getBoundingClientRect();
        return { i, below: r.top > innerHeight + 50, inView: r.bottom > 0 && r.top < innerHeight - 20 };
      }));
      const below = kinds.filter((k) => k.below).map((k) => k.i);
      expect(below.length, 'some content starts below the fold').toBeGreaterThan(0);
      for (const k of kinds.filter((k) => k.inView)) {
        const el = page.locator('[data-reveal]').nth(k.i);
        expect(await el.evaluate((e) => e.className)).not.toMatch(/is-pending|is-visible/);
        expect(Number(await el.evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
      }
      const last = page.locator('[data-reveal]').nth(below[below.length - 1]);
      await expect(last).toHaveClass(/is-pending/);
      expect(Number(await last.evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.05);
      await last.scrollIntoViewIfNeeded();
      await expect(last).toHaveClass(/is-visible/);
      await expect(last).not.toHaveClass(/is-pending/);
      await expect.poll(async () => Number(await last.evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
    });
  }

  test('nothing in view at load is ever below opacity 1: sampled from the first animation frames', async ({ page }) => {
    await page.addInitScript(() => {
      window.__min = 1; window.__n = 0;
      const tick = () => {
        const h = innerHeight;
        for (const e of document.querySelectorAll('[data-reveal]')) {
          const r = e.getBoundingClientRect();
          if (r.bottom > 0 && r.top < h - 20) window.__min = Math.min(window.__min, Number(getComputedStyle(e).opacity));
        }
        if (++window.__n < 90) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__n)).toBeGreaterThan(20);
    expect(await page.evaluate(() => window.__min)).toBe(1);
  });

  test('motion.js blocked (JavaScript on): every [data-reveal] is at opacity 1 at first paint and after 1s', async ({ page }) => {
    await page.route('**/motion.js*', (route) => route.abort());
    await page.addInitScript(() => {
      window.__min = 1;
      const tick = () => {
        for (const e of document.querySelectorAll('[data-reveal]')) window.__min = Math.min(window.__min, Number(getComputedStyle(e).opacity));
        if (performance.now() < 1200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const ops = () => page.locator('[data-reveal]').evaluateAll((els) => els.map((e) => [getComputedStyle(e).opacity, getComputedStyle(e).transform]));
    let now = await ops();
    expect(now.length).toBeGreaterThan(0);
    for (const [o, t] of now) { expect(o).toBe('1'); expect(t).toBe('none'); }
    await page.waitForTimeout(1000);
    now = await ops();
    for (const [o, t] of now) { expect(o).toBe('1'); expect(t).toBe('none'); }
    expect(await page.evaluate(() => window.__min)).toBe(1);
    expect(await page.locator('.is-pending, .is-visible').count()).toBe(0);
  });

  test('without IntersectionObserver everything is visible and nothing logs an error', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => { window.IntersectionObserver = undefined; });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(300);
    expect(await page.locator('.is-pending, .is-visible').count()).toBe(0);
    const ops = await page.locator('[data-reveal]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(ops.length).toBeGreaterThan(0);
    expect(new Set(ops)).toEqual(new Set(['1']));
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    expect(errors).toEqual([]);
  });

  test('print: pending elements are shown', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(await page.locator('.is-pending').count(), 'some elements are pending on screen').toBeGreaterThan(0);
    await page.emulateMedia({ media: 'print' });
    const ops = await page.locator('[data-reveal]').evaluateAll((els) => els.map((e) => [getComputedStyle(e).opacity, getComputedStyle(e).transform]));
    for (const [o, t] of ops) { expect(o).toBe('1'); expect(t).toBe('none'); }
  });

  test('reveal rules only exist for .is-pending and .is-visible, inside prefers-reduced-motion: no-preference (plus the print override)', async ({ request }) => {
    for (const path of ['/', '/ws-full/']) {
      let css = await inlineCss(request, path);
      expect(css).toContain('is-pending');
      expect(css).not.toContain('data-reveal');
      expect(css).not.toMatch(/\.js\b[^{]*\{/);
      expect(css).not.toContain('cw-show');
      // Remove every no-preference block (balanced braces); nothing about reveals may remain outside, except print.
      const strip = (re) => {
        let m;
        while ((m = re.exec(css))) {
          let depth = 1, i = re.lastIndex;
          while (depth && i < css.length) { depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0; i++; }
          css = css.slice(0, m.index) + css.slice(i);
          re.lastIndex = m.index;
        }
      };
      strip(/@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)\s*\{/g);
      strip(/@media\s+print\s*\{/g);
      expect(css, path).not.toMatch(/is-pending|is-visible/);
    }
  });

  test('reduced motion: nothing is marked, everything visible at once, stats show captured values', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: ORIGIN, viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(250);
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(0);
    expect(await page.locator('.is-visible, .is-pending').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.className)).toBe('');
    const ops = await page.locator('[data-reveal]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(new Set(ops)).toEqual(new Set(['1']));
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    await page.locator('.stats').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    expect(await page.locator('.stat__n *').count()).toBe(0);
    expect(await page.locator('.is-visible, .is-pending').count()).toBe(0);
    await ctx.close();
  });

  test('reduced motion: the video facade still swaps to an iframe', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: ORIGIN });
    const page = await ctx.newPage();
    const seen = await blockVideoHosts(page);
    await page.goto('/embeds/');
    await page.locator(VIMEO).first().click();
    await expect(page.locator('iframe')).toHaveAttribute('src', 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1');
    expect(seen.every((u) => u.startsWith('https://player.vimeo.com/'))).toBe(true);
    await ctx.close();
  });

  test('JavaScript off: stats show the captured values, all [data-reveal] content is visible', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: ORIGIN, viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    for (const path of ['/', '/ws-full/']) {
      await page.goto(path);
      const els = await page.locator('[data-reveal]').evaluateAll((list) => list.map((e) => [getComputedStyle(e).opacity, getComputedStyle(e).visibility, getComputedStyle(e).transform]));
      expect(els.length).toBeGreaterThan(0);
      for (const [o, v, t] of els) { expect(o).toBe('1'); expect(v).toBe('visible'); expect(t).toBe('none'); }
    }
    await page.goto('/');
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    // The facade is an ordinary link to the video page.
    await page.goto('/embeds/');
    expect(await page.locator(VIMEO).first().getAttribute('href')).toBe('https://vimeo.com/76979871');
    expect(await page.locator('iframe').count()).toBe(0);
    await ctx.close();
  });
});

test.describe('motion script: stats count-up', () => {
  test('counts up from 0 to the captured values within about 1.2s; the real text stays in the DOM; screen readers get the final value once', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.evaluate(() => {
      window.__samples = [];
      const nodes = [...document.querySelectorAll('.stat__n')];
      const t0 = performance.now();
      const tick = () => {
        window.__samples.push(nodes.map((n) => {
          const vis = n.querySelector('[aria-hidden="true"]');
          const sr = [...n.childNodes].filter((c) => c !== vis).map((c) => c.textContent).join('');
          return { t: Math.round(performance.now() - t0), vis: vis ? vis.textContent : null, sr, text: n.textContent };
        }));
        if (performance.now() - t0 < 6000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.locator('.stats').scrollIntoViewIfNeeded();
    await page.locator('.stats').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    // Done when frames with numbers were seen and the helper spans are gone again.
    await expect.poll(() => page.evaluate(() => window.__samples.some((s) => s.every((c) => c.vis)) && !document.querySelector('.stat__n *')), { timeout: 5000 }).toBe(true);
    await page.waitForTimeout(100);
    const samples = await page.evaluate(() => window.__samples);
    const animated = samples.filter((s) => s.every((c) => c.vis)); // frames where every counter shows a number
    expect(animated.length, 'count-up produced frames').toBeGreaterThan(5);
    for (const [i, final] of STATS.entries()) {
      const col = animated.map((s) => s[i]);
      // Starts below the final number, ends on it; the number never decreases.
      const nums = col.map((c) => parseInt(c.vis.replace(/\D/g, ''), 10));
      expect(nums[0], `stat ${i} starts low`).toBeLessThan(parseInt(final, 10));
      for (let k = 1; k < nums.length; k++) expect(nums[k]).toBeGreaterThanOrEqual(nums[k - 1]);
      // Formatting is preserved: the suffix is there on every frame.
      const suffix = final.replace(/[\d,]/g, '');
      for (const c of col) expect(c.vis.endsWith(suffix), c.vis).toBe(true);
      // The real value is always readable once: in the non-hidden text.
      for (const c of col) expect(c.sr).toBe(final);
    }
    const span = animated[animated.length - 1][0].t - animated[0][0].t;
    expect(span, 'animation length in ms').toBeLessThan(1700);
    expect(await page.locator('.stat__n *').count(), 'helper spans removed after the animation').toBe(0);
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
  });

  test('layout does not shift while the stats count up (layout instability stays 0)', async ({ page }) => {
    await page.addInitScript(() => {
      window.__cls = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls.push({ t: e.startTime, v: e.value, nodes: (e.sources || []).map((s) => s.node && (s.node.className || s.node.nodeName)) });
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(500);
    const mark = await page.evaluate(() => performance.now());
    await page.locator('.stats').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(2500); // the count-up takes 1.2s
    expect(await page.locator('.stat__n *').count(), 'count-up finished').toBe(0);
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    // Only shifts from the scroll to the stats onwards (page-load shifts belong to other tasks).
    const cls = await page.evaluate((m) => window.__cls.filter((c) => c.t >= m), mark);
    const stats = cls.filter((c) => c.nodes.some((n) => /stat/.test(String(n))));
    expect(stats, JSON.stringify(cls)).toEqual([]);
    expect(cls.reduce((a, c) => a + c.v, 0), JSON.stringify(cls)).toBe(0);
  });

  test('decimal and dotted values are not animated; whole numbers still are', async ({ page }) => {
    await page.route(/\/$/, async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      let body = await res.text();
      body = body.replace('<span class="stat__n">30+</span>', '<span class="stat__n">1.5k</span>').replace('<span class="stat__n">200+</span>', '<span class="stat__n">1.200</span>');
      await route.fulfill({ response: res, body });
    });
    await page.goto('/');
    await page.waitForLoadState('load');
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(['1.5k', '1.200', '6']);
    await page.evaluate(() => {
      window.__muts = [0, 0, 0];
      document.querySelectorAll('.stat__n').forEach((n, i) => new MutationObserver((l) => { window.__muts[i] += l.length; }).observe(n, { childList: true, subtree: true, characterData: true }));
    });
    await page.locator('.stats').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(2200);
    const muts = await page.evaluate(() => window.__muts);
    expect(muts[0], 'decimal').toBe(0);
    expect(muts[1], 'dotted thousands').toBe(0);
    expect(muts[2], 'whole number animates').toBeGreaterThan(0);
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(['1.5k', '1.200', '6']);
  });

  test('a page without stats or facades runs the script without errors', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/classic/');
    await page.waitForTimeout(300);
    expect(await page.locator('.stat__n, [data-vimeo], [data-youtube]').count()).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('motion script: video facade', () => {
  test('before any click there is no request to Vimeo or YouTube and no iframe', async ({ page }) => {
    const seen = await blockVideoHosts(page);
    for (const path of ['/', '/embeds/']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      expect(await page.locator('iframe').count(), path).toBe(0);
    }
    expect(seen).toEqual([]);
  });

  test('clicking a Vimeo facade swaps it for an iframe in the same box and moves focus there', async ({ page }) => {
    const seen = await blockVideoHosts(page);
    await page.goto('/embeds/');
    const facade = page.locator(VIMEO).first();
    const name = (await facade.innerText()).trim() || (await facade.textContent()).trim();
    const box = await facade.boundingBox();
    const parent = await facade.evaluateHandle((a) => a.parentElement);
    await facade.click();
    const frame = page.locator('iframe');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('src', 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1');
    await expect(frame).toHaveAttribute('title', name || 'Watch the video');
    expect((await frame.getAttribute('title')).length).toBeGreaterThan(0);
    await expect(frame).toHaveAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    expect(await frame.evaluate((f) => f.hasAttribute('allowfullscreen'))).toBe(true);
    expect(await frame.evaluate((f) => f.hasAttribute('loading'))).toBe(false);
    await expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(await frame.evaluate((f) => f.hasAttribute('style'))).toBe(false);
    expect(await frame.evaluate((f) => getComputedStyle(f).borderTopWidth)).toBe('0px');
    expect(await page.locator(`a[data-vimeo="76979871"]`).count()).toBe(0);
    expect(await parent.evaluate((p) => p.querySelectorAll('iframe').length)).toBe(1);
    expect(await page.evaluate(() => document.activeElement && document.activeElement.tagName)).toBe('IFRAME');
    const after = await frame.boundingBox();
    expect(Math.abs(after.width - box.width)).toBeLessThan(2);
    expect(Math.abs(after.height - box.height)).toBeLessThan(2);
    expect(Math.abs(after.width / after.height - 16 / 9)).toBeLessThan(0.03);
    expect(seen.every((u) => u.startsWith('https://player.vimeo.com/'))).toBe(true);
    expect(seen.length).toBeGreaterThan(0);
    // The other (YouTube) facade on the page is untouched.
    expect(await page.locator(YOUTUBE).count()).toBe(1);
  });

  test('clicking a YouTube facade uses the no-cookie host', async ({ page }) => {
    const seen = await blockVideoHosts(page);
    await page.goto('/embeds/');
    await page.locator(YOUTUBE).first().click();
    const frame = page.locator('iframe');
    await expect(frame).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1');
    await expect(frame).toHaveAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    expect((await frame.getAttribute('title')).length).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe('IFRAME');
    expect(seen.every((u) => u.startsWith('https://www.youtube-nocookie.com/'))).toBe(true);
  });

  test('keyboard: Enter and Space on a focused facade swap it and move focus into the iframe', async ({ page }) => {
    await blockVideoHosts(page);
    await page.goto('/embeds/');
    await page.locator(VIMEO).first().focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('iframe')).toHaveCount(1);
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe('IFRAME');
    await page.locator(YOUTUBE).first().focus();
    await page.keyboard.press('Space');
    await expect(page.locator('iframe')).toHaveCount(2);
    expect(await page.evaluate(() => document.activeElement.getAttribute('src'))).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(0);
  });

  test('modified clicks keep the link behaviour: nothing is swapped, the default is not prevented', async ({ page }) => {
    await blockVideoHosts(page);
    await page.goto('/embeds/');
    const results = await page.evaluate(() => {
      const out = [];
      window.addEventListener('click', (e) => { out.push(e.defaultPrevented); e.preventDefault(); });
      const a = document.querySelector('a[data-vimeo]');
      for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
        a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
      }
      return { out, iframes: document.querySelectorAll('iframe').length, link: !!document.querySelector('a[data-vimeo]') };
    });
    expect(results.out).toEqual([false, false, false, false, false]);
    expect(results.iframes).toBe(0);
    expect(results.link).toBe(true);
  });

  test('an id that is not valid is never put in an iframe: the link keeps working', async ({ page }) => {
    const seen = await blockVideoHosts(page);
    await page.goto('/embeds/');
    const out = await page.evaluate(() => {
      const res = [];
      window.addEventListener('click', (e) => { res.push(e.defaultPrevented); e.preventDefault(); });
      const v = document.querySelector('a[data-vimeo]');
      const y = document.querySelector('a[data-youtube]');
      for (const [el, attr, bad] of [[v, 'data-vimeo', '76979871/../x'], [v, 'data-vimeo', '12abc'], [v, 'data-vimeo', ''], [y, 'data-youtube', 'short'], [y, 'data-youtube', 'dQw4w9WgXc"onload="1'], [y, 'data-youtube', 'dQw4w9WgXcQQ']]) {
        el.setAttribute(attr, bad);
        el.click();
      }
      return { res, iframes: document.querySelectorAll('iframe').length };
    });
    expect(out.res).toEqual([false, false, false, false, false, false]);
    expect(out.iframes).toBe(0);
    expect(seen).toEqual([]);
  });

  test('a facade on the front page (testimonial video) works too', async ({ page }) => {
    const seen = await blockVideoHosts(page);
    await page.goto('/');
    const n = await page.locator(VIMEO).count();
    expect(n).toBeGreaterThan(0);
    const id = await page.locator(VIMEO).first().getAttribute('data-vimeo');
    await page.locator(VIMEO).first().scrollIntoViewIfNeeded();
    await page.locator(VIMEO).first().click();
    await expect(page.locator('iframe')).toHaveAttribute('src', `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`);
    expect(seen.length).toBeGreaterThan(0);
  });
});

test.describe('motion script: CSS budget', () => {
  for (const [path, was] of [['/', 22843], ['/ws-full/', 21620]]) {
    test(`inline CSS on ${path} stays within 24,576 bytes`, async ({ request }) => {
      const css = await inlineCss(request, path);
      const bytes = Buffer.byteLength(css);
      test.info().annotations.push({ type: 'css-bytes', description: `${path} ${bytes} (was about ${was})` });
      console.log(`css-bytes ${path} ${bytes}`);
      expect(bytes).toBeLessThanOrEqual(24576);
    });
  }
});
