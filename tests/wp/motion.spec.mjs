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
    test(`${path}: one deferred footer script, no jQuery, no inline handlers, html.js set before the CSS`, async ({ request }) => {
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
      // The one inline script runs before the inline CSS, so nothing flashes.
      const inline = html.indexOf('classList.add("js")') > -1 ? html.indexOf('classList.add("js")') : html.indexOf("classList.add('js')");
      expect(inline).toBeGreaterThan(-1);
      expect(inline).toBeLessThan(html.indexOf('id="cw-css"'));
      expect(html.slice(0, html.indexOf('</head>'))).toContain('classList.add');
      // No inline event handlers anywhere.
      expect(html).not.toMatch(/<[a-z][^>]*\son[a-z]+\s*=/i);
    });
  }

  test('the script is not printed in admin-less contexts that are not the front end (feed)', async ({ request }) => {
    const feed = await (await request.get('/?feed=rss2')).text();
    expect(feed).not.toContain('motion.js');
  });

  test('html gets the js class and the page runs without console errors', async ({ page }) => {
    for (const path of ['/', '/classic/', '/ws-full/', '/embeds/', '/no-such-page-here/']) {
      const errors = [];
      const onConsole = (m) => { if (m.type() === 'error') errors.push(m.text()); };
      page.on('console', onConsole);
      page.on('pageerror', (e) => errors.push(String(e)));
      await blockVideoHosts(page);
      await page.goto(path);
      await page.waitForLoadState('load');
      await expect(page.locator('html.js')).toHaveCount(1);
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
    test(`${path}: below-the-fold [data-reveal] stay hidden until scrolled into view, then gain is-visible`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(path);
      await page.waitForLoadState('load');
      const total = await page.locator('[data-reveal]').count();
      expect(total, 'data-reveal elements on ' + path).toBeGreaterThan(0);
      // Let the first observer batch run: elements in view are visible at once.
      await page.waitForTimeout(250);
      const below = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')]
        .map((e, i) => [i, e.getBoundingClientRect().top > innerHeight + 50]).filter((x) => x[1]).map((x) => x[0]));
      const inView = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')]
        .map((e, i) => [i, e.getBoundingClientRect().bottom > 0 && e.getBoundingClientRect().top < innerHeight - 20]).filter((x) => x[1]).map((x) => x[0]));
      expect(below.length, 'some content starts below the fold').toBeGreaterThan(0);
      for (const i of inView) {
        const el = page.locator('[data-reveal]').nth(i);
        await expect(el).toHaveClass(/is-visible/);
        expect(Number(await el.evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.99);
      }
      const last = page.locator('[data-reveal]').nth(below[below.length - 1]);
      await expect(last).not.toHaveClass(/is-visible/);
      expect(Number(await last.evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.05);
      await last.scrollIntoViewIfNeeded();
      await expect(last).toHaveClass(/is-visible/);
      await expect.poll(async () => Number(await last.evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.99);
    });
  }

  test('reveal rules only exist under html.js and prefers-reduced-motion: no-preference', async ({ request }) => {
    for (const path of ['/', '/ws-full/']) {
      let css = await inlineCss(request, path);
      expect(css).toContain('data-reveal');
      // Strip every no-preference block (balanced braces); nothing about reveals may remain outside.
      const key = /@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)\s*\{/g;
      let m;
      while ((m = key.exec(css))) {
        let depth = 1, i = key.lastIndex;
        while (depth && i < css.length) { depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0; i++; }
        const block = css.slice(m.index, i);
        if (block.includes('data-reveal')) {
          for (const sel of block.match(/[^{}]*\[data-reveal\][^{]*\{/g) ?? []) expect(sel, sel).toMatch(/\.js\b/);
        }
        css = css.slice(0, m.index) + css.slice(i);
        key.lastIndex = m.index;
      }
      expect(css, path).not.toContain('data-reveal');
    }
  });

  test('reduced motion: no classes added, everything visible at once, stats show captured values', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: ORIGIN, viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForLoadState('load');
    await page.waitForTimeout(250);
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(0);
    expect(await page.locator('.is-visible').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.className.split(/\s+/).filter(Boolean))).toEqual(['js']);
    const ops = await page.locator('[data-reveal]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(new Set(ops)).toEqual(new Set(['1']));
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    await page.locator('.stats').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await page.locator('.stat__n').allInnerTexts()).toEqual(STATS);
    expect(await page.locator('.stat__n *').count()).toBe(0);
    expect(await page.locator('.is-visible').count()).toBe(0);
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

  test('JavaScript off: stats show the captured values, all [data-reveal] content is visible, no js class', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: ORIGIN, viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    for (const path of ['/', '/ws-full/']) {
      await page.goto(path);
      expect(await page.locator('html.js').count()).toBe(0);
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
