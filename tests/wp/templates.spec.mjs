import { test, expect } from '@playwright/test';

// Task 9: calendar, production, single post, archives, search. Fixtures: tests/wp/fixtures.php ("Task 9" block).
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const noNotices = (html, label) => { for (const w of NOTICE_WORDS) expect(textOf(html), label).not.toContain(w); };
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const slugs = async (request, status, extra = '') => (await request.get(`/?cw_test_workshops=${status}${extra}`)).json();
const cardSlugs = (page) => page.locator('li.workshop-card h3 a').evaluateAll((els) => els.map((a) => new URL(a.href).pathname.replace(/\//g, '')));
const headings = (page) => page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => Number(h.tagName[1])));
const noSkips = (levels) => levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1);
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll('main :is(a, button, input:not([type=hidden]), select, textarea, summary)')]
  .filter((el) => el.getClientRects().length && !el.closest('.screen-reader-text'))
  .map((el) => [el, el.getBoundingClientRect()])
  .filter(([, r]) => r.height < 44)
  .map(([el, r]) => `${el.tagName} "${(el.textContent || el.name || '').trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`));

test.describe('calendar template', () => {
  test('lists upcoming and past workshops as workshop cards, from cw_get_workshops()', async ({ page, request }) => {
    noNotices(await (await request.get('/cal-test/')).text(), 'cal-test');
    const up = await slugs(request, 'upcoming');
    const past = await slugs(request, 'past');
    expect(up.length).toBeGreaterThan(0);
    expect(past.length).toBeGreaterThan(0);
    await page.goto('/cal-test/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('h1').innerText()).toBe('Calendar test');
    expect(await page.locator('section[data-section="upcoming-workshops"] > .wrap > h2').innerText()).toBe('Upcoming');
    expect(await page.locator('section[data-section="past-workshops"] > .wrap > h2').innerText()).toBe('Past');
    const upSlugs = await page.locator('[data-section="upcoming-workshops"] li.workshop-card h3 a').evaluateAll((els) => els.map((a) => new URL(a.href).pathname.replace(/\//g, '')));
    const pastSlugs = await page.locator('[data-section="past-workshops"] li.workshop-card h3 a').evaluateAll((els) => els.map((a) => new URL(a.href).pathname.replace(/\//g, '')));
    expect(upSlugs).toEqual(up);
    expect([...pastSlugs].sort()).toEqual([...past].sort());
    // Past: newest first.
    expect(pastSlugs.indexOf('ws-past-full')).toBeLessThan(pastSlugs.indexOf('ws-past'));
    expect(pastSlugs.indexOf('ws-past')).toBeLessThan(pastSlugs.indexOf('ws-expired'));
    // Cards sit in ul.workshop-list; only past ones carry the label.
    expect(await page.locator('[data-section="upcoming-workshops"] ul.workshop-list').count()).toBe(1);
    expect(await page.locator('[data-section="upcoming-workshops"] .label-past').count()).toBe(0);
    expect(await page.locator('[data-section="past-workshops"] li.workshop-card .label-past').count()).toBe(past.length);
    expect(await page.locator('li.workshop-card').first().evaluate((e) => getComputedStyle(e).display)).toBe('grid');
    expect(noSkips(await headings(page))).toBe(true);
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'upcoming-workshops', 'past-workshops']);
  });

  test('nothing upcoming: the captured wording and the call to action, never an empty list', async ({ page, request }) => {
    const html = await (await request.get('/cal-test/?cw_test_cal=upcoming-empty')).text();
    noNotices(html, 'cal empty');
    await page.goto('/cal-test/?cw_test_cal=upcoming-empty');
    const block = page.locator('section[data-section="upcoming-workshops"]');
    await expect(block).toHaveAttribute('data-state', 'empty');
    expect(await block.locator('h2').innerText()).toBe('Upcoming');
    expect(await block.locator('p[data-section="upcoming-empty"]').innerText()).toBe('No workshops are listed yet.');
    expect(await block.locator('ul, li').count()).toBe(0);
    expect(await block.locator('.cw-cta a').count()).toBe(2);
    expect(await page.locator('section[data-section="past-workshops"] li.workshop-card').count()).toBeGreaterThan(0);
  });

  test('no workshops at all: only the Upcoming empty state, no Past block', async ({ page }) => {
    await page.goto('/cal-test/?cw_test_cal=all-empty');
    expect(await page.locator('section[data-section="upcoming-workshops"][data-state="empty"]').count()).toBe(1);
    expect(await page.locator('[data-section="past-workshops"], ul.workshop-list, li.workshop-card').count()).toBe(0);
    expect(await page.locator('h1').count()).toBe(1);
  });

  test("the page's own content comes before the lists when it has any", async ({ page }) => {
    await page.goto('/cal-intro/');
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'body', 'upcoming-workshops', 'past-workshops']);
    expect(await page.locator('section[data-section="body"] .entry-content').innerText()).toContain('Calendar intro text.');
    await page.goto('/cal-test/');
    expect(await page.locator('section[data-section="body"]').count()).toBe(0);
  });

  test('360px: no horizontal scroll, 44px targets, no external request, readable without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/cal-test/');
    expect(await noOverflow(page)).toBe(true);
    expect(await smallTargets(page)).toEqual([]);
    expect(await page.locator('li.workshop-card').count()).toBeGreaterThan(1);
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(new URL(page.url()).origin);
    await ctx.close();
  });

  test('the calendar page loads workshop.css but not cards.css, and stays within the CSS budget', async ({ request }) => {
    const css = (await (await request.get('/cal-test/')).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1];
    expect(css).toContain('.workshop-card');
    expect(css).not.toContain('.post-card');
    expect(Buffer.byteLength(css, 'utf8')).toBeLessThanOrEqual(24576);
  });
});

test.describe('production template', () => {
  test('a featured image gives the split head with a poster; facts stay ordinary content', async ({ page, request }) => {
    noNotices(await (await request.get('/prod-test/')).text(), 'prod-test');
    await page.goto('/prod-test/');
    expect(await page.locator('h1').count()).toBe(1);
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--split/);
    expect(await page.locator('section.page-head figure.page-head__poster img').count()).toBe(1);
    expect(await page.locator('section[data-section="body"] > .wrap > .entry-content').innerText()).toContain('Shown at a test festival.');
    expect(await page.locator('section[data-section="closing-cta"]').count()).toBe(1);
    expect(await page.locator('dl.facts, .ph').count()).toBe(0);
    const order = await page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'body', 'closing-cta']);
    expect(noSkips(await headings(page))).toBe(true);
  });

  test('without an image the head is the type variant', async ({ page }) => {
    await page.goto('/prod-plain/');
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--type/);
    expect(await page.locator('.page-head__poster, .page-head__media').count()).toBe(0);
  });

  test('desktop split: the poster sits beside the title; 360px has no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/prod-test/');
    const [t, p] = await Promise.all([page.locator('h1').boundingBox(), page.locator('.page-head__poster').boundingBox()]);
    expect(p.x).toBeGreaterThan(t.x + t.width - 1);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/prod-test/');
    expect(await noOverflow(page)).toBe(true);
    expect(await smallTargets(page)).toEqual([]);
  });
});

test.describe('single post', () => {
  test('eyebrow with date and category, featured image as the media head, content, closing band', async ({ page, request }) => {
    noNotices(await (await request.get('/tpl-post-a/')).text(), 'tpl-post-a');
    await page.goto('/tpl-post-a/');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('h1').innerText()).toBe('Template post A');
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--media/);
    expect(await page.locator('section.page-head p.eyebrow').innerText()).toBe('January 10, 2024 · Test notes');
    expect(await page.locator('section[data-section="body"] .entry-content').innerText()).toContain('Body of post A.');
    expect(await page.locator('section[data-section="closing-cta"]').count()).toBe(1);
  });

  test('without an image the head is the type variant', async ({ page }) => {
    await page.goto('/tpl-post-b/');
    await expect(page.locator('section.page-head')).toHaveClass(/page-head--type/);
  });

  test('previous and next links use the captured wording and only exist when there is a neighbour', async ({ page }) => {
    await page.goto('/tpl-post-b/');
    const nav = page.locator('nav.post-nav');
    expect(await nav.getAttribute('aria-label')).toBe('Post navigation');
    expect(await nav.locator('a[rel="prev"] .post-nav__label').innerText()).toBe('Previous');
    expect(await nav.locator('a[rel="prev"]').getAttribute('href')).toMatch(/\/tpl-post-a\/$/);
    expect(await nav.locator('a[rel="next"] .post-nav__label').innerText()).toBe('Next');
    expect(await nav.locator('a[rel="next"]').getAttribute('href')).toMatch(/\/tpl-post-c\/$/);
    await page.goto('/tpl-post-a/');
    expect(await page.locator('nav.post-nav a[rel="prev"]').count()).toBe(0);
    expect(await page.locator('nav.post-nav a[rel="next"]').count()).toBe(1);
    const order = await page.locator('main > section, main > nav').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
    expect(order).toEqual(['page-head', 'body', 'post-nav', 'closing-cta']);
  });

  test('360px: no horizontal scroll, 44px targets, no external request', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/tpl-post-b/');
    expect(await noOverflow(page)).toBe(true);
    expect(await smallTargets(page)).toEqual([]);
    for (const u of urls) if (!/^(data|blob):/.test(u)) expect(new URL(u).origin, u).toBe(new URL(page.url()).origin);
    expect(noSkips(await headings(page))).toBe(true);
  });
});

test.describe('archives', () => {
  test('category: name as the title, the description as the summary, post cards', async ({ page, request }) => {
    noNotices(await (await request.get('/category/tpl-notes/')).text(), 'category');
    await page.goto('/category/tpl-notes/');
    expect(await page.locator('h1').innerText()).toBe('Test notes');
    expect(await page.locator('p.summary').innerText()).toBe('Notes from the field.');
    expect(await page.locator('.post-list article.post-card').count()).toBe(3);
    expect(await page.locator('nav.pagination').count()).toBe(0);
    expect(await page.locator('form').count()).toBe(0);
    expect(noSkips(await headings(page))).toBe(true);
  });

  test('a category without a description has no summary; an empty one shows the empty state', async ({ page }) => {
    await page.goto('/category/buenos-aires/');
    expect(await page.locator('p.summary').count()).toBe(0);
    await page.goto('/category/tpl-empty/');
    expect(await page.locator('h1').innerText()).toBe('Test empty');
    expect(await page.locator('section[data-section="empty-state"] h2').innerText()).toBe('Nothing posted here yet.');
    expect(await page.locator('article.post-card').count()).toBe(0);
  });

  test('tag, date and author archives', async ({ page }) => {
    await page.goto('/tag/tpl-tag/');
    expect(await page.locator('h1').innerText()).toBe('tpl-tag');
    expect(await page.locator('article.post-card h2 a').allInnerTexts()).toEqual(['Template post B']);
    await page.goto('/2024/02/');
    expect(await page.locator('h1').innerText()).toBe('February 2024');
    expect(await page.locator('article.post-card h2 a').allInnerTexts()).toEqual(['Template post B']);
    await page.goto('/?author=1');
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('article.post-card').count()).toBeGreaterThanOrEqual(3);
  });

  test('a paged archive shows pagination', async ({ page }) => {
    await page.goto('/category/tpl-notes/?cw_test_ppp=1');
    expect(await page.locator('article.post-card').count()).toBe(1);
    expect(await page.locator('nav.pagination [aria-current="page"]').count()).toBe(1);
    expect(await page.locator('nav.pagination a.next').count()).toBe(1);
  });

  test('the blog and the archive share one post list; 360px is clean', async ({ page, request }) => {
    const archive = await (await request.get('/category/tpl-notes/')).text();
    expect(archive).toContain('data-section="post-list"');
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/category/tpl-notes/');
    expect(await noOverflow(page)).toBe(true);
    expect(await smallTargets(page)).toEqual([]);
  });
});

test.describe('search', () => {
  test('results include posts and pages, with the query as the summary and one search form', async ({ page, request }) => {
    noNotices(await (await request.get('/?s=zebraquartz')).text(), 'search');
    await page.goto('/?s=zebraquartz');
    expect(await page.locator('h1').innerText()).toBe('Search');
    expect(await page.locator('p.summary').innerText()).toBe('zebraquartz');
    const titles = await page.locator('article.post-card h2 a').allInnerTexts();
    expect(titles.sort()).toEqual(['Search page', 'Template post B']);
    const form = page.locator('main form[role="search"]');
    expect(await form.count()).toBe(1);
    expect(await form.locator('label').innerText()).toBe('Search');
    expect(await form.locator('input[type="search"]').inputValue()).toBe('zebraquartz');
    const forId = await form.locator('label').getAttribute('for');
    expect(await form.locator(`input#${forId}`).count()).toBe(1);
    expect(await form.locator('button[type="submit"]').innerText()).toBe('Search');
    expect(await page.locator('section[data-section="empty-state"]').count()).toBe(0);
  });

  test('controls are 44px, the label is visible and focus is visible', async ({ page }) => {
    await page.goto('/?s=zebraquartz');
    expect(await smallTargets(page)).toEqual([]);
    expect(await page.locator('.search-form label').isVisible()).toBe(true);
    await page.locator('.search-form input').focus();
    expect(await page.locator('.search-form input').evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
  });

  test('no results: the empty state holds the search form', async ({ page, request }) => {
    noNotices(await (await request.get('/?s=zzzqqqnothing')).text(), 'search empty');
    await page.goto('/?s=zzzqqqnothing');
    expect(await page.locator('h1').count()).toBe(1);
    const empty = page.locator('section[data-section="empty-state"]');
    expect(await empty.locator('h2').count()).toBe(1);
    expect(await empty.locator('h2').innerText()).toBe('Nothing matched your search.');
    expect(await empty.innerText()).not.toContain('Nothing posted here yet.');
    expect(await empty.locator('form[role="search"]').count()).toBe(1);
    expect(await page.locator('main form[role="search"]').count()).toBe(1);
    expect(await page.locator('article.post-card').count()).toBe(0);
    expect(await smallTargets(page)).toEqual([]);
  });

  test('a search form submits to the home URL with s', async ({ page }) => {
    await page.goto('/?s=zzzqqqnothing');
    await page.locator('.search-form input').fill('zebraquartz');
    await Promise.all([page.waitForURL(/\?s=zebraquartz/), page.locator('.search-form button').click()]);
    expect(await page.locator('article.post-card').count()).toBe(2);
  });

  test('a script in the query is escaped', async ({ request }) => {
    const html = await (await request.get('/?s=' + encodeURIComponent('<script>alert(1)</script>'))).text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  test('360px: no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/?s=zebraquartz');
    expect(await noOverflow(page)).toBe(true);
  });
});

test.describe('protected posts', () => {
  test('search never finds a locked post by its body, and never lists it', async ({ page, request }) => {
    await page.goto('/?s=quokkaprotect');
    expect(await page.locator('article.post-card').count()).toBe(0);
    expect(await page.locator('section[data-section="empty-state"]').count()).toBe(1);
    const html = await (await request.get('/?s=quokkaprotect')).text();
    expect(html).not.toContain('Locked template post');
  });

  test('a locked post in a list shows its title but no excerpt', async ({ page }) => {
    await page.goto('/category/uncategorized/');
    const card = page.locator('article.post-card', { hasText: 'Locked template post' });
    expect(await card.count()).toBe(1);
    expect(await card.locator('.post-card__excerpt').count()).toBe(0);
    expect(await card.innerText()).not.toContain('quokka');
  });

  test('the default category is left out of the eyebrow', async ({ page }) => {
    await page.goto('/tpl-post-default/');
    expect(await page.locator('p.eyebrow').innerText()).toBe('January 1, 2025');
  });

  test('a locked calendar and a locked workshop show the form and the closing band', async ({ page }) => {
    for (const p of ['/cal-locked/', '/ws-protected-full/']) {
      await page.goto(p);
      expect(await page.locator('form.post-password-form').count(), p).toBe(1);
      expect(await page.locator('section[data-section="upcoming-workshops"], .workshop-card').count(), p).toBe(0);
    }
  });
});

test.describe('inline CSS budget (bytes)', () => {
  const css = async (request, p) => (await (await request.get(p)).text()).match(/<style id="cw-css">([\s\S]*?)<\/style>/)[1];
  for (const p of ['/cal-test/', '/prod-test/', '/tpl-post-a/', '/category/tpl-notes/', '/?s=zebraquartz', '/?s=zzzqqqnothing', '/no-such-page-here/', '/nl-test/?cw_test_user=admin', '/reg-test/', '/private-videos/', '/ws-protected-full/', '/cal-locked/', '/']) {
    test(`at most 24,576 on ${p}`, async ({ request }) => {
      const bytes = Buffer.byteLength(await css(request, p), 'utf8');
      console.log(`inline css ${p}: ${bytes}`);
      expect(bytes).toBeLessThanOrEqual(24576);
    });
  }

  test('forms.css loads only when the request has a form', async ({ request }) => {
    const has = async (p) => (await css(request, p)).includes('.search-form');
    expect(await has('/reg-test/')).toBe(true);
    expect(await has('/private-videos/')).toBe(true);
    expect(await has('/?s=zebraquartz')).toBe(true);
    expect(await has('/nl-test/?cw_test_user=admin')).toBe(true);
    expect(await has('/nl-test/')).toBe(false);
    expect(await has('/tpl-post-a/')).toBe(false);
    expect(await has('/cal-test/')).toBe(false);
    expect(await has('/form-block/')).toBe(true); // a Forminator block comment
    // A locked page loads content and forms only.
    for (const p of ['/ws-protected-full/', '/cal-locked/']) {
      const c = await css(request, p);
      expect(c, p).toContain('.search-form');
      expect(c, p).not.toContain('.workshop-card');
      expect(c, p).not.toContain('.video-facade');
    }
    // The post navigation CSS is for single posts only.
    const hasNav = async (p) => (await css(request, p)).includes('.post-nav');
    expect(await hasNav('/tpl-post-a/')).toBe(true);
    expect(await hasNav('/blocks/')).toBe(false);
    expect(await has('/')).toBe(false);
  });
});
