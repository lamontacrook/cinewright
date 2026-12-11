import { test, expect } from '@playwright/test';

const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const noNotices = (html, label) => { for (const w of NOTICE_WORDS) expect(textOf(html), label).not.toContain(w); };
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const inlineCss = (html) => [...html.matchAll(/<style[^>]*id="cw-css"[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');

test.describe('workshop page: order, headings, regions', () => {
  test('main order is h1, summary, facts, then block content; the head is a media head', async ({ page, request }) => {
    noNotices(await (await request.get('/ws-full/')).text(), 'ws-full');
    await page.goto('/ws-full/');
    expect(await page.locator('h1').count()).toBe(1);
    const order = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      const h1 = q('main h1'); const sum = q('main p.summary'); const facts = q('main dl.facts'); const body = q('main .entry-content');
      return { h1sum: after(h1, sum), sumfacts: after(sum, facts), factsbody: after(facts, body), sections: [...document.querySelectorAll('main > section')].map((s) => s.dataset.section), first: body.firstElementChild.tagName };
    });
    expect(order).toMatchObject({ h1sum: true, sumfacts: true, factsbody: true, first: 'P' });
    expect(order.sections).toEqual(['page-head', 'body', 'closing-cta']);
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--media/);
    expect(await page.locator('p.summary').innerText()).toBe('Full summary sentence.');
    expect(await page.locator('p.summary').count()).toBe(1);
    expect(await page.locator('section[data-section="body"] > .wrap > div.entry-content').count()).toBe(1);
    expect(await page.locator('p.label-past').count()).toBe(0);
  });

  test('headings never skip a level', async ({ page }) => {
    for (const url of ['/ws-full/', '/ws-past-full/', '/ws-undated/']) {
      await page.goto(url);
      const levels = await page.locator('main :is(h1,h2,h3,h4,h5,h6)').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
      expect(levels[0], url).toBe(1);
      levels.forEach((l, i) => { if (i) expect(l, `${url} ${levels}`).toBeLessThanOrEqual(levels[i - 1] + 1); });
    }
  });

  test('an empty workshop has no summary element and no substitute; facts are placeholders', async ({ page, request }) => {
    const html = await (await request.get('/ws-undated/')).text();
    noNotices(html, 'ws-undated');
    await page.goto('/ws-undated/');
    expect(await page.locator('.summary').count()).toBe(0);
    expect(await page.locator('main dl.facts [data-placeholder="true"]').count()).toBe(4);
    expect(await page.locator('.label-past').count()).toBe(0);
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--type/);
    const order = await page.evaluate(() => {
      const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return after(document.querySelector('main h1'), document.querySelector('main dl.facts')) && after(document.querySelector('main dl.facts'), document.querySelector('main .entry-content'));
    });
    expect(order).toBe(true);
  });

  test('a live workshop has the primary call to action; a past one has the calendar link and Contact', async ({ page }) => {
    await page.goto('/ws-early/');
    expect(await page.locator('section[data-section="closing-cta"] .cw-cta__primary').count()).toBe(1);
    expect(await page.locator('.label-past').count()).toBe(0);
    for (const url of ['/ws-past-full/', '/ws-past/', '/ws-expired/']) {
      await page.goto(url);
      const label = page.locator('section.page-head p.label-past');
      expect(await label.count(), url).toBe(1);
      expect(await label.innerText()).toBe('Past workshop');
      await expect(label, url).toBeVisible();
      const next = await page.evaluate(() => document.querySelector('main h1').nextElementSibling.className);
      expect(next, url).toBe('label-past');
      const closing = page.locator('section[data-section="closing-cta"]');
      expect(await closing.locator('.cw-cta__primary, .cw-cta__secondary').count(), url).toBe(0);
      expect(await closing.locator('a.btn[href="/calendar/"]').innerText(), url).toBe('See the calendar');
      expect(await closing.locator('a.text-link[href$="/contact/"]').innerText(), url).toBe('Contact');
      expect(await page.locator('main').innerText(), url).not.toMatch(/text me/i);
    }
  });
});

test.describe('password-protected workshops', () => {
  for (const slug of ['ws-protected', 'ws-protected-full']) {
    test(`${slug}: title and password form only`, async ({ page, request }) => {
      const html = await (await request.get(`/${slug}/`)).text();
      noNotices(html, slug);
      for (const leak of ['Protected summary.', 'Locked summary.', 'Test place P', 'Test place R', '1111', '2222', 'Locked body text.', 'Past workshop', 'See the calendar', 'cw-test-hero', 'og:image', 'as="image"', 'class="page-head__media"', 'wp-image-']) {
        expect(html, leak).not.toContain(leak);
      }
      await page.goto(`/${slug}/`);
      expect(await page.locator('h1').count()).toBe(1);
      expect(await page.locator('form.post-password-form').count()).toBe(1);
      expect(await page.locator('main .summary, main dl.facts, main .label-past, main .page-head__media, main img').count()).toBe(0);
      await expect(page.locator('section.page-head')).toHaveClass(/page-head--type/);
      const closing = page.locator('section[data-section="closing-cta"]');
      expect(await closing.locator('a.btn[href="/calendar/"]').count()).toBe(0);
    });
  }
});

test.describe('images', () => {
  test('the featured image is the only priority image; content images are lazy with width and height', async ({ page }) => {
    await page.goto('/ws-full/');
    const imgs = await page.locator('main img').evaluateAll((els) => els.map((e) => ({ inHead: !!e.closest('.page-head'), loading: e.getAttribute('loading'), fp: e.getAttribute('fetchpriority'), w: e.getAttribute('width'), h: e.getAttribute('height') })));
    expect(imgs.length).toBeGreaterThanOrEqual(4);
    const head = imgs.filter((i) => i.inHead);
    expect(head).toHaveLength(1);
    expect(head[0]).toMatchObject({ loading: 'eager', fp: 'high' });
    for (const i of imgs.filter((x) => !x.inHead)) {
      expect(i.loading).toBe('lazy');
      expect(i.fp).toBeNull();
      expect(Number(i.w)).toBeGreaterThan(0);
      expect(Number(i.h)).toBeGreaterThan(0);
    }
  });
});

test.describe('videos in content are never iframes', () => {
  for (const slug of ['ws-full', 'embeds']) {
    test(`${slug}: no iframe, no third-party request, plain links, no server fetch`, async ({ page, request }) => {
      await request.get('/', { params: { cw_test_http: 'reset' } });
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await page.goto(`/${slug}/`, { waitUntil: 'networkidle' });
      expect(await page.locator('iframe').count()).toBe(0);
      for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(ORIGIN);
      expect(await page.locator('main a[href="https://vimeo.com/76979871"]').count()).toBeGreaterThan(0);
      expect(await page.locator('main a[href*="youtu"]').count()).toBeGreaterThan(0);
      const log = await (await request.get('/', { params: { cw_test_http: 'get' } })).json();
      expect(log).toEqual([]);
      noNotices(await (await request.get(`/${slug}/`)).text(), slug);
      expect(await (await request.get('/', { params: { cw_test_http: 'get' } })).json()).toEqual([]);
    });
  }

  test('an embed block gives one facade and no nested figure', async ({ page }) => {
    await page.goto('/ws-full/');
    const fig = page.locator('figure.wp-block-embed');
    expect(await fig.count()).toBe(1);
    expect(await fig.locator('figure').count()).toBe(0);
    expect(await fig.locator('a.vimeo-facade[data-vimeo="76979871"]').count()).toBe(1);
    const sizes = await page.evaluate(() => {
      const w = document.querySelector('.wp-block-embed__wrapper'); const a = w.querySelector('a');
      return [w.getBoundingClientRect().height, a.getBoundingClientRect().height];
    });
    expect(sizes[0]).toBeLessThanOrEqual(sizes[1] + 2);
  });

  test('wp_oembed_get makes no remote request for a video URL and returns a link', async ({ request }) => {
    await request.get('/', { params: { cw_test_http: 'reset' } });
    for (const u of ['https://vimeo.com/76979871', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ']) {
      const html = await (await request.get('/', { params: { cw_test_oembed: u } })).text();
      expect(html, u).not.toContain('<iframe');
      expect(html, u).toContain(`href="${u}"`);
    }
    expect(await (await request.get('/', { params: { cw_test_http: 'get' } })).json()).toEqual([]);
  });
});

test.describe('at 360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });
  for (const slug of ['ws-full', 'ws-past-full', 'ws-long', 'ws-long-unbroken', 'ws-undated', 'ws-protected-full']) {
    test(`no horizontal scroll and 44px targets: ${slug}`, async ({ page }) => {
      await page.goto(`/${slug}/`);
      await page.evaluate(() => document.querySelectorAll('.entry-content details').forEach((d) => { d.open = true; }));
      expect(await noOverflow(page)).toBe(true);
      const small = await page.evaluate(() => [...document.querySelectorAll('main :is(a, button, summary, input[type="submit"])')]
        .filter((el) => el.getClientRects().length)
        .map((el) => [el, el.getBoundingClientRect()])
        .filter(([, r]) => r.height < 44)
        .map(([el, r]) => `${el.tagName} "${el.textContent.trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`));
      expect(small).toEqual([]);
      const wide = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.tagName + '.' + e.className));
      expect(wide).toEqual([]);
    });
  }
  test('a 90-character title is fully visible: no clipped box, text inside the viewport', async ({ page }) => {
    for (const slug of ['ws-long', 'ws-long-unbroken']) {
      await page.goto(`/${slug}/`);
      const fit = await page.evaluate(() => {
        const h1 = document.querySelector('h1');
        const range = document.createRange();
        range.selectNodeContents(h1);
        const rects = [...range.getClientRects()];
        return { len: h1.textContent.trim().length, scroll: h1.scrollWidth - h1.clientWidth, left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), w: window.innerWidth, lines: rects.length };
      });
      expect(fit.len, slug).toBeGreaterThanOrEqual(90);
      expect(fit.scroll, slug).toBeLessThanOrEqual(0);
      expect(fit.left, slug).toBeGreaterThanOrEqual(0);
      expect(fit.right, slug).toBeLessThanOrEqual(fit.w);
      expect(fit.lines, slug).toBeGreaterThan(1);
    }
  });
});

test.describe('assets', () => {
  test('inlined CSS on a full workshop page fits the 24 KB budget; no external stylesheet', async ({ request }) => {
    const html = await (await request.get('/ws-full/')).text();
    const css = inlineCss(html);
    expect(css.length).toBeGreaterThan(5000);
    expect(css.length).toBeLessThanOrEqual(24576);
    expect(css).toContain('.region-card');
    expect(css).toContain('.video-facade');
    expect(html).not.toMatch(/<link[^>]+rel=["']stylesheet["']/i);
  });

  test('a normal page with a bare video URL also gets a link, not an iframe', async ({ request }) => {
    const html = await (await request.get('/embeds/')).text();
    expect(html).not.toContain('<iframe');
    expect(html).toContain('href="https://vimeo.com/76979871"');
    expect(html).toContain('href="https://youtu.be/dQw4w9WgXcQ"');
    expect(inlineCss(html)).toContain('.video-facade');
  });
});

const fetchJson = async (request, params) => (await request.get('/', { params })).json();

test.describe('no third-party embeds on the front end', () => {
  test('other providers and odd video URL shapes become plain links; nothing is requested', async ({ page, request }) => {
    await request.get('/', { params: { cw_test_http: 'reset' } });
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/embeds-other/', { waitUntil: 'networkidle' });
    expect(await page.locator('iframe, script[src]:not(#cw-motion-js), blockquote').count()).toBe(0);
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(ORIGIN);
    for (const href of ['https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'https://vimeo.com/showcase/1234567', 'https://www.youtube.com/playlist?list=PLabcdefghijk']) {
      expect(await page.locator(`main a[href="${href}"]`).count(), href).toBeGreaterThan(0);
    }
    expect(await fetchJson(request, { cw_test_http: 'get' })).toEqual([]);
    noNotices(await (await request.get('/embeds-other/')).text(), 'embeds-other');
  });

  test('a cached iframe in post meta is replaced', async ({ page, request }) => {
    const rows = await fetchJson(request, { cw_test_cached: '1' });
    expect(rows.some((r) => r.includes('<iframe')), 'the cache holds an iframe').toBe(true);
    await request.get('/', { params: { cw_test_http: 'reset' } });
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/embeds-cached/', { waitUntil: 'networkidle' });
    expect(await page.locator('iframe').count()).toBe(0);
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(ORIGIN);
    expect(await page.locator('main a.vimeo-facade[href="https://vimeo.com/76979871"]').count()).toBe(1);
    expect(await fetchJson(request, { cw_test_http: 'get' })).toEqual([]);
  });

  test('pasted iframes and external scripts become links; same-origin iframes stay', async ({ page, request }) => {
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/embeds-pasted/', { waitUntil: 'networkidle' });
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(ORIGIN);
    const o = await page.evaluate(() => ({
      iframes: [...document.querySelectorAll('iframe')].map((i) => i.getAttribute('src')),
      scripts: [...document.querySelectorAll('script[src]')].map((s) => s.src),
      links: [...document.querySelectorAll('.entry-content a')].map((a) => [a.getAttribute('href'), a.textContent.trim()]),
    }));
    expect(o.iframes).toEqual(['/block-page/']);
    expect(o.scripts.filter((s) => !s.startsWith(ORIGIN))).toEqual([]);
    expect(o.links).toEqual(expect.arrayContaining([['https://www.google.com/maps/embed?pb=!1m18', 'www.google.com'], ['https://widgets.example.com/widget.js', 'widgets.example.com']]));
    expect(await page.locator('.entry-content a.vimeo-facade[href="https://vimeo.com/76979871"]').count()).toBe(1);
    noNotices(await (await request.get('/embeds-pasted/')).text(), 'embeds-pasted');
  });

  test('the editor contexts keep core embeds: admin, ajax and REST ask the provider; the front end does not', async ({ request }) => {
    const u = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
    const front = await fetchJson(request, { cw_test_ctx: 'front', u });
    expect(front.front_end).toBe(true);
    expect(front.log).toEqual([]);
    for (const ctx of ['admin', 'ajax', 'rest']) {
      const r = await fetchJson(request, { cw_test_ctx: ctx, u });
      expect(r.front_end, ctx).toBe(false);
      expect(r.log.some((l) => l.includes('spotify')), `${ctx} reaches the provider: ${JSON.stringify(r.log)}`).toBe(true);
    }
  });
});

test.describe('loading attributes', () => {
  test('lazy-load of every content image only on a workshop page; the header logo is eager on both', async ({ page }) => {
    await page.goto('/big-image/');
    const first = await page.locator('.entry-content img').first().getAttribute('loading');
    expect(first).not.toBe('lazy');
    expect(await page.locator('header img').first().getAttribute('loading')).toBe('eager');
    await page.goto('/ws-full/');
    const loads = await page.locator('.entry-content img').evaluateAll((els) => els.map((e) => e.getAttribute('loading')));
    expect(loads.length).toBeGreaterThan(0);
    expect(loads.every((l) => l === 'lazy')).toBe(true);
    expect(await page.locator('header img').first().getAttribute('loading')).toBe('eager');
  });
});

test.describe('placeholders', () => {
  test('are kept out of search snippets', async ({ request }) => {
    const html = await (await request.get('/ws-undated/')).text();
    expect((html.match(/<span class="ph" data-nosnippet /g) || []).length).toBe(4);
  });
});

test.describe('contrast', () => {
  const pages = ['/ws-undated/', '/ws-past/', '/ws-early/', '/?cw_test_part=card&slug=ws-expired', '/?cw_test_part=card&slug=ws-early', '/?cw_test_part=card&slug=ws-undated', '/'];
  for (const url of pages) {
    test(`workshop text meets WCAG AA: ${url}`, async ({ page }) => {
      await page.goto(url);
      const bad = await page.evaluate(() => {
        const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
        const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
        const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
        const bg = (el) => {
          const stack = [];
          for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0) stack.push(c); if (c.a === 1) break; }
          let out = { r: 16, g: 24, b: 48, a: 1 };
          for (const c of stack.reverse()) out = over(c, out);
          return out;
        };
        const sel = '.label-past, .ph__eyebrow, .ph__shape, .workshop-card dt, .workshop-card dd, dl.facts dt, dl.facts dd, .workshop-card h3 a, .workshop-card .summary, .page-head .summary';
        const res = [];
        for (const el of document.querySelectorAll(sel)) {
          if (!el.getClientRects().length || el.closest('.page-head--media')) continue;
          const cs = getComputedStyle(el);
          const fg = over(parse(cs.color), bg(el));
          const l1 = lum(fg); const l2 = lum(bg(el));
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
          const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
          if (ratio < need) res.push(`${el.className || el.tagName} "${el.textContent.trim().slice(0, 16)}" ${ratio.toFixed(2)} < ${need}`);
        }
        return { count: document.querySelectorAll(sel).length, res };
      });
      expect(bad.count).toBeGreaterThan(0);
      expect(bad.res).toEqual([]);
    });
  }
});
