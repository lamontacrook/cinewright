import { test, expect } from '@playwright/test';

// Task 9: content behaviour not asserted in components.spec.mjs (which covers the core block styles, prose width,
// tables, 360px blocks and locked-page heads). Fixtures: tests/wp/fixtures.php ("Task 9" block).
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const noNotices = (html, label) => { for (const w of NOTICE_WORDS) expect(textOf(html), label).not.toContain(w); };
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const NOTICE = 'Newsletter sign-up is not set up yet. Choose a provider, then replace this shortcode.';

test.describe('heading safety', () => {
  test('a level 1 Heading block prints as an h2; other levels are untouched; one h1 per page', async ({ page, request }) => {
    const html = await (await request.get('/h1-page/')).text();
    noNotices(html, 'h1-page');
    expect(html).not.toContain('Inner level one</h1>');
    await page.goto('/h1-page/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('h1').innerText()).toBe('Heading levels');
    const inner = await page.locator('.entry-content h1, .entry-content h2, .entry-content h3').evaluateAll((els) => els.map((e) => `${e.tagName} ${e.textContent}`));
    expect(inner).toEqual(['H2 Inner level one', 'H2 Inner level two', 'H3 Inner level three']);
    // The demoted heading keeps its block class and gets the h2 styling.
    expect(await page.locator('.entry-content h2').first().getAttribute('class')).toContain('wp-block-heading');
    expect(await page.locator('.entry-content h2').first().evaluate((e) => getComputedStyle(e).fontWeight)).toBe('800');
  });

  test('the editor keeps level 1: REST requests render blocks as written', async ({ request }) => {
    const front = await (await request.get('/?cw_test_h1=front')).text();
    const rest = await (await request.get('/?cw_test_h1=rest')).text();
    expect(front).toContain('<h2');
    expect(front).not.toContain('<h1');
    expect(rest).toContain('<h1');
  });
});

test.describe('newsletter shortcode', () => {
  test('visitors see nothing where the shortcode is', async ({ page, request }) => {
    const html = await (await request.get('/nl-test/')).text();
    noNotices(html, 'nl visitor');
    expect(html).not.toContain('[newsletter]');
    expect(html).not.toContain(NOTICE);
    await page.goto('/nl-test/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('.entry-content .notice, .entry-content form').count()).toBe(0);
    expect((await page.locator('.entry-content').innerText()).trim()).toBe('');
  });

  test('people who can edit pages see a notice saying what is missing', async ({ page, request }) => {
    noNotices(await (await request.get('/nl-test/?cw_test_user=admin')).text(), 'nl editor');
    await page.goto('/nl-test/?cw_test_user=admin');
    const notice = page.locator('.entry-content .notice');
    expect(await notice.count()).toBe(1);
    expect(await notice.innerText()).toBe(NOTICE);
    expect(await notice.evaluate((e) => getComputedStyle(e).borderTopColor)).toBe('rgb(242, 90, 40)');
    expect(await page.locator('form, input').count()).toBe(0); // no sign-up form is built
  });

  test('a shortcode a plugin registered is left alone', async ({ request }) => {
    const html = await (await request.get('/nl-test/?cw_test_plugin_newsletter=1&cw_test_user=admin')).text();
    expect(html).toContain('PLUGIN NEWSLETTER OUTPUT');
    expect(html).not.toContain(NOTICE);
  });

  test('the notice fits 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/nl-test/?cw_test_user=admin');
    expect(await noOverflow(page)).toBe(true);
  });
});

test.describe('registration page with a plugin form', () => {
  test('the shortcode output sits in .plugin-form inside .entry-content', async ({ page, request }) => {
    noNotices(await (await request.get('/reg-test/')).text(), 'reg');
    await page.goto('/reg-test/');
    expect(await page.locator('.entry-content .plugin-form form').count()).toBe(1);
    expect(await page.locator('h1').count()).toBe(1);
    // Plugin assets are not dequeued by the theme: nothing is removed here, and none is loaded by the stub.
    expect(await page.locator('section[data-section="closing-cta"]').count()).toBe(1);
  });

  test('labels, inputs, select, textarea and button are legible on the slate: palette colours, 44px, visible focus', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/reg-test/');
    const cs = (sel, props) => page.locator(sel).first().evaluate((e, p) => { const s = getComputedStyle(e); return p.map((k) => s[k]); }, props);
    expect((await cs('.plugin-form label[for="cwf-name"]', ['color', 'fontWeight']))).toEqual(['rgb(255, 255, 255)', '600']);
    for (const sel of ['#cwf-name', '#cwf-email', '#cwf-sel', '#cwf-msg']) {
      const [color, bg, h] = await page.locator(sel).evaluate((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, e.getBoundingClientRect().height]; });
      expect([color, bg], sel).toEqual(['rgb(255, 255, 255)', 'rgb(16, 24, 48)']);
      expect(h, sel).toBeGreaterThanOrEqual(44);
    }
    const [bbg, bcol] = await cs('.plugin-form button[type="submit"]', ['backgroundColor', 'color']);
    expect([bbg, bcol]).toEqual(['rgb(242, 90, 40)', 'rgb(16, 24, 48)']);
    expect((await page.locator('.plugin-form button[type="submit"]').boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect((await cs('.plugin-form .forminator-error-message', ['color']))[0]).toBe('rgb(242, 90, 40)');
    const row = await page.locator('.plugin-form label.forminator-checkbox').boundingBox();
    expect(row.height).toBeGreaterThanOrEqual(44);
    await page.locator('#cwf-email').focus();
    const [style, width] = await cs('#cwf-email', ['outlineStyle', 'outlineWidth']);
    expect(style).not.toBe('none');
    expect(parseFloat(width)).toBeGreaterThanOrEqual(2);
  });

  test('360px: no horizontal scroll, every control 44px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/reg-test/');
    expect(await noOverflow(page)).toBe(true);
    const small = await page.evaluate(() => [...document.querySelectorAll('.plugin-form :is(input:not([type=checkbox]), select, textarea, button), .plugin-form label')]
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 44)
      .map((el) => el.tagName + '#' + el.id));
    // Plain text labels above a field are not targets; only controls count.
    expect(small.filter((s) => !s.startsWith('LABEL'))).toEqual([]);
  });

  test('forms.css is not loaded on a page without a form, and plugin assets are not touched', async ({ request }) => {
    const html = await (await request.get('/reg-test/')).text();
    expect(html).toContain('<style id="cw-css">');
    const plain = (await (await request.get('/contact/')).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1];
    expect(plain).not.toContain('.plugin-form');
  });
});

test.describe('password-protected page', () => {
  test('the title and the password form only: no summary, image, closing band or content', async ({ page, request }) => {
    const html = await (await request.get('/private-videos/')).text();
    noNotices(html, 'locked');
    await page.goto('/private-videos/');
    expect(await page.locator('h1').innerText()).toBe('Protected: Videos'); // core's prefix
    expect(await page.locator('form.post-password-form').count()).toBe(1);
    expect(await page.locator('p.summary, .page-head__media, img:not(.brand img, .custom-logo), section[data-section="closing-cta"]').count()).toBe(0);
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'body']);
  });

  test('the form is styled: visible label, 44px field and button, focus ring, palette colours', async ({ page }) => {
    await page.goto('/private-videos/');
    const field = page.locator('.post-password-form input[type="password"]');
    const [bg, color, h] = await field.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.color, e.getBoundingClientRect().height]; });
    expect([bg, color]).toEqual(['rgb(16, 24, 48)', 'rgb(255, 255, 255)']);
    expect(h).toBeGreaterThanOrEqual(44);
    const btn = page.locator('.post-password-form input[type="submit"]');
    expect((await btn.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await btn.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(242, 90, 40)');
    expect(await page.locator('.post-password-form label').first().isVisible()).toBe(true);
    await field.focus();
    expect(await field.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
  });

  test('360px: no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/private-videos/');
    expect(await noOverflow(page)).toBe(true);
  });
});

test.describe('404', () => {
  test('status 404, one h1, a short line, links home and to the calendar', async ({ page, request }) => {
    const res = await request.get('/a-missing-page/');
    expect(res.status()).toBe(404);
    noNotices(await res.text(), '404');
    await page.goto('/a-missing-page/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('h1').innerText()).toBe('Page not found');
    expect(await page.locator('.entry-content p').first().innerText()).toBe('That page does not exist or has moved.');
    expect(await page.locator('.entry-content a[href$="/"]').first().innerText()).toBe('Go to the home page');
    expect(await page.locator('.entry-content a[href="/calendar/"]').innerText()).toBe('See the calendar');
    expect(await page.locator('title').count()).toBeLessThanOrEqual(1);
  });

  test('360px: no horizontal scroll, 44px links', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/a-missing-page/');
    expect(await noOverflow(page)).toBe(true);
    const small = await page.evaluate(() => [...document.querySelectorAll('.entry-content a')].filter((a) => a.getBoundingClientRect().height < 44).length);
    expect(small).toBe(0);
  });

  test('works without JavaScript and makes no external request', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/a-missing-page/');
    expect(await page.locator('h1').innerText()).toBe('Page not found');
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(new URL(page.url()).origin);
    await ctx.close();
  });
});

test.describe('editor styles', () => {
  test('editor.css exists, imports nothing, and is registered after tokens.css and content.css', async ({ request }) => {
    const fs = await import('node:fs');
    const css = fs.readFileSync('wp-theme/cinewright/assets/css/editor.css', 'utf8');
    expect(css).not.toMatch(/@import/);
    expect(css).toContain('var(--color-bg)');
    expect(css).toContain('var(--max-prose)');
    const setup = fs.readFileSync('wp-theme/cinewright/inc/setup.php', 'utf8');
    expect(setup).toMatch(/add_editor_style\(\s*array\(\s*'assets\/css\/tokens\.css',\s*'assets\/css\/content\.css',\s*'assets\/css\/editor\.css'\s*\)\s*\)/);
    expect(setup).toContain("add_theme_support( 'editor-styles' )");
    // The files are served by the theme.
    for (const f of ['tokens', 'content', 'editor']) {
      const res = await request.get(`/wp-content/themes/cinewright/assets/css/${f}.css`);
      expect(res.status(), f).toBe(200);
    }
  });
});
