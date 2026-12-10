import { test, expect } from '@playwright/test';

const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const PAGES = ['/', '/contact/'];
const BANNED = /jquery|wp-emoji|wp-embed|wp-block-library|global-styles/i;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');

for (const path of PAGES) {
  test.describe(`shell on ${path}`, () => {
    test('no request leaves the test origin and no banned asset loads', async ({ page }) => {
      const urls = [];
      page.on('request', (r) => urls.push(r.url()));
      await page.goto(path, { waitUntil: 'networkidle' });
      for (const u of urls) {
        if (u.startsWith('data:') || u.startsWith('blob:')) continue;
        expect(new URL(u).origin, u).toBe(ORIGIN);
        expect(u, u).not.toMatch(BANNED);
      }
      const html = await page.content();
      expect(html).not.toMatch(BANNED);
      expect(await page.locator('link[rel="stylesheet"]').count()).toBe(0);
      expect(await page.locator('style#cw-css').count()).toBe(1);
    });

    test('head output: one title, no generator, RSD, shortlink, oEmbed, emoji or off-origin hints', async ({ request }) => {
      const html = await (await request.get(path)).text();
      const head = html.match(/<head[\s\S]*?<\/head>/)[0];
      expect(head.match(/<title[\s>]/g)).toHaveLength(1);
      expect(head).not.toMatch(/name=["']generator["']/i);
      expect(head).not.toMatch(/rel=["']EditURI["']/i);
      expect(head).not.toMatch(/rel=["']shortlink["']/i);
      expect(head).not.toMatch(/oembed/i);
      expect(head).not.toMatch(/emoji/i);
      expect(head).toMatch(/<link rel=["']canonical["']/i);
      for (const m of head.matchAll(/<link\b[^>]*rel=["'](?:preconnect|dns-prefetch)["'][^>]*>/gi)) {
        const href = m[0].match(/href=["']([^"']+)["']/)?.[1] ?? '';
        expect(new URL(href, ORIGIN).origin, m[0]).toBe(ORIGIN);
      }
    });

    test('first focusable element is a skip link to #main', async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab');
      const first = await page.evaluate(() => {
        const a = document.activeElement;
        return { tag: a.tagName, href: a.getAttribute('href'), text: a.textContent.trim() };
      });
      expect(first.tag).toBe('A');
      expect(first.href).toBe('#main');
      expect(first.text.length).toBeGreaterThan(0);
      expect(await page.locator('#main').count()).toBe(1);
    });

    test('landmarks: one header, main#main, footer and h1', async ({ page }) => {
      await page.goto(path);
      expect(await page.locator('header').count()).toBe(1);
      expect(await page.locator('main#main').count()).toBe(1);
      expect(await page.locator('main').count()).toBe(1);
      expect(await page.locator('footer').count()).toBe(1);
      expect(await page.locator('h1').count()).toBe(1);
    });

    test('inline CSS is at most 24 KB, with absolute font URLs', async ({ request }) => {
      const html = await (await request.get(path)).text();
      const m = html.match(/<style id=["']cw-css["'][^>]*>([\s\S]*?)<\/style>/);
      expect(m).not.toBeNull();
      expect(Buffer.byteLength(m[1], 'utf8')).toBeLessThanOrEqual(24 * 1024);
      expect(m[1]).not.toContain('../fonts/');
      expect(m[1]).toMatch(/url\(["']?http:\/\/127\.0\.0\.1:\d+\/wp-content\/themes\/cinewright\/assets\/fonts\/montserrat-800\.woff2/);
    });

    test('exactly one font preload, for montserrat-800', async ({ page }) => {
      await page.goto(path);
      const hrefs = await page.locator('link[rel="preload"][as="font"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      expect(hrefs).toHaveLength(1);
      expect(hrefs[0]).toMatch(/montserrat-800\.woff2$/);
      expect(await page.locator('link[rel="preload"][as="font"]').getAttribute('crossorigin')).not.toBeNull();
    });

    for (const [w, h] of [[360, 740], [1440, 900]]) {
      test(`no horizontal scroll and 44px targets at ${w}x${h}`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(path);
        // Open the mobile menu so its links are measured too.
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        const small = await page.evaluate(() => {
          const out = [];
          for (const el of document.querySelectorAll('header :is(a, button, input, select, textarea, summary), footer :is(a, button, input, select, textarea, summary)')) {
            if (!el.getClientRects().length) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 44 || r.height < 44) out.push(`${el.tagName} "${el.textContent.trim()}" ${Math.round(r.width)}x${Math.round(r.height)}`);
          }
          return out;
        });
        expect(small).toEqual([]);
      });
    }

    test('works without JavaScript: the menu opens on phones and shows inline on desktop', async ({ browser }) => {
      for (const [w, h] of [[360, 740], [1280, 800]]) {
        const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: ORIGIN, viewport: { width: w, height: h } });
        const page = await ctx.newPage();
        await page.goto(path);
        expect(await page.locator('header nav a').count()).toBeGreaterThanOrEqual(4);
        if (w < 1024) {
          expect(await page.locator('header nav a').first().isVisible()).toBe(false);
          await page.locator('header summary').click();
        }
        expect(await page.locator('header nav a').first().isVisible(), `${w}px`).toBe(true);
        await ctx.close();
      }
    });
  });
}

test('long titles wrap at 360px (spaced words and one unbroken string)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const slug of ['long-title', 'long-unbroken']) {
    await page.goto(`/${slug}/`);
    const title = (await page.locator('h1').innerText()).trim();
    expect(title.length, slug).toBe(120);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), slug).toBe(true);
    // The box can fit while its text spills out or is clipped: check the content and the text itself.
    const fit = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      const range = document.createRange();
      range.selectNodeContents(h1);
      const rects = [...range.getClientRects()];
      return { scroll: h1.scrollWidth - h1.clientWidth, left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), w: window.innerWidth, lines: rects.length };
    });
    expect(fit.scroll, slug).toBeLessThanOrEqual(0);
    expect(fit.left, slug).toBeGreaterThanOrEqual(0);
    expect(fit.right, slug).toBeLessThanOrEqual(fit.w);
    expect(fit.lines, slug).toBeGreaterThan(1);
  }
});

test('header and footer targets stay 44px on the long-title pages at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const slug of ['long-title', 'long-unbroken']) {
    await page.goto(`/${slug}/`);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const small = await page.evaluate(() => [...document.querySelectorAll('header :is(a, button, summary), footer :is(a, button, summary)')]
      .filter((el) => el.getClientRects().length)
      .map((el) => [el, el.getBoundingClientRect()])
      .filter(([, r]) => r.width < 44 || r.height < 44)
      .map(([el, r]) => `${el.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`));
    expect(small, slug).toEqual([]);
  }
});

test('navigation fallback lists the captured labels and links', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const nav = html.match(/<header[\s\S]*?<\/header>/)[0];
  const links = [...nav.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[2].trim(), new URL(m[1], ORIGIN).pathname]);
  for (const pair of [['Home', '/workshop/'], ['Calendar', '/calendar/'], ['Inquiries', '/contact/'], ['Productions', '/production-splash-page/']]) {
    expect(links).toContainEqual(pair);
  }
});

test.describe('call to action', () => {
  test('renders Text Me (sms) and Contact (/contact/) with the captured defaults', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
    expect(footer).toMatch(/<a [^>]*href="sms:\+12022463321"[^>]*>\s*Text Me\s*<\/a>/);
    expect(footer).toMatch(/<a [^>]*href="http:\/\/127\.0\.0\.1:\d+\/contact\/"[^>]*>\s*Contact\s*<\/a>/);
  });

  test('hostile URLs are replaced by the defaults, never an empty href', async ({ request }) => {
    const html = await (await request.get('/?cw_test_cta=unsafe')).text();
    expect(html).not.toMatch(/href=["']javascript:/i);
    expect(html).not.toMatch(/href=["']data:/i);
    expect(html).not.toMatch(/href=["']["']/);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
    expect(footer).toMatch(/class="cw-cta__primary" href="sms:\+12022463321"/);
    expect(footer).toMatch(/class="cw-cta__secondary" href="http:\/\/127\.0\.0\.1:\d+\/contact\/"/);
  });

  test('an emptied social link is not rendered; by default both are', async ({ request }) => {
    const normal = (await (await request.get('/')).text()).match(/<footer[\s\S]*?<\/footer>/)[0];
    expect(normal).toContain('facebook.com/cinewrightworkshops');
    expect(normal).toContain('instagram.com/cinewright/');
    const emptied = (await (await request.get('/?cw_test_social=empty')).text()).match(/<footer[\s\S]*?<\/footer>/)[0];
    expect(emptied).not.toMatch(/facebook|instagram/i);
    expect(emptied).not.toMatch(/href=["']["']/);
  });

  test('pointer devices get the Contact button; touch devices get the Text Me button', async ({ browser }) => {
    const bg = (page, sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
    const safelight = 'rgb(242, 90, 40)';
    const mouse = await browser.newContext({ baseURL: ORIGIN });
    const mp = await mouse.newPage();
    await mp.goto('/');
    expect(await bg(mp, 'footer .cw-cta__secondary')).toBe(safelight);
    expect(await bg(mp, 'footer .cw-cta__primary')).toBe('rgba(0, 0, 0, 0)');
    await mouse.close();
    const touch = await browser.newContext({ baseURL: ORIGIN, hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    const tp = await touch.newPage();
    await tp.goto('/');
    expect(await bg(tp, 'footer .cw-cta__primary')).toBe(safelight);
    expect(await bg(tp, 'footer .cw-cta__secondary')).toBe('rgba(0, 0, 0, 0)');
    await touch.close();
  });
});

test.describe('templates', () => {
  test('a password-protected page shows the password form without notices', async ({ request }) => {
    const res = await request.get('/private-videos/');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('post-password-form');
    expect(body).not.toContain('cw-test-password');
    for (const w of NOTICE_WORDS) expect(textOf(body)).not.toContain(w);
  });

  test('the 404 page is a themed page with one h1 and a 404 status', async ({ request, page }) => {
    const res = await request.get('/no-such-page-here/');
    expect(res.status()).toBe(404);
    for (const w of NOTICE_WORDS) expect(textOf(await res.text())).not.toContain(w);
    await page.goto('/no-such-page-here/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('main#main').count()).toBe(1);
  });

  test('wp-block-library loads only on pages whose content has blocks', async ({ request }) => {
    const withBlocks = await (await request.get('/block-page/')).text();
    expect(withBlocks).toContain('wp-block-library');
    for (const p of ['/', '/contact/']) {
      expect(await (await request.get(p)).text(), p).not.toContain('wp-block-library');
    }
  });
});

test.describe('scripts and styles', () => {
  test('jQuery is registered but prints nowhere by default', async ({ request }) => {
    for (const p of ['/', '/contact/', '/block-page/']) {
      expect(await (await request.get(p)).text(), p).not.toMatch(/jquery/i);
    }
  });

  test('a script that depends on jQuery still prints, with jQuery', async ({ request }) => {
    const html = await (await request.get('/?cw_test_script=jquery')).text();
    expect(html).toMatch(/cw-test-dep\.js/);
    expect(html).toMatch(/jquery(\.min)?\.js/);
  });

  test('the front page has block content yet gets no block library or global styles; a block page gets both', async ({ request }) => {
    // The premise: the page set as the front page has block content.
    expect((await (await request.get('/?cw_test_front_blocks=1')).text()).trim()).toBe('1');
    const front = await (await request.get('/')).text();
    expect(front).not.toContain('wp-block-library');
    expect(front).not.toContain('global-styles');
    const block = await (await request.get('/block-page/')).text();
    expect(block).toContain('wp-block-library');
    expect(block).toContain('global-styles');
  });
});

test.describe('sanitizers', () => {
  const get = async (request, kind, v) => (await (await request.get('/', { params: { cw_test_sanitize: kind, v } })).text()).trim();
  test('cw_sanitize_phone keeps digits and one leading plus', async ({ request }) => {
    expect(await get(request, 'phone', '+1 (202) 246-3321')).toBe('+12022463321');
    expect(await get(request, 'phone', '++12022463321')).toBe('+12022463321');
  });
  test('cw_sanitize_cta_url allows sms and https and drops javascript', async ({ request }) => {
    expect(await get(request, 'url', 'javascript:alert(1)')).toBe('');
    expect(await get(request, 'url', 'sms:+12022463321')).toBe('sms:+12022463321');
    expect(await get(request, 'url', 'https://example.com/a')).toBe('https://example.com/a');
  });
});
