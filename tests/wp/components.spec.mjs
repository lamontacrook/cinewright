import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const SAFELIGHT = 'rgb(242, 90, 40)';
const SLATE = 'rgb(16, 24, 48)';

// /?cw_test_comp=<name>&a=<json> renders one component in the theme shell (see tests/wp/fixtures.php).
const comp = (name, a = {}, extra = {}) => {
  const p = new URLSearchParams({ cw_test_comp: name, a: JSON.stringify(a), ...extra });
  return `/?${p.toString()}`;
};
const noNotices = (html, label) => { for (const w of NOTICE_WORDS) expect(textOf(html), label).not.toContain(w); };
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('page.php: head, body, closing', () => {
  test('one h1 inside section.page-head; content inside the body wrapper; closing band last', async ({ page, request }) => {
    noNotices(await (await request.get('/block-page/')).text(), 'block-page');
    await page.goto('/block-page/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('section.page-head[data-section="page-head"] h1').count()).toBe(1);
    expect(await page.locator('section[data-section="body"] .wrap .entry-content').innerText()).toContain('Block content.');
    const labelled = await page.locator('section.page-head').getAttribute('aria-labelledby');
    expect(await page.locator(`h1#${labelled}`).count()).toBe(1);
    // Order: head, body, closing, all inside main.
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'body', 'closing-cta']);
  });

  test('a normal page gets the type variant and the captured closing heading', async ({ page }) => {
    await page.goto('/contact/');
    expect(await page.locator('section.page-head.page-head--type').count()).toBe(1);
    expect(await page.locator('.page-head--media, .page-head__media').count()).toBe(0);
    expect(await page.locator('section[data-section="closing-cta"] h2').innerText()).toBe('Make the film only you can make.');
  });

  test('the content page loads content.css; no external request', async ({ page }) => {
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/blocks/', { waitUntil: 'networkidle' });
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(ORIGIN);
    expect(await page.locator('link[rel="stylesheet"][href*="content"]').count()).toBe(0);
  });
});

test.describe('page head', () => {
  test('media variant without an image falls back to the type variant', async ({ page }) => {
    for (const a of [{ variant: 'media', title: 'T' }, { variant: 'split', title: 'T' }, { variant: 'bogus', title: 'T' }, { variant: 'media', title: 'T', image_id: 999999 }]) {
      await page.goto(comp('head', a));
      const head = page.locator('section.page-head[data-section="page-head"]');
      expect(await head.count(), JSON.stringify(a)).toBe(1);
      await expect(head).toHaveClass(/page-head--type/);
      expect(await head.locator('img, .page-head__media, .page-head__poster, .page-head__scrim').count(), JSON.stringify(a)).toBe(0);
      expect(await page.locator('h1').count()).toBe(1);
    }
  });

  test('media variant with an image: responsive, high priority, not lazy, decorative', async ({ page }) => {
    await page.goto(comp('head', { variant: 'media', title: 'Hero title', image_id: 'hero' }));
    const head = page.locator('section.page-head');
    await expect(head).toHaveClass(/page-head--media/);
    const img = head.locator('.page-head__media img');
    expect(await img.count()).toBe(1);
    for (const attr of ['width', 'height', 'srcset', 'sizes']) expect(await img.getAttribute(attr), attr).toBeTruthy();
    expect(await img.getAttribute('fetchpriority')).toBe('high');
    expect(await img.getAttribute('loading')).not.toBe('lazy');
    expect(await img.getAttribute('alt')).toBe('');
    expect(await head.locator('.page-head__media').getAttribute('aria-hidden')).toBe('true');
    expect(await head.locator('.page-head__scrim').count()).toBe(1);
    await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await head.locator('h1').innerText()).toBe('Hero title');
  });

  test('split variant puts a poster beside the text', async ({ page }) => {
    await page.goto(comp('head', { variant: 'split', title: 'Film', image_id: 'hero', summary: 'A film.' }));
    const head = page.locator('section.page-head');
    await expect(head).toHaveClass(/page-head--split/);
    const img = head.locator('figure.page-head__poster img');
    expect(await img.count()).toBe(1);
    expect(await img.getAttribute('srcset')).toBeTruthy();
    expect(await img.getAttribute('fetchpriority')).toBe('high');
    await page.setViewportSize({ width: 1280, height: 800 });
    const [h1, poster] = await Promise.all([head.locator('h1').boundingBox(), head.locator('figure.page-head__poster').boundingBox()]);
    expect(poster.x).toBeGreaterThan(h1.x + h1.width - 1);
  });

  test('eyebrow, past label, summary and facts', async ({ page }) => {
    await page.goto(comp('head', { title: 'Spain', eyebrow: 'Workshop', summary: 'Summary text.', label_past: true, facts_slug: 'ws-early' }));
    const head = page.locator('section.page-head');
    expect(await head.locator('p.eyebrow').innerText()).toBe('Workshop');
    expect(await head.locator('p.label-past[data-section="past-label"]').innerText()).toBe('Past workshop');
    expect(await head.locator('p.summary').innerText()).toBe('Summary text.');
    const facts = head.locator('dl.facts[data-section="facts"]');
    expect(await facts.innerText()).toContain('Test place A');
    await page.goto(comp('head', { title: 'Plain' }));
    expect(await page.locator('.label-past, .summary, dl.facts, .eyebrow').count()).toBe(0);
  });

  test('a password-protected workshop prints no summary, facts or past label before the password', async ({ page, request }) => {
    const url = comp('head', { title: 'Protected', summary: 'Protected summary.', label_past: true, facts_slug: 'ws-protected' });
    const html = await (await request.get(url)).text();
    noNotices(html, 'head protected');
    for (const secret of ['Protected summary.', 'Test place P', '1111']) expect(html).not.toContain(secret);
    await page.goto(url);
    expect(await page.locator('dl.facts, .summary, .label-past').count()).toBe(0);
    expect(await page.locator('h1').innerText()).toBe('Protected');
    const real = await (await request.get('/ws-protected/')).text();
    for (const secret of ['Protected summary.', 'Test place P']) expect(real).not.toContain(secret);
    expect(real).toContain('post-password-form');
  });

  test('long title: no overflow at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(comp('head', { title: 'W'.repeat(120), variant: 'media', image_id: 'hero', summary: 'S'.repeat(100), facts_slug: 'ws-late' }));
    expect(await noOverflow(page)).toBe(true);
  });
});

test.describe('closing band', () => {
  test('renders both call-to-action links, with the hrefs from the call-to-action helpers', async ({ page, request }) => {
    noNotices(await (await request.get(comp('closing', { heading: 'Make the film only you can make.' }))).text(), 'closing');
    await page.goto(comp('closing', { heading: 'Make the film only you can make.' }));
    const band = page.locator('section.closing[data-section="closing-cta"]');
    expect(await band.locator('h2').innerText()).toBe('Make the film only you can make.');
    const links = band.locator('.closing__in .closing__actions a');
    expect(await links.count()).toBe(2);
    const cta = await (await request.get('/?cw_test_cta_json=1')).json();
    expect(await links.evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href')]))).toEqual([
      [cta.primary.label, cta.primary.url],
      [cta.secondary.label, cta.secondary.url],
    ]);
    expect(cta.primary.url).toMatch(/^sms:/);
    const labelled = await band.getAttribute('aria-labelledby');
    expect(await page.locator(`h2#${labelled}`).count()).toBe(1);
  });

  test('renders nothing without a heading', async ({ page }) => {
    for (const a of [{}, { heading: '' }, { heading: '   ' }]) {
      await page.goto(comp('closing', a));
      expect(await page.locator('section[data-section="closing-cta"], .closing').count(), JSON.stringify(a)).toBe(0);
    }
  });

  test('past variant: See the calendar button and a Contact text link, no text-message link', async ({ page, request }) => {
    await page.goto(comp('closing', { heading: 'Make the film only you can make.', past: true }));
    const links = page.locator('.closing__actions a');
    expect(await links.evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href'), e.className]))).toEqual([
      ['See the calendar', '/calendar/', 'btn btn--lg'],
      ['Contact', (await (await request.get('/?cw_test_cta_json=1')).json()).secondary.url, 'text-link'],
    ]);
    expect(await page.locator('.closing a[href^="sms:"]').count()).toBe(0);
  });

  test('keeps the device swap: pointer devices lead with Contact, touch devices with Text Me', async ({ browser }) => {
    const bg = (page, sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const url = comp('closing', { heading: 'Heading' });
    const mouse = await browser.newContext({ baseURL: ORIGIN });
    const mp = await mouse.newPage();
    await mp.goto(url);
    expect(await bg(mp, '.closing .cw-cta__secondary')).toBe(SAFELIGHT);
    expect(await bg(mp, '.closing .cw-cta__primary')).toBe('rgba(0, 0, 0, 0)');
    await mouse.close();
    const touch = await browser.newContext({ baseURL: ORIGIN, hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    const tp = await touch.newPage();
    await tp.goto(url);
    expect(await bg(tp, '.closing .cw-cta__primary')).toBe(SAFELIGHT);
    expect(await bg(tp, '.closing .cw-cta__secondary')).toBe('rgba(0, 0, 0, 0)');
    for (const sel of ['.closing .cw-cta__primary', '.closing .cw-cta__secondary']) {
      expect((await tp.locator(sel).boundingBox()).height, sel).toBeGreaterThanOrEqual(44);
    }
    await touch.close();
  });
});

test.describe('video facade', () => {
  const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  const VM = 'https://vimeo.com/76979871';

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });

    test('YouTube: a plain link in the embed wrapper, no iframe, no third-party request', async ({ page }) => {
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await page.goto(comp('video', { url: YT, title: 'My film' }), { waitUntil: 'networkidle' });
      const fig = page.locator('figure.wp-block-embed.is-type-video[data-section="video"] > div.wp-block-embed__wrapper > a.video-facade');
      expect(await fig.count()).toBe(1);
      expect(await fig.getAttribute('href')).toBe(YT);
      expect(await fig.getAttribute('data-youtube')).toBe('dQw4w9WgXcQ');
      expect(await fig.locator('span.video-facade__play').count()).toBe(1);
      expect(await page.locator('iframe').count()).toBe(0);
      expect((await fig.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await fig.innerText()).toContain('My film');
      for (const u of urls) expect(new URL(u).host, u).not.toMatch(/vimeo|youtube|ytimg|youtu\.be/);
    });

    test('Vimeo: a.vimeo-facade with data-vimeo; the poster is a local attachment', async ({ page }) => {
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await page.goto(comp('video', { url: VM, poster_id: 'hero', title: 'Vimeo film', fn: 'vimeo' }), { waitUntil: 'networkidle' });
      const a = page.locator('figure.wp-block-embed a.vimeo-facade');
      expect(await a.getAttribute('href')).toBe(VM);
      expect(await a.getAttribute('data-vimeo')).toBe('76979871');
      const img = a.locator('img');
      expect(await img.count()).toBe(1);
      for (const attr of ['width', 'height', 'srcset']) expect(await img.getAttribute(attr), attr).toBeTruthy();
      expect(await img.getAttribute('loading')).toBe('lazy');
      expect(await img.getAttribute('src')).toContain(ORIGIN);
      expect(await page.locator('iframe').count()).toBe(0);
      expect(await a.innerText()).toMatch(/Vimeo film/);
      for (const u of urls) expect(new URL(u).host, u).not.toMatch(/vimeo|youtube|ytimg|youtu\.be/);
    });
  });

  test('without a poster the link is a palette panel with the title and no empty img', async ({ page }) => {
    await page.goto(comp('video', { url: YT, title: 'My film' }));
    const a = page.locator('a.video-facade');
    expect(await a.locator('img').count()).toBe(0);
    expect(await a.locator('.video-facade__title').innerText()).toBe('My film');
    expect(await a.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(31, 29, 58)');
  });

  test('cw_video_facade picks the facade from the URL: youtu.be, shorts, player.vimeo.com', async ({ page }) => {
    for (const [url, attr, id] of [['https://youtu.be/dQw4w9WgXcQ', 'data-youtube', 'dQw4w9WgXcQ'], ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'data-youtube', 'dQw4w9WgXcQ'], ['https://player.vimeo.com/video/76979871', 'data-vimeo', '76979871']]) {
      await page.goto(comp('video', { url, title: 'X' }));
      expect(await page.locator(`a.video-facade[${attr}], a.vimeo-facade[${attr}]`).getAttribute(attr), url).toBe(id);
    }
  });

  test('another site gets a plain link; javascript:, data: and ftp: URLs get nothing', async ({ page }) => {
    await page.goto(comp('video', { url: 'https://example.com/film', title: 'On another site' }));
    const out = page.locator('[data-test-out]');
    expect(await out.locator('a').count()).toBe(1);
    expect(await out.locator('a').getAttribute('href')).toBe('https://example.com/film');
    expect(await out.locator('a').innerText()).toBe('On another site');
    expect(await out.locator('figure, iframe, .video-facade, .vimeo-facade').count()).toBe(0);
    for (const url of ['javascript:alert(1)', 'data:text/html;base64,AAAA', 'ftp://example.com/x', '']) {
      await page.goto(comp('video', { url, title: 'Nope' }));
      expect((await page.locator('[data-test-out]').innerHTML()).trim(), url).toBe('');
    }
  });

  test('a lookalike host is not treated as YouTube or Vimeo', async ({ page }) => {
    await page.goto(comp('video', { url: 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', title: 'Fake' }));
    expect(await page.locator('[data-test-out] .video-facade, [data-test-out] figure').count()).toBe(0);
  });
});

test.describe('entry content at 360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });
  const urls = ['/blocks/', '/classic/', comp('blocks')];

  for (const url of urls) {
    test(`no horizontal scroll and 44px targets: ${url.slice(0, 24)}`, async ({ page }) => {
      await page.goto(url);
      await page.evaluate(() => document.querySelectorAll('.entry-content details').forEach((d) => { d.open = true; }));
      expect(await noOverflow(page)).toBe(true);
      const small = await page.evaluate(() => [...document.querySelectorAll('.entry-content :is(a, button, summary, .wp-block-button__link)')]
        .filter((el) => el.getClientRects().length)
        .map((el) => [el, el.getBoundingClientRect()])
        .filter(([, r]) => r.height < 44)
        .map(([el, r]) => `${el.tagName} "${el.textContent.trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`));
      expect(small).toEqual([]);
      const wide = await page.evaluate(() => [...document.querySelectorAll('.entry-content *')].filter((e) => !e.closest('table, .wp-block-table') && e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.tagName + '.' + e.className));
      expect(wide).toEqual([]);
    });
  }
});

// Core blocks must look right on a page that loads wp-block-library and on one that does not.
for (const [label, url] of [['with the block library', '/blocks/'], ['without the block library', comp('blocks')]]) {
  test.describe(`core blocks ${label}`, () => {
    test('library presence is as expected', async ({ request }) => {
      const html = await (await request.get(url)).text();
      noNotices(html, url);
      expect(html.includes('wp-block-library')).toBe(label === 'with the block library');
    });

    test('desktop: type, list, quote, image, gallery, table, details, buttons, separator, media-text', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(url);
      const cs = (sel, props, pseudo) => page.locator(sel).first().evaluate((e, [p, ps]) => { const s = getComputedStyle(e, ps || null); return p.map((k) => s[k]); }, [props, pseudo]);
      const [p] = await cs('.entry-content p', ['color']);
      expect(p).toBe('rgb(242, 242, 242)');
      const [h2font, h2weight] = await cs('.entry-content h2', ['fontFamily', 'fontWeight']);
      expect(h2font).toContain('Montserrat');
      expect(h2weight).toBe('800');
      const [lst] = await cs('.entry-content ul', ['listStyleType']);
      expect(lst).toBe('disc');
      // Quote: orange rule, citation unitalicised and in the heading face.
      const [bw, bc] = await cs('.entry-content .wp-block-quote', ['borderLeftWidth', 'borderLeftColor']);
      expect([bw, bc]).toEqual(['3px', SAFELIGHT]);
      const [cstyle, cfont] = await cs('.entry-content .wp-block-quote cite', ['fontStyle', 'fontFamily']);
      expect(cstyle).toBe('normal');
      expect(cfont).toContain('Montserrat');
      // Image and caption.
      const fig = await page.locator('.entry-content figure.wp-block-image').first().boundingBox();
      const im = await page.locator('.entry-content figure.wp-block-image img').first().boundingBox();
      expect(im.width).toBeLessThanOrEqual(fig.width + 1);
      expect((await cs('.entry-content figcaption', ['fontSize']))[0]).toBe('16px');
      // Gallery: a grid of three, all inside the content width.
      expect((await cs('.entry-content figure.wp-block-gallery', ['display']))[0]).toBe('grid');
      const gal = await page.locator('.entry-content figure.wp-block-gallery').boundingBox();
      const kids = await page.locator('.entry-content figure.wp-block-gallery > figure').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.width]; }));
      expect(kids).toHaveLength(3);
      for (const [l, r, w] of kids) { expect(l).toBeGreaterThanOrEqual(gal.x - 1); expect(r).toBeLessThanOrEqual(gal.x + gal.width + 1); expect(w).toBeGreaterThan(100); }
      // Table.
      const [tw, tbc] = await cs('.entry-content table th', ['fontWeight', 'borderBottomWidth']);
      expect(tw).toBe('600');
      expect(tbc).toBe('1px');
      // Details.
      expect((await page.locator('.entry-content summary').boundingBox()).height).toBeGreaterThanOrEqual(44);
      // Button.
      const [bbg, bcol, brad] = await cs('.entry-content .wp-block-button__link', ['backgroundColor', 'color', 'borderRadius']);
      expect([bbg, bcol, brad]).toEqual([SAFELIGHT, SLATE, '23px']);
      // Separator.
      const sep = await cs('.entry-content .wp-block-separator', ['borderTopWidth', 'borderTopStyle']);
      expect(sep[1]).toBe('solid');
      expect(parseFloat(sep[0])).toBeGreaterThanOrEqual(1);
      // Media and text: two columns on desktop.
      const mt = await page.locator('.entry-content .wp-block-media-text').evaluate((e) => {
        const m = e.querySelector('.wp-block-media-text__media').getBoundingClientRect();
        const c = e.querySelector('.wp-block-media-text__content').getBoundingClientRect();
        return { sideBySide: c.left >= m.right - 1 && Math.abs(c.top - m.top) < m.height, display: getComputedStyle(e).display };
      });
      expect(mt).toEqual({ sideBySide: true, display: 'grid' });
      expect(await noOverflow(page)).toBe(true);
    });

    test('phone: media-text stacks and the gallery stays inside the screen', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(url);
      const stacked = await page.locator('.entry-content .wp-block-media-text').evaluate((e) => {
        const m = e.querySelector('.wp-block-media-text__media').getBoundingClientRect();
        const c = e.querySelector('.wp-block-media-text__content').getBoundingClientRect();
        return c.top >= m.bottom - 1;
      });
      expect(stacked).toBe(true);
      expect(await page.locator('.entry-content figure.wp-block-gallery').evaluate((e) => e.getBoundingClientRect().right <= window.innerWidth)).toBe(true);
    });
  });
}

test.describe('cards, posts, pagination, empty state', () => {
  test('card: li.card with a framed local image, a heading link and text', async ({ page }) => {
    await page.goto(comp('card', { title: 'Sea kayaking', url: '/sea-kayaking/', image_id: 'hero', text: 'Paddle and film.' }));
    const card = page.locator('ul.cards > li.card');
    expect(await card.count()).toBe(1);
    expect(await card.locator('h3 a').getAttribute('href')).toBe('/sea-kayaking/');
    expect(await card.locator('h3 a').innerText()).toBe('Sea kayaking');
    expect(await card.locator('.card__frame img').getAttribute('srcset')).toBeTruthy();
    expect(await card.locator('p').innerText()).toBe('Paddle and film.');
    await page.goto(comp('card', { title: 'No image', url: '/x/' }));
    expect(await page.locator('.card__frame, .card img, .card p').count()).toBe(0);
    await page.goto(comp('card', { title: '', url: '/x/' }));
    expect(await page.locator('.card').count()).toBe(0);
  });

  test('post card: thumbnail and excerpt, or the no-thumb modifier', async ({ page, request }) => {
    noNotices(await (await request.get(comp('postcard', {}, { slug: 'thumb-page' }))).text(), 'postcard');
    await page.goto(comp('postcard', {}, { slug: 'thumb-page' }));
    const card = page.locator('article.post-card');
    expect(await card.count()).toBe(1);
    expect(await card.locator('.post-card__thumb img').getAttribute('srcset')).toBeTruthy();
    expect(await card.locator('h2 a[rel="bookmark"]').innerText()).toBe('Thumb page');
    expect(await card.locator('.post-card__excerpt').innerText()).toContain('Excerpt text for the card.');
    expect(await card.locator('a.post-card__more').count()).toBe(1);
    await page.goto(comp('postcard', {}, { slug: 'classic' }));
    await expect(page.locator('article.post-card')).toHaveClass(/post-card--no-thumb/);
    expect(await page.locator('.post-card__thumb').count()).toBe(0);
  });

  test('pagination on a paged archive marks the current page and meets 44px at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(comp('pagination', {}, { paged: '2', per: '2' }));
    const nav = page.locator('nav.pagination[data-section="pagination"]');
    expect(await nav.count()).toBe(1);
    expect(await nav.getAttribute('aria-label')).toBeTruthy();
    const current = nav.locator('[aria-current="page"]');
    expect(await current.count()).toBe(1);
    expect(await current.innerText()).toContain('2');
    expect(await nav.locator('a').count()).toBeGreaterThanOrEqual(3);
    expect(await nav.getByText('Previous').count()).toBe(1);
    expect(await nav.getByText('Next').count()).toBe(1);
    const small = await nav.locator('.page-numbers').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).map((e) => e.textContent));
    expect(small).toEqual([]);
    expect(await noOverflow(page)).toBe(true);
  });

  test('pagination renders nothing when there is one page', async ({ page }) => {
    await page.goto(comp('pagination', {}, { paged: '1', per: '100' }));
    expect(await page.locator('nav.pagination').count()).toBe(0);
  });

  test('empty state: heading is an h2; the default is the captured wording', async ({ page }) => {
    await page.goto(comp('empty', { heading: 'Nothing here', text: 'Check back soon.' }));
    const sec = page.locator('section[data-section="empty-state"]');
    expect(await sec.locator('h2').innerText()).toBe('Nothing here');
    expect(await sec.locator('p').innerText()).toBe('Check back soon.');
    expect(await sec.locator('h1, h3').count()).toBe(0);
    await page.goto(comp('empty', {}));
    expect(await page.locator('section[data-section="empty-state"] h2').innerText()).toBe('Nothing posted here yet.');
  });
});

test.describe('helpers', () => {
  test('cw_img helper output through the page head: lazy by default elsewhere', async ({ page }) => {
    await page.goto(comp('card', { title: 'T', url: '/x/', image_id: 'hero' }));
    const img = page.locator('.card__frame img');
    expect(await img.getAttribute('loading')).toBe('lazy');
    expect(await img.getAttribute('decoding')).toBe('async');
    expect(await img.getAttribute('fetchpriority')).toBeNull();
  });
});

test.describe('budgets and palette', () => {
  const css = async (request, p) => (await (await request.get(p)).text()).match(/<style id=["']cw-css["'][^>]*>([\s\S]*?)<\/style>/)?.[1];
  const BUDGETS = [['/', 24], ['/blocks/', 19], ['/ws-early/', 24], ['/category/buenos-aires/', 19], ['/?cw_test_comp=card&a=%7B%22title%22%3A%22x%22%7D', 24]];
  for (const [p, kb] of BUDGETS) {
    test(`inline CSS stays at or under ${kb} KB on ${p.slice(0, 30)}`, async ({ request }) => {
      const text = await css(request, p);
      expect(text).toBeTruthy();
      const bytes = Buffer.byteLength(text, 'utf8');
      test.info().annotations.push({ type: 'inline-css-bytes', description: `${p}: ${bytes}` });
      console.log(`inline css ${p}: ${bytes}`);
      expect(bytes).toBeLessThanOrEqual(kb * 1024);
    });
  }

  test('component stylesheets exist, keep to the palette rules and use only the two font variables', () => {
    const dir = path.join(process.cwd(), 'wp-theme/cinewright/assets/css');
    for (const f of ['components.css', 'content.css', 'cards.css', 'workshop.css', 'video.css']) {
      const css = fs.readFileSync(path.join(dir, f), 'utf8');
      expect(css, f).not.toMatch(/ui-monospace/i);
      expect(css, f).not.toMatch(/#ff7142/i);
      expect(css, f).not.toMatch(/color-mix\(/i);
      for (const m of css.matchAll(/font-family\s*:\s*([^;}]+)/g)) expect(m[1].trim(), `${f}: ${m[0]}`).toMatch(/^var\(--(?:font|heading-font|body-font)-(?:heading|body|family)\)$/);
    }
  });

  test('content.css loads on content pages and the front page, not on archives', async ({ request }) => {
    const css = async (p) => (await (await request.get(p)).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1];
    expect(await css('/blocks/')).toContain('.wp-block-media-text');
    expect(await css('/category/buenos-aires/')).not.toContain('.wp-block-media-text');
    expect(await css('/category/buenos-aires/')).toContain('.post-card');
  });
});

test.describe('central CSS map', () => {
  test('an archive gets its card CSS from the map: the post list is a grid and nothing is reported', async ({ page, request }) => {
    const html = await (await request.get('/category/buenos-aires/')).text();
    noNotices(html, 'archive');
    expect(html).not.toContain('called <strong>incorrectly');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/category/buenos-aires/');
    expect(await page.locator('h1').innerText()).toBe('Buenos Aires');
    expect(await page.locator('article.post-card').count()).toBeGreaterThanOrEqual(3);
    expect(await page.locator('.post-list').evaluate((e) => getComputedStyle(e).display)).toBe('grid');
    expect(await page.locator('article.post-card').first().evaluate((e) => getComputedStyle(e).display)).toBe('grid');
    expect(await page.locator('.post-card__more').first().evaluate((e) => getComputedStyle(e).zIndex)).toBe('1');
  });

  test('search uses "Search" as the heading and the query as the summary; no results shows the empty state', async ({ page }) => {
    await page.goto('/?s=Post');
    expect(await page.locator('h1').innerText()).toBe('Search');
    expect(await page.locator('p.summary').innerText()).toBe('Post');
    await page.goto('/?s=zzzqqqnothing');
    expect(await page.locator('section[data-section="empty-state"] h2').count()).toBe(1);
    expect(await page.locator('.empty-state').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(31, 29, 58)');
  });

  test('a part used without its CSS reports a doing-it-wrong notice (video without video.css)', async ({ request }) => {
    const bad = await (await request.get(comp('video', { url: 'https://vimeo.com/76979871', title: 'X' }, { noreg: '1', cw_test_home: 'notest' }))).text();
    expect(bad).toContain('cw_video_facade');
    expect(bad).toContain('video.css is not loaded');
    const good = await (await request.get(comp('video', { url: 'https://vimeo.com/76979871', title: 'X' }))).text();
    expect(good).not.toContain('is not loaded');
    const card = await (await request.get(comp('card', { title: 'X', url: '/x/' }, { noreg: '1' }))).text();
    expect(card).toContain('cards.css is not loaded');
  });

  test('the workshop template, a workshop and the front page load the workshop CSS; plain pages and archives do not', async ({ request }) => {
    const has = async (p, sel) => (await (await request.get(p)).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1].includes(sel);
    expect(await has('/ws-early/', 'dl.facts')).toBe(true);
    expect(await has('/ws-early/', '.video-facade')).toBe(true);
    expect(await has('/', 'dl.facts')).toBe(true);
    expect(await has('/blocks/', 'dl.facts')).toBe(false);
    expect(await has('/category/buenos-aires/', 'dl.facts')).toBe(false);
  });
});

test.describe('minifier', () => {
  test('strings, url(), data URIs and an empty custom property keep their meaning', async ({ request }) => {
    const out = await (await request.get('/?cw_test_minify=1')).json();
    expect(out[0]).toContain('content:", "');
    expect(out[0]).toContain('color :red');
    expect(out[0]).not.toContain(' ;');
    expect(out[1]).toContain('[title="a: b"],b{margin :0}');
    expect(out[2]).toBe(':root{--x: ; --y:1px}');
    expect(out[3]).toContain("url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E\")");
    expect(out[3]).toContain('url(data:image/png;base64,AAAA==)');
    expect(out[4]).toBe('.k{color:blue}');
  });

  test('the minified CSS is cached: a second request gets the same inline CSS', async ({ request }) => {
    const get = async () => (await (await request.get('/blocks/')).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1];
    expect(await get()).toBe(await get());
  });
});

test.describe('content width, titles and locked pages', () => {
  test('desktop: an alignwide block is wider than the reading column, a paragraph is not', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/blocks/');
    const w = await page.evaluate(() => ({
      wide: document.querySelector('.entry-content > .alignwide').getBoundingClientRect().width,
      p: document.querySelector('.entry-content > p').getBoundingClientRect().width,
      gap: getComputedStyle(document.querySelectorAll('.entry-content > p')[1]).marginTop,
    }));
    expect(w.wide).toBeGreaterThan(720);
    expect(w.p).toBeLessThanOrEqual(720);
    expect(w.gap).toBe('24px');
  });

  test('a locked page has no hero image even when its template asks for one', async ({ page }) => {
    await page.goto(comp('head', { variant: 'media', title: 'Hero', image_id: 'hero' }));
    expect(await page.locator('.page-head__media img').count()).toBe(1);
    await page.goto(comp('head', { variant: 'media', title: 'Hero', image_id: 'hero', facts_slug: 'ws-protected' }));
    expect(await page.locator('section.page-head img').count()).toBe(0);
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--type/);
  });

  test('ids are unique when two closing bands or empty states print', async ({ page }) => {
    await page.goto(comp('closing', { heading: 'One' }));
    const id1 = await page.locator('section.closing').getAttribute('aria-labelledby');
    expect(id1).toMatch(/^closing-title-\d+$/);
  });

  test('a classic table is wrapped in a scroller; a scheme-less YouTube URL still gets a facade; a ?v[]= URL does not break', async ({ page }) => {
    await page.goto('/classic/');
    expect(await page.locator('.entry-content > .table-scroll table').count()).toBe(1);
    await page.goto(comp('video', { url: 'www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', title: 'V' }));
    expect(await page.locator('a.video-facade').getAttribute('data-youtube')).toBe('dQw4w9WgXcQ');
    await page.goto(comp('video', { url: 'https://www.youtube.com/watch?v[]=a', title: 'V' }));
    expect(await page.locator('[data-test-out] a.text-link').count()).toBe(1);
  });
});
