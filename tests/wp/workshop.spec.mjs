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
      const before = await page.evaluate(() => {
        const h1 = document.querySelector('main h1'); const l = document.querySelector('main p.label-past');
        return !!(h1.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(before, url).toBe(true);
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
      for (const leak of ['Protected summary.', 'Locked summary.', 'Test place P', 'Test place R', '1111', '2222', 'Locked body text.', 'Past workshop', 'See the calendar']) {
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
  test('a 90-character title is fully visible', async ({ page }) => {
    for (const slug of ['ws-long', 'ws-long-unbroken']) {
      await page.goto(`/${slug}/`);
      const t = await page.locator('h1').innerText();
      expect(t.length).toBeGreaterThanOrEqual(90);
      const r = await page.locator('h1').boundingBox();
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(360);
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
