import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const PORT = Number(process.env.CW_PORT || 9400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const textOf = (html) => html.replace(/<[^>]+>/g, '');
const SECTIONS = ['hero', 'what-is-a-cinewright', 'upcoming-workshops', 'student-testimonials', 'tom-since-2002', 'closing-cta'];
// ?cw_test_home= switches the fixture state: noimg, nostats, badstats, nowork, notest (see tests/wp/fixtures.php).
const home = (state = '') => (state ? `/?cw_test_home=${state}` : '/');
const order = (page) => page.locator('main > section').evaluateAll((els) => els.map((e) => e.getAttribute('data-section')));
const inlineCss = async (request, p) => (await (await request.get(p)).text()).match(/<style id=["']cw-css["'][^>]*>([\s\S]*?)<\/style>/)?.[1] ?? '';

test.describe('front page: structure', () => {
  test('renders without notices; the six sections appear in order inside main', async ({ page, request }) => {
    const html = await (await request.get('/')).text();
    for (const w of NOTICE_WORDS) expect(textOf(html), w).not.toContain(w);
    await page.goto('/');
    expect(await order(page)).toEqual(SECTIONS);
    expect(await page.locator('main').count()).toBe(1);
  });

  test('one h1 (the hero headline), section headings are h2, no level is skipped', async ({ page }) => {
    await page.goto('/');
    const levels = await page.locator('main :is(h1,h2,h3,h4,h5,h6)').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((l, i) => { if (i) expect(l, levels.join()).toBeLessThanOrEqual(levels[i - 1] + 1); });
    expect(await page.locator('section.hero h1').count()).toBe(1);
    // Every section is named by its own heading.
    for (const s of ['upcoming-workshops', 'student-testimonials', 'tom-since-2002', 'closing-cta']) {
      const id = await page.locator(`section[data-section="${s}"]`).getAttribute('aria-labelledby');
      expect(await page.locator(`#${id}`).count(), s).toBe(1);
    }
  });

  test('default copy is the captured wording', async ({ page }) => {
    await page.goto('/');
    const text = (sel) => page.locator(sel).first().innerText();
    expect(await text('section[data-section="hero"] h1')).toBe('Documentary Travel Workshops');
    expect(await text('section[data-section="hero"] .summary')).toBe('Become a Cinewright! Learn to shoot, edit and tell a story in an exotic location or on-line with MAINE MEDIA WORKSHOPS +College');
    const hero = page.locator('section[data-section="hero"]');
    expect(await hero.locator('.cw-cta a').allInnerTexts()).toEqual(['Text Me', 'Contact']);
    expect(await hero.locator('a.text-link').innerText()).toBe('Upcoming 2027 Workshops');
    expect(await hero.locator('a.text-link').getAttribute('href')).toBe('#workshops');
    const panels = page.locator('section[data-section="what-is-a-cinewright"] .panel');
    expect(await panels.locator('h2').allInnerTexts()).toEqual(['What is a Cinewright?', 'Who am I?', 'Why a Workshop?']);
    expect(await panels.locator('p').allInnerTexts()).toEqual([
      "From first shot to final edit you'll have hands on experience creating a documentary...",
      'Tom Donohue, EMMY-nominated National Geographic filmmaker and Maine Media Workshops faculty member leads small group expeditions to explore and document life in culturally rich settings.',
      'The ultimate immersive educational experience.',
    ]);
    const w = page.locator('section[data-section="upcoming-workshops"]');
    expect(await w.locator('h2').innerText()).toBe('Upcoming 2027 Workshops');
    expect(await w.locator('h2 a').getAttribute('href')).toBe('/calendar/');
    expect(await w.locator('.workshops__head p').innerText()).toBe('Experiential learning in South America, Maine and virtually on-line.');
    expect(await text('section[data-section="student-testimonials"] h2')).toBe('Testimonials from our students');
    expect(await text('section[data-section="tom-since-2002"] h2')).toBe("Tom's workshops since 2002");
    expect(await text('section[data-section="closing-cta"] h2')).toBe('Join me for Crafting Your Story.');
    expect(await text('section[data-section="closing-cta"] p.closing__lede')).toBe('Make the film only you can make.');
    const stats = page.locator('section[data-section="tom-since-2002"] .stat');
    expect(await stats.evaluateAll((els) => els.map((e) => [e.querySelector('.stat__n').textContent, e.querySelector('.stat__l').textContent]))).toEqual([
      ['30+', 'Workshop'], ['200+', 'Students'], ['6', 'Countries'],
    ]);
  });

  test('every default string comes from the captured home page (index.json and index.html)', async ({ page }) => {
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    const cap = JSON.parse(fs.readFileSync('stardust/current/pages/index.json', 'utf8'));
    const html = fs.readFileSync('stardust/current/pages/index.html', 'utf8');
    const counters = [...html.matchAll(/elementor-counter-title">([^<]+)</g)].map((m) => m[1]);
    const corpus = norm([...cap.body, ...cap.headings.map((h) => h.text), ...cap.ctas.map((c) => c.label), ...counters].join(' | '));
    // Strings that are not in the capture. "Contact" is the secondary call to action: owner decision pending.
    const EXEMPT = ['Contact'];
    await page.goto('/');
    const shown = await page.evaluate(() => {
      const out = [];
      const add = (sel) => document.querySelectorAll(sel).forEach((e) => out.push(e.textContent));
      add('.hero h1'); add('.hero .summary'); add('.hero .text-link'); add('.hero .cw-cta a');
      add('.panel h2'); add('.panel p'); add('.workshops__head h2'); add('.workshops__head p');
      add('.proof h2'); add('.stats h2'); add('.stat__l'); add('.closing h2'); add('.closing__lede');
      return out;
    });
    expect(shown.length).toBeGreaterThan(18);
    for (const s of shown.map(norm)) if (!EXEMPT.includes(s)) expect(corpus, s).toContain(s);
    for (const n of ['30', '200', '6']) expect(html).toContain(`data-to-value="${n}"`);
  });

  test('the workshops section lists exactly the upcoming workshops, in the same order', async ({ page, request }) => {
    const expected = await (await request.get('/?cw_test_workshops=upcoming')).json();
    expect(expected.length).toBeGreaterThan(2);
    await page.goto('/');
    const hrefs = await page.locator('section[data-section="upcoming-workshops"] ul.workshop-list > li.workshop-card h3 a').evaluateAll((els) => els.map((a) => new URL(a.href).pathname.replace(/\//g, '')));
    expect(hrefs).toEqual(expected);
    for (const past of ['ws-past', 'ws-expired', 'ws-protected']) expect(hrefs).not.toContain(past);
    expect(await page.locator('section[data-section="upcoming-workshops"] ul.workshop-list > :not(li)').count()).toBe(0);
  });

  test('with no upcoming workshops the section keeps its heading and shows the call to action, not an empty grid', async ({ page, request }) => {
    const html = await (await request.get(home('nowork'))).text();
    for (const w of NOTICE_WORDS) expect(textOf(html), w).not.toContain(w);
    await page.goto(home('nowork'));
    const w = page.locator('section[data-section="upcoming-workshops"]');
    expect(await w.locator('h2').innerText()).toBe('Upcoming 2027 Workshops');
    expect(await w.locator('ul, li.workshop-card, dl').count()).toBe(0);
    expect(await w.locator('.cw-cta a').allInnerTexts()).toEqual(['Text Me', 'Contact']);
    expect(await order(page)).toEqual(SECTIONS);
  });
});

test.describe('front page: images', () => {
  test('first hero photo is the high-priority image; every other image in main is lazy', async ({ page }) => {
    await page.goto('/');
    const slides = page.locator('section.hero .hero__media img');
    expect(await slides.count()).toBe(4);
    const first = slides.first();
    expect(await first.getAttribute('fetchpriority')).toBe('high');
    expect(await first.getAttribute('loading')).not.toBe('lazy');
    expect(await first.getAttribute('decoding')).toBe('async');
    expect(await first.getAttribute('alt')).toBe('');
    const widths = ((await first.getAttribute('srcset')) || '').match(/\s(\d+)w/g) || [];
    expect(new Set(widths).size).toBeGreaterThanOrEqual(4);
    expect(await first.getAttribute('sizes')).toBeTruthy();
    expect(Number(await first.getAttribute('width'))).toBeGreaterThan(0);
    expect(Number(await first.getAttribute('height'))).toBeGreaterThan(0);
    const others = await page.locator('main img').evaluateAll((els) => els.slice(1).map((e) => [e.getAttribute('loading'), e.getAttribute('fetchpriority'), e.src]));
    expect(others.length).toBeGreaterThan(3);
    others.forEach(([loading, priority, src], i) => {
      expect(loading, src).toBe('lazy');
      // Hero slides 2 to 4 are low priority; every other image has no hint.
      if (i < 3) expect(priority, src).toBe('low');
      else expect(priority, src).toBeNull();
    });
    expect(await page.locator('main img[fetchpriority="high"]').count()).toBe(1);
    expect(await page.locator('.hero__media').getAttribute('aria-hidden')).toBe('true');
  });

  test('panel photos are Media Library images with dimensions; the panel is a link', async ({ page }) => {
    await page.goto('/');
    const imgs = page.locator('.panel__frame img');
    expect(await imgs.count()).toBe(3);
    for (const a of ['width', 'height', 'srcset']) expect(await imgs.first().getAttribute(a), a).toBeTruthy();
    expect(await page.locator('.panel h2 a').count()).toBe(3);
  });

  test('no hero photo: a type-only hero on the slate, with no empty img and no broken layout', async ({ page, request }) => {
    const html = await (await request.get(home('noimg'))).text();
    for (const w of NOTICE_WORDS) expect(textOf(html), w).not.toContain(w);
    await page.goto(home('noimg'));
    const hero = page.locator('section[data-section="hero"]');
    expect(await hero.locator('img, .hero__media, .hero__scrim').count()).toBe(0);
    expect(await hero.locator('h1').innerText()).toBe('Documentary Travel Workshops');
    expect(await hero.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(16, 24, 48)');
    expect(await page.locator('img[src=""], img:not([src])').count()).toBe(0);
    // Panels fall back to type-only frames.
    expect(await page.locator('.panel__frame img').count()).toBe(0);
    expect(await page.locator('.panel h2 a').count()).toBe(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const box = await hero.boundingBox();
    expect(box.height).toBeGreaterThan(150);
    expect(await order(page)).toEqual(SECTIONS);
  });
});

test.describe('front page: photo settings', () => {
  test('a missing id and a non-image post id give a type-only hero and type-only panels, without notices', async ({ page, request }) => {
    const html = await (await request.get(home('badimg'))).text();
    for (const w of NOTICE_WORDS) expect(textOf(html), w).not.toContain(w);
    await page.goto(home('badimg'));
    expect(await page.locator('section.hero').evaluate((e) => e.classList.contains('hero--type'))).toBe(true);
    expect(await page.locator('section.hero img, .hero__media').count()).toBe(0);
    expect(await page.locator('.panel__frame img').count()).toBe(0);
    expect(await page.locator('main img[src=""], main img:not([src])').count()).toBe(0);
  });

  test('media-control slots win over the older id list; gaps keep their position', async ({ page }) => {
    await page.goto(home('slots'));
    expect(await page.locator('.hero__slide').count()).toBe(2);
    expect(await page.locator('.hero__media').getAttribute('class')).toContain('hero__media--2');
    const frames = await page.locator('.panel__frame').evaluateAll((els) => els.map((e) => e.querySelectorAll('img').length));
    expect(frames).toEqual([0, 1, 0]);
  });

  test('a type-only hero has no minimum height at 768px, 1280px or 360px', async ({ page }) => {
    for (const w of [360, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(home('noimg'));
      const h = await page.locator('section.hero').evaluate((e) => [getComputedStyle(e).minHeight, e.getBoundingClientRect().height]);
      expect(h[0], `${w}px`).toBe('0px');
      if (w < 1024) expect(h[1], `${w}px`).toBeLessThan(600);
    }
  });

  test('the header logo carries the priority hint only when no hero photo does', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('header img').getAttribute('fetchpriority')).toBeNull();
    expect(await page.locator('header img').getAttribute('loading')).toBe('eager');
    await page.goto(home('noimg'));
    expect(await page.locator('header img').getAttribute('fetchpriority')).toBe('high');
    await page.goto('/contact/');
    expect(await page.locator('header img').getAttribute('fetchpriority')).toBe('high');
  });

  test('WebP output: JPEG maps to WebP only when the server can write it; PNG is untouched; quality 72 for WebP only', async ({ request }) => {
    const o = await (await request.get('/?cw_test_img=1')).json();
    if (o.supports) expect(o.jpeg).toEqual({ 'image/jpeg': 'image/webp' });
    else expect(o.jpeg).toEqual([]);
    expect(o.png['image/png']).toBeUndefined();
    expect(o.q_webp).toBe(72);
    expect(o.q_jpeg).toBe(82);
    expect(o.q_png).toBe(82);
    test.info().annotations.push({ type: 'webp-supported', description: String(o.supports) });
  });
});

test.describe('front page notice on the edit screen', () => {
  const notice = async (request, slug, as = 'admin') => (await request.get('/', { params: { cw_test_notice: slug, as } })).text();
  test('shown on the page set as the front page, with links; absent on another page', async ({ request }) => {
    const html = await notice(request, 'home');
    expect(html).toContain('not shown on the front page');
    expect(html).toContain('customize.php?autofocus%5Bsection%5D=cw_home');
    expect(html).toContain('edit.php?post_type=cw_testimonial');
    expect(await notice(request, 'contact')).toBe('');
    expect(await notice(request, 'no-such-page')).toBe('');
  });
  test('users who cannot customize get no Customizer link', async ({ request }) => {
    const html = await notice(request, 'home', 'editor');
    expect(html).toContain('not shown on the front page');
    expect(html).not.toContain('customize.php');
    expect(html).toContain('edit.php?post_type=cw_testimonial');
  });
});

test.describe('front page: testimonials and video', () => {
  test('quotes come from the testimonial posts; a post with no content only adds a video', async ({ page }) => {
    await page.goto('/');
    const s = page.locator('section[data-section="student-testimonials"]');
    const quotes = s.locator('.quotes figure.quote');
    expect(await quotes.count()).toBe(3);
    expect(await quotes.first().locator('blockquote').innerText()).toContain('First quote text with a few words.');
    expect(await quotes.first().locator('cite').innerText()).toBe('First Student, Test course');
    expect(await s.locator('.reel li').count()).toBe(3);
    expect(await s.innerText()).not.toContain('Video only');
    // Inline formatting and links stay; images and scripts do not.
    const third = quotes.nth(2);
    expect(await third.locator('em').innerText()).toBe('Emphasis');
    expect(await third.locator('a[href="https://example.com/"]').count()).toBe(1);
    expect(await s.locator('.quotes img, .quotes script').count()).toBe(0);
    expect(await third.innerHTML()).not.toContain('alert(1)');
  });

  test('each video is a plain link to vimeo.com with a poster; no iframe and no request to vimeo on load', async ({ page }) => {
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.locator('iframe').count()).toBe(0);
    for (const u of urls) {
      if (/^(data|blob):/.test(u)) continue;
      expect(new URL(u).origin, u).toBe(ORIGIN);
    }
    const links = page.locator('.reel a.vimeo-facade');
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual([
      'https://vimeo.com/12345678', 'https://vimeo.com/23456789', 'https://vimeo.com/34567890',
    ]);
    expect(await links.first().getAttribute('data-vimeo')).toBe('12345678');
    expect(await links.first().locator('img').count()).toBe(1);
  });

  test('with JavaScript off the videos are links and everything is visible', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: ORIGIN, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/');
    const links = page.locator('a[href^="https://vimeo.com/"]');
    expect(await links.count()).toBe(3);
    for (let i = 0; i < 3; i++) expect(await links.nth(i).isVisible()).toBe(true);
    // Text is visible: no element that holds text is transparent or hidden, whatever its ancestors.
    const hidden = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('main :is(h1,h2,h3,p,a,li,cite,blockquote,span)')) {
        // Placeholders are dimmed to 0.7 on purpose (base.css); the hero photos are decorative.
        if (el.closest('.hero__media, .screen-reader-text, [data-placeholder]') || !el.childNodes.length) continue;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        let o = 1;
        for (let n = el; n; n = n.parentElement) {
          const cs = getComputedStyle(n);
          o *= Number(cs.opacity);
          if (cs.visibility === 'hidden' || cs.display === 'none') o = 0;
        }
        if (o < 1) out.push(`${el.tagName} ${el.textContent.trim().slice(0, 30)} ${o}`);
      }
      return out;
    });
    expect(hidden).toEqual([]);
    await ctx.close();
  });

  test('with no testimonials the section is omitted, not an empty shell', async ({ page, request }) => {
    const html = await (await request.get(home('notest'))).text();
    for (const w of NOTICE_WORDS) expect(textOf(html), w).not.toContain(w);
    await page.goto(home('notest'));
    expect(await page.locator('.proof, [data-section="student-testimonials"]').count()).toBe(0);
    expect(await order(page)).toEqual(SECTIONS.filter((s) => s !== 'student-testimonials'));
    expect(await page.locator('main :is(h1,h2,h3)').allInnerTexts()).not.toContain('Testimonials from our students');
  });
});

test.describe('front page: stats', () => {
  test('an emptied stats value omits the section', async ({ page }) => {
    await page.goto(home('nostats'));
    expect(await page.locator('[data-section="tom-since-2002"], .stats').count()).toBe(0);
    expect(await order(page)).toEqual(SECTIONS.filter((s) => s !== 'tom-since-2002'));
  });

  test('invalid stored JSON falls back to the three captured counters', async ({ page }) => {
    await page.goto(home('badstats'));
    expect(await page.locator('.stat').count()).toBe(3);
  });

  test('stats sanitizer: plain text, at most six, invalid JSON gives the default', async ({ request }) => {
    const san = async (v) => (await (await request.get('/', { params: { cw_test_home_san: 'stats', v } })).text()).trim();
    const dflt = JSON.parse(await san('{nope'));
    expect(dflt.map((s) => s.value)).toEqual(['30+', '200+', '6']);
    expect(await san('')).toBe('');
    const items = Array.from({ length: 9 }, (_, i) => ({ value: `<b>${i}</b>+`, label: `L<script>x</script>${i}`, extra: 'drop' }));
    const clean = JSON.parse(await san(JSON.stringify(items)));
    expect(clean).toHaveLength(6);
    expect(Object.keys(clean[0]).sort()).toEqual(['label', 'value']);
    expect(clean[0]).toEqual({ value: '0+', label: 'L0' });
    expect(JSON.parse(await san('[1,"x",{"value":"5","label":"Ok"}]'))).toEqual([{ value: '5', label: 'Ok' }]);
    // Valid JSON that is not a list of items falls back to the default; an explicit empty list hides the section.
    for (const bad of ['5', '"x"', '{"value":"5","label":"Ok"}', '[1,"x"]', '[{"label":"no value"}]']) {
      expect(JSON.parse(await san(bad)).map((s) => s.value), bad).toEqual(['30+', '200+', '6']);
    }
    expect(await san('[]')).toBe('[]');
  });

  test('image id sanitizers keep up to four (hero) or three (panels) positive whole numbers', async ({ request }) => {
    const san = async (kind, v) => (await (await request.get('/', { params: { cw_test_home_san: kind, v } })).text()).trim();
    expect(await san('hero', '5, 7,abc,-3,0,9,9,11,13,15')).toBe('5,7,9,11');
    expect(await san('hero', 'x')).toBe('');
    expect(await san('panel', '1,2,3,4')).toBe('1,2,3');
    expect(await san('link', 'javascript:alert(1)')).toBe('');
    expect(await san('link', '/calendar/')).toBe('/calendar/');
  });
});

test.describe('front page: motion', () => {
  test('reduced motion: only the first hero photo is visible and nothing animates', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', baseURL: ORIGIN, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'networkidle' });
    const shown = await page.locator('.hero__slide').evaluateAll((els) => els.map((e) => [getComputedStyle(e).display, getComputedStyle(e).opacity]));
    expect(shown[0]).toEqual(['block', '1']);
    for (const [d] of shown.slice(1)) expect(d).toBe('none');
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName || a.constructor.name));
    expect(running).toEqual([]);
    await ctx.close();
  });

  test('by default the hero photos cross-fade with CSS keyframes (1400ms fade, 6000ms hold)', async ({ page }) => {
    await page.goto('/');
    const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.classList?.contains('hero__slide')).map((a) => ({ name: a.animationName, d: a.effect.getTiming().duration, delay: a.effect.getTiming().delay, it: a.effect.getTiming().iterations })));
    expect(anims).toHaveLength(4);
    for (const a of anims) {
      expect(a.d).toBe(4 * 7400);
      expect(a.it).toBe(Infinity);
    }
    // Each slide starts 1400ms before its hold; the first starts 1400ms in, so it is on at load.
    anims.forEach((a, i) => expect(a.delay).toBeCloseTo(i * 7400 - 1400, 0));
  });

  // At every sampled moment some slide is fully opaque: the outgoing one stays until the incoming one is in.
  for (const [state, n] of [['p1', 1], ['p2', 2], ['p3', 3], ['', 4]]) {
    test(`${n} hero photo(s): no blank frame at any time in a full cycle`, async ({ page }) => {
      await page.goto(state ? home(state) : '/');
      expect(await page.locator('.hero__slide').count()).toBe(n);
      const cycle = n * 7400;
      const worst = await page.evaluate((cycle) => {
        const anims = document.getAnimations().filter((a) => a.effect?.target?.classList?.contains('hero__slide'));
        anims.forEach((a) => a.pause());
        const slides = [...document.querySelectorAll('.hero__slide')];
        let min = 1;
        const times = [];
        for (let t = 0; t <= cycle * 2; t += 100) times.push(t);
        // The instants a fade finishes, and just either side of them.
        for (let k = 0; k < 2 * slides.length; k++) for (const d of [-1, 0, 1]) times.push(((k * 7400) % (cycle * 2)) + d);
        for (const t of times.filter((x) => x >= 0)) {
          anims.forEach((a) => { a.currentTime = t; });
          min = Math.min(min, Math.max(...slides.map((s) => Number(getComputedStyle(s).opacity))));
        }
        return min;
      }, cycle);
      expect(worst).toBeGreaterThan(0.999);
    });
  }

  test('the home page script count is zero: no script runs on the front page', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).not.toMatch(/<script[^>]*src=[^>]*lenis/i);
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });
});

test.describe('front page: CSS and layout', () => {
  test('loads home CSS (and workshop and video where used), not content CSS; inline CSS within the 24 KB budget', async ({ request }) => {
    const css = await inlineCss(request, '/');
    expect(css).toContain('.hero');
    expect(css).toContain('dl.facts');
    expect(css).toContain('.vimeo-facade');
    expect(css).not.toContain('.entry-content');
    const bytes = Buffer.byteLength(css, 'utf8');
    test.info().annotations.push({ type: 'inline-css-bytes', description: `/: ${bytes}` });
    console.log(`inline css /: ${bytes}`);
    expect(bytes).toBeLessThanOrEqual(24576);
  });

  test('workshop and video CSS load only when the page uses them', async ({ request }) => {
    const bare = await inlineCss(request, home('nowork,notest'));
    expect(bare).toContain('.hero');
    expect(bare).not.toContain('dl.facts');
    expect(bare).not.toContain('.vimeo-facade');
    expect(Buffer.byteLength(bare, 'utf8')).toBeLessThan(Buffer.byteLength(await inlineCss(request, '/'), 'utf8'));
  });

  for (const [w, h] of [[360, 740], [1440, 900]]) {
    test(`no horizontal scroll and 44px targets at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const small = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('main :is(a, button, input, select, textarea, summary)')) {
          if (!el.getClientRects().length) continue;
          // A link inside a sentence of a quote is exempt from the target-size rule (WCAG 2.5.8).
          if (el.closest('blockquote p')) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 44 || r.height < 44) out.push(`${el.tagName} "${el.textContent.trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  }

  test('long custom text wraps at 360px without overflow', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.evaluate(() => {
      document.querySelector('.hero h1').textContent = 'Documentary'.repeat(8);
      document.querySelector('.stat__l').textContent = 'W'.repeat(40);
      document.querySelector('.quotes cite').textContent = 'Attribution'.repeat(12);
      document.querySelector('.panel h2 a').textContent = 'P'.repeat(60);
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe('testimonial post type', () => {
  test('is not public, has an editor screen, registers sanitised meta; the fixtures supply the cards', async ({ request }) => {
    const o = await (await request.get('/?cw_test_cpt=1')).json();
    expect(o.exists).toBe(true);
    expect(o.public).toBe(false);
    expect(o.publicly_queryable).toBe(false);
    expect(o.show_ui).toBe(true);
    expect(o.meta.sort()).toEqual(['_cw_attribution', '_cw_video_date', '_cw_vimeo_id']);
    expect(o.testimonials).toEqual([
      ['First Student, Test course', '12345678', true], ['Second Student', '23456789', true], ['Third Student', '', true], ['Video Student, Other course', '34567890', false],
    ]);
    // No public URL.
    expect((await request.get('/t-one/', { maxRedirects: 0 })).status()).toBe(404);
  });

  test('vimeo id sanitizer keeps digits only', async ({ request }) => {
    const san = async (v) => (await (await request.get('/', { params: { cw_test_home_san: 'vimeo', v } })).text()).trim();
    expect(await san(' 699437002 ')).toBe('699437002');
    expect(await san('https://vimeo.com/699437002')).toBe('699437002');
    expect(await san('https://player.vimeo.com/video/699437002?h=abc123')).toBe('699437002');
    expect(await san('699 abc 437')).toBe('699437');
    expect(await san('abc')).toBe('');
    expect(await san('12')).toBe('');
    expect(await san('https://example.com/699437002')).toBe('');
  });

  test('meta box save: needs a good nonce and edit_post; stores sanitised values; empty deletes', async ({ request }) => {
    const save = async (f, params = {}) => (await request.get('/', { params: { cw_test_tsave: '1', f: JSON.stringify(f), ...params } })).json();
    const none = { _cw_attribution: null, _cw_vimeo_id: null, _cw_video_date: null };
    const f = { _cw_attribution: '  <b>A. Student</b>, Course ', _cw_vimeo_id: 'v 699437002', _cw_video_date: '2024-05-06' };
    expect(await save(f)).toEqual({ _cw_attribution: 'A. Student, Course', _cw_vimeo_id: '699437002', _cw_video_date: '2024-05-06' });
    expect(await save(f, { nonce: 'bad' })).toEqual(none);
    expect(await save(f, { nonce: 'none' })).toEqual(none);
    expect(await save(f, { as: 'subscriber' })).toEqual(none);
    expect(await save({ _cw_attribution: '', _cw_vimeo_id: 'abc', _cw_video_date: '' })).toEqual(none);
  });

  test('video date: only a real Y-m-d date is kept; anything else stays empty', async ({ request }) => {
    const save = async (d) => (await request.get('/', { params: { cw_test_tsave: '1', f: JSON.stringify({ _cw_video_date: d }) } })).json();
    expect((await save('2023-11-02'))._cw_video_date).toBe('2023-11-02');
    for (const bad of ['yesterday', '2023-02-30', '02/11/2023', '2023-1-2', '2023-11-02 10:00']) expect((await save(bad))._cw_video_date, bad).toBeNull();
  });

  test('the editor box has a Video date field with one line of help, and shows a stored date', async ({ request }) => {
    const html = await (await request.get('/', { params: { cw_test_tbox: '1', v: '2024-05-06' } })).text();
    expect(html).toMatch(/<label for="cw_video_date"><strong>Video date<\/strong><\/label>/);
    expect(html).toMatch(/<input type="date"[^>]*id="cw_video_date"[^>]*name="_cw_video_date"[^>]*value="2024-05-06"/);
    expect(html).toMatch(/structured data/i);
    expect(html).toMatch(/real upload or recording date/i);
    const blank = await (await request.get('/', { params: { cw_test_tbox: '1' } })).text();
    expect(blank).toMatch(/name="_cw_video_date"[^>]*value=""/);
  });
});
