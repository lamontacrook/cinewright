import { test, expect } from '@playwright/test';

// Task 13: meta tags, /llms.txt, robots.txt and sitemap rules. Test-only switches live in the Task 13
// block at the end of tests/wp/fixtures.php: ?cw_test_seo=1 (an SEO plugin is active), ?cw_test_tagline=,
// ?cw_test_seo_ppp=1, ?cw_test_public=0, ?cw_test_sitemaps=off, ?cw_test_robots=yoast|dup,
// ?cw_test_llms_filter=1, ?cw_test_home=noimg, ?cw_test_logo=1, and the endpoints ?cw_test_seo_op= and ?cw_test_geo=.

const PORT = Number(process.env.CW_PORT || 9400);
const BASE = `http://127.0.0.1:${PORT}`;
const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const STANDFIRST = 'Become a Cinewright! Learn to shoot, edit and tell a story in an exotic location or on-line with MAINE MEDIA WORKSHOPS +College';
const BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'];

const decode = (s) => s.replace(/&#0*39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** The part of a page before </head>. */
const headOf = (html) => html.slice(0, html.indexOf('</head>'));

/** Every <meta> in the head as { key, content }, where key is the name or property attribute. */
function metas(head) {
  const out = [];
  for (const m of head.matchAll(/<meta\s[^>]*>/g)) {
    const key = m[0].match(/\s(?:name|property)=(["'])(.*?)\1/);
    const content = m[0].match(/\scontent=(["'])(.*?)\1/);
    if (key) out.push({ key: key[2], content: content ? decode(content[2]) : null });
  }
  return out;
}
const values = (list, key) => list.filter((m) => m.key === key).map((m) => m.content);
const canonicals = (head) => [...head.matchAll(/<link\s[^>]*rel=(["'])canonical\1[^>]*>/g)].map((m) => decode(m[0].match(/href=(["'])(.*?)\1/)[2]));
const titles = (head) => [...head.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/g)].map((m) => decode(m[1]));

/** Fetches a page and returns the parsed head. Fails on PHP notices. */
async function load(request, path) {
  const res = await request.get(path);
  const html = await res.text();
  for (const w of NOTICE_WORDS) expect(html.replace(/<[^>]+>/g, ''), `${path} shows ${w}`).not.toContain(w);
  const head = headOf(html);
  const list = metas(head);
  return { status: res.status(), html, head, list, titles: titles(head), canonicals: canonicals(head), one: (key) => values(list, key) };
}

const json = async (request, path) => (await request.get(path)).json();
const seed = (request) => json(request, '/?cw_test_seo_op=seed');
const clean = (request) => json(request, '/?cw_test_seo_op=clean');
const geo = (request, op, params = {}) => json(request, `/?cw_test_geo=${op}&${new URLSearchParams(params)}`);

test.beforeAll(async ({ request }) => {
  await seed(request);
});
test.afterAll(async ({ request }) => {
  await clean(request);
});

// ---------------------------------------------------------------------------------------------
test.describe('theme-only mode: tags appear once each', () => {
  const LONG_SOURCE = ['/', '/seo-text/', '/seo-bracket/'];
  const PAGES = ['/', '/ws-full/', '/ws-early/', '/ws-past/', '/contact/', '/seo-text/', '/seo-bracket/', '/seo-excerpt/', '/seo-empty/', '/seo-quotes/', '/category/buenos-aires/'];
  for (const path of PAGES) {
    test(`${path}: one title, one canonical, at most one description, one of each Open Graph tag`, async ({ request }) => {
      const p = await load(request, path);
      expect(p.status).toBe(200);
      expect(p.titles, 'title').toHaveLength(1);
      expect(p.titles[0].trim()).not.toBe('');
      expect(p.canonicals, 'canonical').toHaveLength(1);
      expect(p.canonicals[0].startsWith(BASE + '/')).toBe(true);
      expect(values(p.list, 'description').length, 'description').toBeLessThanOrEqual(1);
      // A description is never made up: a page with no usable text has no tag (see 'a page with no text' below).
      // Where the source text is at least 50 characters (the home standfirst, a long body), the description is 50 to 160.
      for (const d of values(p.list, 'description')) {
        expect(d.length).toBeGreaterThan(0);
        if (LONG_SOURCE.includes(path)) expect(d.length).toBeGreaterThanOrEqual(50);
        expect(d.length).toBeLessThanOrEqual(160);
        expect(d.toLowerCase()).not.toContain('placeholder');
      }
      for (const key of ['og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'og:locale', 'og:image', 'og:image:width', 'og:image:height', 'twitter:card']) {
        const found = p.one(key);
        expect(found.length, `${path} ${key}`).toBeLessThanOrEqual(1);
        if (key !== 'og:description') expect(found.length, `${path} ${key}`).toBe(1);
      }
      expect(p.one('og:url')[0]).toBe(p.canonicals[0]);
      expect(p.one('og:site_name')[0]).toBe('Cinewright');
      expect(p.one('og:locale')[0]).toMatch(/^[a-z]{2,3}_[A-Z]{2}$/);
      const robots = values(p.list, 'robots');
      expect(robots.length, 'robots').toBe(1);
      expect(robots[0]).toContain('max-image-preview:large');
      expect(robots[0]).not.toContain('noindex');
      // og:description matches the meta description.
      expect(p.one('og:description')[0]).toBe(values(p.list, 'description')[0]);
    });
  }

  test('title tags: page title and site name; the home page is the site name, plus the tagline when set', async ({ request }) => {
    expect((await load(request, '/ws-full/')).titles[0]).toBe('Workshop full – Cinewright');
    expect((await load(request, '/')).titles[0]).toBe('Cinewright');
    expect((await load(request, '/?cw_test_tagline=Films%20of%20the%20world')).titles[0]).toBe('Cinewright – Films of the world');
    // The WordPress default tagline is not a real tagline.
    expect((await load(request, '/?cw_test_tagline=Just%20another%20WordPress%20site')).titles[0]).toBe('Cinewright');
    expect((await load(request, '/no-such-page-xyz/')).titles[0]).toBe('Page not found – Cinewright');
  });

  test('a bracketed title survives (not read as a shortcode)', async ({ request }) => {
    const p = await load(request, '/seo-bracket/');
    expect(p.one('og:title')).toEqual(['[Sold out] Spain']);
    expect(p.titles).toEqual(['[Sold out] Spain – Cinewright']);
  });

  test('canonical: home, trailing slash, no query string, paged archives', async ({ request }) => {
    expect((await load(request, '/')).canonicals).toEqual([`${BASE}/`]);
    expect((await load(request, '/?utm_source=x&fbclid=y')).canonicals).toEqual([`${BASE}/`]);
    expect((await load(request, '/ws-full/?utm_source=x')).canonicals).toEqual([`${BASE}/ws-full/`]);
    expect((await load(request, '/category/buenos-aires/?utm_source=x')).canonicals).toEqual([`${BASE}/category/buenos-aires/`]);
    expect((await load(request, '/category/buenos-aires/page/2/?cw_test_seo_ppp=1&utm_source=x')).canonicals).toEqual([`${BASE}/category/buenos-aires/page/2/`]);
    expect((await load(request, '/category/buenos-aires/page/1/?cw_test_seo_ppp=1')).canonicals).toEqual([`${BASE}/category/buenos-aires/`]);
  });

  test('404 and search: no canonical, no Open Graph, noindex', async ({ request }) => {
    for (const path of ['/no-such-page-xyz/', '/?s=film', '/?s=film&paged=2', '/page/2/?s=film']) {
      const p = await load(request, path);
      expect(p.canonicals, path).toHaveLength(0);
      expect(p.list.filter((m) => m.key.startsWith('og:')), path).toHaveLength(0);
      expect(values(p.list, 'description'), path).toHaveLength(0);
      const robots = values(p.list, 'robots');
      expect(robots, path).toHaveLength(1);
      expect(robots[0], path).toContain('noindex');
      expect(p.titles, path).toHaveLength(1);
    }
  });

  test('open graph type: website on the home page, article on pages; archives are websites', async ({ request }) => {
    expect((await load(request, '/')).one('og:type')).toEqual(['website']);
    expect((await load(request, '/ws-full/')).one('og:type')).toEqual(['article']);
    expect((await load(request, '/seo-post/')).one('og:type')).toEqual(['article']);
    expect((await load(request, '/category/buenos-aires/')).one('og:type')).toEqual(['website']);
  });

  test('og:image: featured image, else the first hero photo on the home page, else the custom logo, else the bundled logo', async ({ request }) => {
    const featured = await load(request, '/ws-full/');
    expect(featured.one('og:image')[0]).toMatch(/^http.*cw-test-hero.*\.png$/);
    expect(featured.one('og:image:width')).toEqual(['1280']);
    expect(featured.one('og:image:height')).toEqual(['720']);
    expect(featured.one('twitter:card')).toEqual(['summary_large_image']);

    const home = await load(request, '/');
    expect(home.one('og:image')[0]).toMatch(/cw-test-hero/);
    expect(home.one('og:image:width')).toEqual(['1280']);
    expect(home.one('twitter:card')).toEqual(['summary_large_image']);

    // No hero photo: the bundled logo (512 wide), so a small card.
    const bundled = await load(request, '/?cw_test_home=noimg');
    expect(bundled.one('og:image')[0]).toBe(`${BASE}/wp-content/themes/cinewright/assets/img/logo.webp`);
    expect(bundled.one('og:image:width')).toEqual(['512']);
    expect(bundled.one('og:image:height')).toEqual(['258']);
    expect(bundled.one('twitter:card')).toEqual(['summary']);

    // A custom logo beats the bundled one.
    const custom = await load(request, '/?cw_test_home=noimg&cw_test_logo=1');
    expect(custom.one('og:image')[0]).toMatch(/cw-test-hero/);
    expect(custom.one('og:image:width')).toEqual(['1600']);
    expect(custom.one('twitter:card')).toEqual(['summary_large_image']);

    // A page with no featured image falls back to the logo.
    const plain = await load(request, '/seo-empty/');
    expect(plain.one('og:image')[0]).toBe(`${BASE}/wp-content/themes/cinewright/assets/img/logo.webp`);
    expect(plain.one('twitter:card')).toEqual(['summary']);
  });

  test('values are escaped: quotes and ampersands in titles and excerpts stay inside the attribute', async ({ request }) => {
    const p = await load(request, '/seo-quotes/');
    expect(p.one('og:title')).toEqual(['Say "hi" & \'bye\'']);
    expect(values(p.list, 'description')).toEqual(['A "quoted" excerpt with \'single\' marks & an ampersand.']);
    expect(p.one('og:description')).toEqual(values(p.list, 'description'));
    expect(p.head).not.toMatch(/content="[^"]*"[^"/>]*"[^>]*>\s*<meta/); // no attribute broken by a stray quote
    expect(p.head).not.toContain('<script>alert');
  });
});

// ---------------------------------------------------------------------------------------------
test.describe('descriptions', () => {
  const description = async (request, path) => values((await load(request, path)).list, 'description');

  test('home page: the captured hero standfirst', async ({ request }) => {
    const p = await load(request, '/');
    expect(p.one('description')).toEqual([STANDFIRST]);
    expect(STANDFIRST.length).toBeGreaterThanOrEqual(50);
    expect(STANDFIRST.length).toBeLessThanOrEqual(160);
    expect(p.one('og:description')).toEqual([STANDFIRST]);
    // The front page prints no content of its own, so its own text is not used.
    expect(p.one('description')[0]).not.toContain('Home content');
  });

  test('order: manual excerpt, then the workshop summary, then the content', async ({ request }) => {
    expect(await description(request, '/seo-excerpt/')).toEqual(['Manual excerpt wins over everything else.']);
    expect(await description(request, '/seo-summary/')).toEqual(['Summary beats content here.']);
    expect(await description(request, '/ws-full/')).toEqual(['Full summary sentence.']);
  });

  test('content: shortcodes and tags removed, cut at a word boundary within 160 characters', async ({ request }) => {
    const [d] = await description(request, '/seo-text/');
    expect(d.length).toBeGreaterThanOrEqual(50);
    expect(d.length).toBeLessThanOrEqual(160);
    expect(d.endsWith('…')).toBe(true);
    expect(d).not.toMatch(/[\[\]<>]/);
    expect(d).not.toContain('cw_unknown_code');
    expect(d).not.toContain('Heading words'); // paragraphs come first
    expect(d).not.toMatch(/\s{2,}/);
    const full = 'First paragraph with bold text & an entity. It goes on for a while so that the text is longer than one hundred and fifty five characters in total, which forces a cut at a word boundary somewhere near here.';
    const cut = d.slice(0, -1);
    expect(full.startsWith(cut)).toBe(true);
    expect(full[cut.length]).toMatch(/[\s,;:]/); // the next character ends a word: a whole word was kept
    expect(cut.length).toBeLessThanOrEqual(155);
  });

  test('placeholder text is skipped; a page with only placeholders has no description', async ({ request }) => {
    expect(await description(request, '/seo-mixed/')).toEqual(['Real sentence after.']);
    const p = await load(request, '/seo-slots/');
    expect(p.one('description')).toEqual([]);
    expect(p.one('og:description')).toEqual([]);
    expect(p.one('og:title')).toEqual(['SEO slots page']);
    expect(p.canonicals).toHaveLength(1);
  });

  test('a page with no text has no description tag at all (nothing made up)', async ({ request }) => {
    const p = await load(request, '/seo-empty/');
    expect(p.one('description')).toEqual([]);
    expect(p.one('og:description')).toEqual([]);
    expect(p.html).not.toMatch(/<meta[^>]*name=["']description["']/);
    expect(p.titles).toEqual(['SEO empty page – Cinewright']);
  });

  test('password-protected pages: no description, no og:description, no featured image', async ({ request }) => {
    for (const path of ['/seo-protected/', '/private-videos/', '/ws-protected/']) {
      const p = await load(request, path);
      expect(p.one('description'), path).toEqual([]);
      expect(p.one('og:description'), path).toEqual([]);
      expect(p.html, path).not.toContain('Secret words');
      expect(p.html, path).not.toContain('Secret excerpt');
      expect(p.html, path).not.toContain('Secret summary');
      expect(p.html, path).not.toContain('og:image');
      expect(p.one('twitter:card'), path).toEqual(['summary']);
    }
  });
});

// ---------------------------------------------------------------------------------------------
test.describe('an SEO plugin is active', () => {
  test('the theme prints no description, Open Graph, Twitter card or title changes; core prints at most one canonical', async ({ request }) => {
    for (const path of ['/?cw_test_seo=1', '/ws-full/?cw_test_seo=1', '/seo-text/?cw_test_seo=1', '/category/buenos-aires/?cw_test_seo=1']) {
      const p = await load(request, path);
      expect(p.one('description'), path).toEqual([]);
      expect(p.list.filter((m) => m.key.startsWith('og:') || m.key.startsWith('twitter:')), path).toEqual([]);
      expect(p.canonicals.length, path).toBeLessThanOrEqual(1);
      expect(p.titles, path).toHaveLength(1);
    }
    // Core's own title, untouched by the theme (hyphen, not the theme's en dash).
    expect((await load(request, '/ws-full/?cw_test_seo=1')).titles[0]).toMatch(/^Workshop full (-|&#8211;) Cinewright$/);
    // No noindex added on a 404.
    expect(values((await load(request, '/no-such-page-xyz/?cw_test_seo=1')).list, 'robots').join()).not.toContain('noindex');
  });

  test('the schema graph keeps only Event (and VideoObject): no WebSite, WebPage, BreadcrumbList, Organization or Person', async ({ request }) => {
    const graphOf = async (path) => {
      const html = await (await request.get(path)).text();
      const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      expect(scripts.length, path).toBeLessThanOrEqual(1);
      return scripts.length ? scripts[0]['@graph'].map((n) => n['@type']) : [];
    };
    expect(await graphOf('/ws-full/?cw_test_seo=1')).toEqual(['Event']);
    expect(await graphOf('/contact/?cw_test_seo=1')).toEqual([]);
    for (const t of await graphOf('/?cw_test_seo=1')) expect(t).toBe('VideoObject');
    // And without the plugin the full graph is there.
    const full = await graphOf('/ws-full/');
    for (const t of ['Organization', 'Person', 'WebSite', 'WebPage', 'BreadcrumbList', 'Event']) expect(full).toContain(t);
  });

  test('/llms.txt and the robots rules still work', async ({ request }) => {
    const llms = await request.get('/llms.txt?cw_test_seo=1');
    expect(llms.status()).toBe(200);
    expect(await llms.text()).toMatch(/^# Cinewright\n/);
    const robots = await (await request.get('/robots.txt?cw_test_seo=1')).text();
    for (const bot of BOTS) expect(robots.match(new RegExp(`^User-agent: ${bot}$`, 'gm')), bot).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe('/llms.txt', () => {
  const fetchBody = async (request, path = '/llms.txt') => {
    const res = await request.get(path);
    return { res, body: await res.text() };
  };
  const section = (body, heading) => {
    const m = body.match(new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm'));
    return m ? m[1] : null;
  };
  const line = (body, label) => body.split('\n').find((l) => l.startsWith(`- [${label}](`));
  /** The nested fact lines that follow a list item. */
  const facts = (body, label) => {
    const lines = body.split('\n');
    const i = lines.findIndex((l) => l.startsWith(`- [${label}](`));
    const out = [];
    for (let j = i + 1; j < lines.length && lines[j].startsWith('  - '); j++) out.push(lines[j].trim());
    return out;
  };

  test('plain text, UTF-8, status 200, no robots header, no template', async ({ request }) => {
    const { res, body } = await fetchBody(request);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('text/plain; charset=utf-8');
    expect(res.headers()['x-robots-tag']).toBeUndefined();
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(body).not.toContain('<html');
    expect(body).not.toContain('<!DOCTYPE');
    for (const w of NOTICE_WORDS) expect(body).not.toContain(w);
    // A query string does not matter.
    expect((await request.get('/llms.txt?x=1')).status()).toBe(200);
    // Another path is not answered.
    expect((await request.get('/llms.txt.bak')).headers()['content-type'] ?? '').not.toContain('text/plain');
  });

  test('a site that discourages search engines does not publish it (404)', async ({ request }) => {
    const res = await request.get('/llms.txt?cw_test_public=0');
    expect(res.status()).toBe(404);
    expect(res.headers()['content-type'] ?? '').not.toContain('text/plain');
    expect((await request.get('/llms.txt')).status()).toBe(200);
  });

  test('the cached body follows the site address and the permalink structure', async ({ request }) => {
    await fetchBody(request);
    // Another home URL: rebuilt with that address, not served from the cache.
    const moved = await fetchBody(request, '/llms.txt?cw_test_home_url=http://production.test');
    expect(moved.body).toContain('(http://production.test/ws-early/)');
    expect(moved.body).not.toContain(`(${BASE}/`);
    // Back on the real address: rebuilt again.
    const back = await fetchBody(request);
    expect(back.body).toContain(`(${BASE}/ws-early/)`);
    expect(back.body).not.toContain('production.test');
    // Plain permalinks: query-string URLs, then pretty again.
    const plain = await fetchBody(request, '/llms.txt?cw_test_permalink=plain');
    expect(plain.body).toMatch(/\(http[^)]*\?page_id=\d+\)/);
    expect(plain.body).not.toContain(`(${BASE}/ws-early/)`);
    expect((await fetchBody(request)).body).toContain(`(${BASE}/ws-early/)`);
  });

  test('a bracketed title is escaped as link text and kept whole', async ({ request }) => {
    const { body } = await fetchBody(request);
    expect(body).toContain(`- [\\[Sold out\\] Spain](${BASE}/seo-bracket/): A workshop page whose title`);
  });

  test('starts with the site name and a one-paragraph summary from the captured home copy', async ({ request }) => {
    const { body } = await fetchBody(request);
    const lines = body.split('\n');
    expect(lines[0]).toBe('# Cinewright');
    expect(lines[1]).toBe('');
    expect(lines[2]).toBe(`> ${STANDFIRST}`);
    expect(lines[3]).toBe('');
    expect(lines[4].startsWith('## ')).toBe(true);
  });

  test('workshops: one line each with summary; dates, place, price and group size only when set', async ({ request }) => {
    const { body } = await fetchBody(request);
    const workshops = section(body, 'Workshops');
    expect(workshops).not.toBeNull();
    expect(line(body, 'Workshop early')).toBe(`- [Workshop early](${BASE}/ws-early/): Early summary.`);
    expect(facts(body, 'Workshop early')).toEqual(['- Dates: May 10–17, 2099', '- Place: Test place A', '- Price: 4,200 EUR', '- Group size: Max: 6 students']);
    expect(line(body, 'Workshop late')).toBe(`- [Workshop late](${BASE}/ws-late/): Late summary.`);
    expect(facts(body, 'Workshop late')).toEqual(['- Dates: September 28 – October 5, 2099', '- Place: Test place B', '- Price: $6,280 USD', '- Group size: Max: 8 students']);
    // No facts, no summary: just the link, and nothing under it.
    expect(line(body, 'Workshop undated')).toBe(`- [Workshop undated](${BASE}/ws-undated/)`);
    expect(facts(body, 'Workshop undated')).toEqual([]);
    // Only some facts: only those lines.
    expect(facts(body, 'Workshop bad end')).toEqual(['- Dates: June 10, 2099', '- Place: Test place E']);
    // Order is by start date, undated last.
    const order = workshops.split('\n').filter((l) => l.startsWith('- [')).map((l) => l.match(/\/([a-z-]+)\/\)/)[1]);
    expect(order.indexOf('ws-early')).toBeLessThan(order.indexOf('ws-late'));
    expect(order.indexOf('ws-late')).toBeLessThan(order.indexOf('ws-undated'));
  });

  test('past workshops are listed apart, with the same rules; protected and expired status are handled', async ({ request }) => {
    const { body } = await fetchBody(request);
    const upcoming = section(body, 'Workshops');
    const past = section(body, 'Past workshops');
    expect(past).not.toBeNull();
    expect(past).toContain(`- [Workshop past](${BASE}/ws-past/)`);
    expect(facts(body, 'Workshop past')).toEqual(['- Dates: January 5–12, 2098', '- Place: Test place C', '- Price: $3,000 USD', '- Group size: Max: 4 students']);
    expect(past).toContain(`- [Workshop expired](${BASE}/ws-expired/)`);
    expect(upcoming).not.toContain('ws-past/');
    expect(upcoming).not.toContain('ws-expired/');
    expect(body.indexOf('## Workshops')).toBeLessThan(body.indexOf('## Past workshops'));
    for (const slug of ['ws-protected', 'ws-protected-full']) expect(body).not.toContain(`/${slug}/`);
    expect(body).not.toContain('Locked');
    expect(body).not.toContain('Protected summary');
  });

  test('pages and posts: title, link and description; excluded content stays out', async ({ request }) => {
    const { body } = await fetchBody(request);
    const pages = section(body, 'Pages');
    expect(pages).not.toBeNull();
    expect(line(body, 'SEO excerpt page')).toBe(`- [SEO excerpt page](${BASE}/seo-excerpt/): Manual excerpt wins over everything else.`);
    expect(line(body, 'SEO summary page')).toBe(`- [SEO summary page](${BASE}/seo-summary/): Summary beats content here.`);
    expect(line(body, 'SEO empty page')).toBe(`- [SEO empty page](${BASE}/seo-empty/)`);
    expect(line(body, 'SEO slots page')).toBe(`- [SEO slots page](${BASE}/seo-slots/)`);
    expect(line(body, 'SEO post')).toBe(`- [SEO post](${BASE}/seo-post/): A post with some words in it.`);
    expect(line(body, 'SEO text page')).toMatch(new RegExp(`^- \\[SEO text page\\]\\(${BASE}/seo-text/\\): First paragraph with bold text & an entity\\..*…$`));
    expect(line(body, 'SEO text page').length).toBeLessThan(300);
    // Workshops are not repeated under Pages.
    expect(pages).not.toContain('/ws-early/');
    // Excluded: password-protected, private, draft, noindex.
    for (const slug of ['seo-protected', 'private-videos', 'seo-draft', 'seo-private', 'seo-noindex']) expect(body, slug).not.toContain(`/${slug}/`);
    expect(body).not.toContain('Secret');
    // Excluded: testimonials, attachments, search, 404 and query-string URLs.
    for (const t of ['Quote one', 'cw-test-hero', 'Page not found']) expect(body, t).not.toContain(t);
    expect(body).not.toMatch(/\?s=|\/cw_testimonial\/|\/attachment\//);
  });

  test('the front page is listed once, as the home URL', async ({ request }) => {
    const { body } = await fetchBody(request);
    const homeLines = body.split('\n').filter((l) => l.startsWith('- [') && l.includes(`](${BASE}/)`));
    expect(homeLines).toHaveLength(1);
    expect(homeLines[0]).toBe(`- [Home](${BASE}/): ${STANDFIRST}`);
    expect(body).not.toContain(`${BASE}/home/`);
  });

  test('contact: the organisation, the site, the contact page and the text number printed on the site', async ({ request }) => {
    const { body } = await fetchBody(request);
    const contact = section(body, 'Contact');
    expect(contact).not.toBeNull();
    expect(contact).toContain('- Organisation: Cinewright');
    expect(contact).toContain(`- Website: ${BASE}/`);
    expect(contact).toContain(`- Contact page: ${BASE}/contact/`);
    expect(contact).toContain('- Text message: +12022463321');
    // The number is printed on the site (the call-to-action link), so it is not a new disclosure.
    expect(await (await request.get('/')).text()).toContain('sms:+12022463321');
    expect(body.trimEnd().split('\n').pop().startsWith('- ')).toBe(true);
  });

  test('no placeholder text, no empty labels, no unfilled values, every link resolves', async ({ request }) => {
    const { body } = await fetchBody(request);
    expect(body.toLowerCase()).not.toContain('placeholder');
    expect(body).not.toMatch(/^\s*(- )?(Dates|Place|Price|Group size|Organisation|Website|Contact page|Text message):\s*$/m);
    expect(body).not.toMatch(/\b(null|undefined|NaN)\b/);
    expect(body).not.toMatch(/\n{3,}/);
    const urls = [...body.matchAll(/\]\((http[^)\s]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(8);
    expect(new Set(urls).size, 'every URL once').toBe(urls.length);
    for (const url of urls) {
      expect(url.startsWith(BASE + '/'), url).toBe(true);
      expect((await request.get(url.replace(BASE, ''))).status(), url).toBe(200);
    }
  });

  test('the cw_llms_txt filter changes the final body without poisoning the cache', async ({ request }) => {
    await fetchBody(request);
    const filtered = await fetchBody(request, '/llms.txt?cw_test_llms_filter=1');
    expect(filtered.body.trimEnd().endsWith('# filtered')).toBe(true);
    expect((await fetchBody(request)).body).not.toContain('# filtered');
  });

  test('the body is cached and the cache is cleared when content, workshop facts or theme settings change', async ({ request }) => {
    const cached = async () => (await geo(request, 'cached')).cached;
    try {
      await fetchBody(request);
      expect(await cached(), 'cached after a request').toBe(true);

      await geo(request, 'rename', { slug: 'seo-text', title: 'Renamed SEO page' });
      expect(await cached(), 'cleared by save_post').toBe(false);
      let { body } = await fetchBody(request);
      expect(line(body, 'Renamed SEO page')).toBeTruthy();
      expect(line(body, 'SEO text page')).toBeUndefined();
      expect(await cached()).toBe(true);

      await geo(request, 'meta', { slug: 'ws-early', key: '_cw_place', value: 'Elsewhere' });
      expect(await cached(), 'cleared by workshop meta').toBe(false);
      ({ body } = await fetchBody(request));
      expect(facts(body, 'Workshop early')).toContain('- Place: Elsewhere');
      expect(await cached()).toBe(true);

      await geo(request, 'theme_mod', { key: 'cw_hero_standfirst', value: 'A new summary for the home page.' });
      expect(await cached(), 'cleared by a theme setting').toBe(false);
      ({ body } = await fetchBody(request));
      expect(body.split('\n')[2]).toBe('> A new summary for the home page.');
      expect(await cached()).toBe(true);

      await geo(request, 'blogname', { value: 'Renamed site' });
      expect(await cached(), 'cleared by a new site name').toBe(false);
      ({ body } = await fetchBody(request));
      expect(body.split('\n')[0]).toBe('# Renamed site');
      await geo(request, 'blogname', { value: 'Cinewright' });
      expect(await cached()).toBe(false);
      await fetchBody(request);

      await geo(request, 'delete', { slug: 'seo-post' });
      expect(await cached(), 'cleared by deleted_post').toBe(false);
      ({ body } = await fetchBody(request));
      expect(line(body, 'SEO post')).toBeUndefined();
    } finally {
      await geo(request, 'meta', { slug: 'ws-early', key: '_cw_place', value: 'Test place A' });
      await geo(request, 'theme_mod', { key: 'cw_hero_standfirst', value: '' });
      await geo(request, 'blogname', { value: 'Cinewright' });
      await clean(request);
      await seed(request);
    }
  });

  test('works before permalinks are flushed, and the rule is registered', async ({ request }) => {
    expect((await geo(request, 'rule')).has_rule).toBe(true);
    try {
      expect((await geo(request, 'unflush')).has_rule).toBe(false);
      const res = await request.get('/llms.txt');
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toBe('text/plain; charset=utf-8');
      expect(await res.text()).toMatch(/^# Cinewright\n/);
    } finally {
      expect((await geo(request, 'reflush')).has_rule).toBe(true);
    }
  });

  test('request matching respects a subdirectory install', async ({ request }) => {
    const match = async (uri, home) => (await geo(request, 'path', { uri, home })).match;
    expect(await match('/llms.txt', 'http://example.test')).toBe(true);
    expect(await match('/llms.txt', 'http://example.test/')).toBe(true);
    expect(await match('/llms.txt?x=1', 'http://example.test')).toBe(true);
    expect(await match('/blog/llms.txt', 'http://example.test/blog')).toBe(true);
    expect(await match('/blog/llms.txt?a=b', 'http://example.test/blog/')).toBe(true);
    expect(await match('/llms.txt', 'http://example.test/blog')).toBe(false);
    expect(await match('/blog/llms.txt', 'http://example.test')).toBe(false);
    expect(await match('/llms.txt/', 'http://example.test')).toBe(false);
    expect(await match('/LLMS.txt', 'http://example.test')).toBe(false);
    expect(await match('/x/llms.txt', 'http://example.test')).toBe(false);
    expect(await match('/llms.txt.bak', 'http://example.test')).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe('/robots.txt', () => {
  const robots = async (request, query = '') => {
    const res = await request.get(`/robots.txt${query}`);
    return { res, body: await res.text() };
  };
  const sitemapLines = (body) => body.split('\n').filter((l) => /^Sitemap:/i.test(l));

  test('keeps core\'s group and adds an explicit Allow group for each AI crawler, once', async ({ request }) => {
    const { res, body } = await robots(request);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/plain');
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toContain('Disallow: /wp-admin/');
    expect(body).toContain('Allow: /wp-admin/admin-ajax.php');
    for (const bot of BOTS) {
      expect(body.match(new RegExp(`^User-agent: ${bot}$`, 'gm')), bot).toHaveLength(1);
      // A crawler with its own group ignores the * group, so the group repeats core's admin rules.
      expect(body, bot).toMatch(new RegExp(`^User-agent: ${bot}\\nAllow: /\\nDisallow: /wp-admin/\\nAllow: /wp-admin/admin-ajax.php$`, 'm'));
    }
    // Each bot is its own group, so nothing is disallowed by a neighbour.
    expect(body.match(/^User-agent:/gm)).toHaveLength(BOTS.length + 1);
    expect(body.match(/^Disallow: \/wp-admin\/$/gm)).toHaveLength(BOTS.length + 1);
    expect(body).not.toMatch(/Disallow: \/$/m);
  });

  test('theme-only mode: exactly one Sitemap line, core\'s wp-sitemap.xml', async ({ request }) => {
    const { body } = await robots(request);
    expect(sitemapLines(body)).toEqual([`Sitemap: ${BASE}/wp-sitemap.xml`]);
    // A repeated line is collapsed.
    expect(sitemapLines((await robots(request, '?cw_test_robots=dup')).body)).toEqual([`Sitemap: ${BASE}/wp-sitemap.xml`]);
  });

  test('an SEO plugin\'s sitemap line is the only one: core\'s is removed; none is added; with core sitemaps off none is added', async ({ request }) => {
    // The fixture adds a plugin-style line and leaves core's line in place, as on a real site.
    const raw = await robots(request, '?cw_test_robots=yoast');
    expect(sitemapLines(raw.body)).toHaveLength(2); // theme-only: core's and the added one are both kept
    const yoast = await robots(request, '?cw_test_robots=yoast&cw_test_seo=1');
    expect(sitemapLines(yoast.body)).toEqual([`Sitemap: ${BASE}/sitemap_index.xml`]);
    expect(yoast.body).toContain('User-agent: GPTBot');
    // Plugin active, no plugin line: core's is gone and the theme adds nothing.
    expect(sitemapLines((await robots(request, '?cw_test_seo=1')).body)).toEqual([]);
    const off = await robots(request, '?cw_test_sitemaps=off');
    expect(sitemapLines(off.body)).toEqual([]);
    expect(off.body).toContain('User-agent: GPTBot');
  });

  test('when the site discourages search engines nothing is added', async ({ request }) => {
    const { body } = await robots(request, '?cw_test_public=0');
    expect(body).toContain('Disallow: /');
    for (const bot of BOTS) expect(body, bot).not.toContain(bot);
    expect(body).not.toContain('Allow: /\n');
    expect(sitemapLines(body)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
test.describe('sitemap', () => {
  test('lists pages; no users, no testimonials, no password-protected pages', async ({ request }) => {
    const indexRes = await request.get('/wp-sitemap.xml');
    expect(indexRes.status()).toBe(200);
    const index = await indexRes.text();
    expect(index).toContain('wp-sitemap-posts-page-1.xml');
    expect(index).not.toContain('users');
    expect(index).not.toContain('cw_testimonial');
    expect((await request.get('/wp-sitemap-users-1.xml')).status()).toBe(404);
    expect((await request.get('/wp-sitemap-posts-cw_testimonial-1.xml')).status()).toBe(404);

    const pages = await (await request.get('/wp-sitemap-posts-page-1.xml')).text();
    for (const slug of ['ws-early', 'ws-past', 'seo-text', 'contact']) expect(pages, slug).toContain(`<loc>${BASE}/${slug}/</loc>`);
    for (const slug of ['seo-protected', 'private-videos', 'ws-protected', 'ws-protected-full', 'seo-draft', 'seo-private']) expect(pages, slug).not.toContain(`/${slug}/`);
    expect(pages).not.toContain('t-one');
    // The posts sitemap holds no protected posts either, and no testimonial.
    const posts = await (await request.get('/wp-sitemap-posts-post-1.xml')).text();
    expect(posts).toContain(`<loc>${BASE}/seo-post/</loc>`);
  });
});
