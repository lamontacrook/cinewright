import { test, expect } from '@playwright/test';

const NOTICE_WORDS = ['Warning:', 'Notice:', 'Deprecated:', 'Fatal error:'];
const SCRIPT_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const textOf = (html) => html.replace(/<[^>]+>/g, '');

/** Fetches a page and returns { html, scripts, doc, graph } with the JSON-LD parsed. */
async function load(request, path) {
  const res = await request.get(path);
  const html = await res.text();
  for (const w of NOTICE_WORDS) expect(textOf(html), `${path} shows ${w}`).not.toContain(w);
  const scripts = [...html.matchAll(SCRIPT_RE)].map((m) => m[1]);
  const doc = scripts.length === 1 ? JSON.parse(scripts[0]) : null;
  return { html, scripts, doc, graph: doc ? doc['@graph'] : [], status: res.status() };
}
const types = (graph) => graph.map((n) => n['@type']);
const find = (graph, type) => graph.find((n) => n['@type'] === type);
const findAll = (graph, type) => graph.filter((n) => n['@type'] === type);

/** Every leaf value in a JSON value, with its path. */
function leaves(value, path = '$', out = []) {
  if (Array.isArray(value)) value.forEach((v, i) => leaves(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => leaves(v, `${path}.${k}`, out));
  else out.push([path, value]);
  return out;
}
/** Every `{ "@id": ... }` reference (an object whose only key is @id). */
function refs(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => refs(v, out));
  else if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === '@id') out.push(value['@id']);
    else Object.values(value).forEach((v) => refs(v, out));
  }
  return out;
}

const PAGES = [
  '/', '/contact/', '/newsletter/', '/dancing-in-the-streets/', '/private-videos/',
  '/ws-full/', '/ws-undated/', '/ws-past/', '/ws-past-full/', '/ws-expired/', '/ws-badend/', '/ws-protected/', '/ws-protected-full/',
  '/sch-noprice/', '/sch-xss/', '/sch-parent/', '/sch-parent/sch-child/', '/sch-parent/sch-child/sch-grand/',
  '/category/uncategorized/', '/?s=film', '/no-such-page-xyz/',
  '/?cw_test_seo=1', '/ws-full/?cw_test_seo=1',
];

test.describe('every page', () => {
  for (const path of PAGES) {
    test(`${path}: one script, valid, references resolve, no empty or placeholder values`, async ({ request }) => {
      const { html, scripts, doc, graph } = await load(request, path);
      expect(scripts.length, `${path} JSON-LD scripts`).toBe(1);
      expect(doc['@context']).toBe('https://schema.org');
      expect(Array.isArray(graph) && graph.length > 0).toBe(true);
      // In <head>, before <body>.
      expect(html.indexOf('application/ld+json')).toBeLessThan(html.indexOf('<body'));
      // Unique, resolvable ids.
      const ids = graph.map((n) => n['@id']).filter(Boolean);
      expect(new Set(ids).size, `${path} duplicate @id`).toBe(ids.length);
      for (const ref of refs(graph)) expect(ids, `${path} dangling ${ref}`).toContain(ref);
      // No empty, null or placeholder values anywhere.
      for (const [p, v] of leaves(graph)) {
        expect(v, `${path} ${p}`).not.toBeNull();
        expect(v, `${path} ${p}`).not.toBe('');
        if (typeof v === 'string') {
          expect(v.trim(), `${path} ${p}`).not.toBe('');
          expect(v.toLowerCase(), `${path} ${p}`).not.toContain('placeholder');
        }
      }
      const walk = (n, p) => {
        if (Array.isArray(n)) { expect(n.length, `${path} ${p} empty array`).toBeGreaterThan(0); n.forEach((x, i) => walk(x, `${p}[${i}]`)); }
        else if (n && typeof n === 'object') { expect(Object.keys(n).length, `${path} ${p} empty object`).toBeGreaterThan(0); Object.entries(n).forEach(([k, v]) => walk(v, `${p}.${k}`)); }
      };
      walk(graph, '$');
    });
  }
});

test.describe('global nodes', () => {
  test('home has Organization, Person, WebSite and WebPage, and no BreadcrumbList', async ({ request }) => {
    const { graph } = await load(request, '/');
    for (const t of ['Organization', 'Person', 'WebSite', 'WebPage']) expect(types(graph), t).toContain(t);
    expect(types(graph)).not.toContain('BreadcrumbList');
    const org = find(graph, 'Organization');
    const home = org.url;
    expect(home).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    expect(org['@id']).toBe(`${home}#org`);
    expect(org.name).toBe('Cinewright');
    expect(org.logo).toContain('/assets/img/logo.webp');
    expect(org.sameAs).toEqual(['https://www.instagram.com/cinewright/', 'https://www.facebook.com/cinewrightworkshops']);
    expect(org.founder).toBeUndefined();
    expect(org.foundingDate).toBeUndefined();
    const person = find(graph, 'Person');
    expect(person['@id']).toBe(`${home}#founder`);
    expect(person.name).toBe('Tom Donohue');
    expect(person.sameAs).toEqual(['https://www.mainemedia.edu/faculty/list/tom-donohue/']);
    expect(person.affiliation).toEqual({ '@id': `${home}#org` });
    const site = find(graph, 'WebSite');
    expect(site['@id']).toBe(`${home}#site`);
    expect(site.url).toBe(home);
    expect(site.name).toBe('Cinewright');
    expect(site.publisher).toEqual({ '@id': `${home}#org` });
    expect(site.potentialAction).toBeUndefined();
    const page = find(graph, 'WebPage');
    expect(page['@id']).toBe(`${home}#webpage`);
    expect(page.url).toBe(home);
    expect(page.isPartOf).toEqual({ '@id': `${home}#site` });
    expect(page.about).toEqual({ '@id': `${home}#org` });
    expect(page.inLanguage).toBe('en-US');
    expect(page.dateModified).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\+|-)\d\d:\d\d$/);
    expect(page.primaryImageOfPage).toBeUndefined();
  });

  test('a custom logo takes precedence, and cleared social links are left out', async ({ request }) => {
    const { graph } = await load(request, '/?cw_test_logo=1');
    expect(find(graph, 'Organization').logo).toContain('cw-test-hero');
    const bare = await load(request, '/?cw_test_social=empty');
    expect(find(bare.graph, 'Organization').sameAs).toBeUndefined();
  });

  test('founder and founding date appear only when the owner sets them', async ({ request }) => {
    const { graph } = await load(request, '/?cw_test_org=founder');
    const home = find(graph, 'Organization').url;
    expect(find(graph, 'Organization').founder).toEqual({ '@id': `${home}#founder` });
    expect(find(graph, 'Organization').foundingDate).toBe('2005');
    expect(find(graph, 'Person').affiliation).toBeUndefined();
  });

  test('with the name cleared there is no Person and no dangling reference', async ({ request }) => {
    const { graph } = await load(request, '/?cw_test_org=noname');
    expect(types(graph)).not.toContain('Person');
    const ids = graph.map((n) => n['@id']).filter(Boolean);
    for (const ref of refs(graph)) expect(ids).toContain(ref);
    expect(find(graph, 'Organization').founder).toBeUndefined();
  });

  test('inner pages: WebPage with isPartOf and a BreadcrumbList; about only on home', async ({ request }) => {
    const { graph } = await load(request, '/contact/');
    const org = find(graph, 'Organization');
    const home = org.url;
    const page = find(graph, 'WebPage');
    expect(page['@id']).toBe(`${home}contact/#webpage`);
    expect(page.name).toBe('Contact');
    expect(page.isPartOf).toEqual({ '@id': `${home}#site` });
    expect(page.about).toBeUndefined();
    expect(page.breadcrumb).toEqual({ '@id': `${home}contact/#breadcrumb` });
    const crumbs = find(graph, 'BreadcrumbList');
    expect(crumbs['@id']).toBe(`${home}contact/#breadcrumb`);
    expect(crumbs.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: home },
      { '@type': 'ListItem', position: 2, name: 'Contact' },
    ]);
  });

  test('hierarchical pages list their ancestors, parent first', async ({ request }) => {
    const { graph } = await load(request, '/sch-parent/sch-child/sch-grand/');
    const home = find(graph, 'Organization').url;
    const list = find(graph, 'BreadcrumbList').itemListElement;
    expect(list.map((i) => i.position)).toEqual([1, 2, 3, 4]);
    expect(list.map((i) => i.name)).toEqual(['Home', 'Schema parent', 'Schema child', 'Schema grandchild']);
    expect(list.slice(0, 3).map((i) => i.item)).toEqual([home, `${home}sch-parent/`, `${home}sch-parent/sch-child/`]);
    expect(list[3].item).toBeUndefined();
  });

  test('archives are a CollectionPage with a breadcrumb; search and 404 only have the global nodes', async ({ request }) => {
    const cat = await load(request, '/category/uncategorized/');
    const home = find(cat.graph, 'Organization').url;
    const page = find(cat.graph, 'CollectionPage');
    expect(page.url).toBe(`${home}category/uncategorized/`);
    expect(page.name).toBe('Uncategorized');
    expect(types(cat.graph)).not.toContain('WebPage');
    expect(find(cat.graph, 'BreadcrumbList').itemListElement.map((i) => i.name)).toEqual(['Home', 'Uncategorized']);
    for (const path of ['/?s=film', '/no-such-page-xyz/']) {
      const r = await load(request, path);
      expect(types(r.graph).sort(), path).toEqual(['Organization', 'Person', 'WebSite']);
    }
  });

  test('the cw_schema_graph filter can add nodes; empty values it adds are dropped', async ({ request }) => {
    const { graph } = await load(request, '/?cw_test_graph=extra');
    const extra = graph.find((n) => n['@type'] === 'Thing');
    expect(extra.name).toBe('Extra node');
    expect('description' in extra).toBe(false);
  });

  test('nothing is printed in feeds or embeds', async ({ request }) => {
    for (const path of ['/feed/', '/ws-full/embed/']) {
      const res = await request.get(path);
      expect((await res.text()).includes('application/ld+json'), path).toBe(false);
    }
  });
});

test.describe('workshop Event', () => {
  test('the full workshop has an Event with the fixture facts', async ({ request }) => {
    const { graph } = await load(request, '/ws-full/');
    const home = find(graph, 'Organization').url;
    const url = `${home}ws-full/`;
    const ev = find(graph, 'Event');
    expect(ev['@id']).toBe(`${url}#event`);
    expect(ev.name).toBe('Workshop full');
    expect(ev.url).toBe(url);
    expect(ev.startDate).toBe('2099-03-02');
    expect(ev.endDate).toBe('2099-03-09');
    expect(ev.location).toEqual({ '@type': 'Place', name: 'Test place F' });
    expect(ev.eventStatus).toBe('https://schema.org/EventScheduled');
    expect(ev.eventAttendanceMode).toBeUndefined();
    expect(ev.organizer).toEqual({ '@id': `${home}#org` });
    expect(ev.maximumAttendeeCapacity).toBe(7);
    expect(ev.description).toBe('Full summary sentence.');
    expect(ev.offers).toEqual({ '@type': 'Offer', price: '5100', priceCurrency: 'USD', url });
    expect(ev.offers.availability).toBeUndefined();
    expect(typeof ev.image === 'string' ? ev.image : ev.image[0]).toMatch(/cw-test-hero/);
    const page = find(graph, 'WebPage');
    expect(page.mainEntity).toEqual({ '@id': `${url}#event` });
    expect(page.primaryImageOfPage.url).toMatch(/cw-test-hero/);
    expect(types(graph)).not.toContain('VideoObject');
    expect(find(graph, 'BreadcrumbList').itemListElement.map((i) => i.name)).toEqual(['Home', 'Workshop full']);
  });

  test('the empty workshop has no Event and no leftovers', async ({ request }) => {
    const { graph } = await load(request, '/ws-undated/');
    expect(types(graph)).not.toContain('Event');
    expect(find(graph, 'WebPage').mainEntity).toBeUndefined();
  });

  test('date and place but no price: an Event with no offers', async ({ request }) => {
    const { graph } = await load(request, '/sch-noprice/');
    const ev = find(graph, 'Event');
    expect(ev.startDate).toBe('2099-04-01');
    expect(ev.location.name).toBe('Test place N');
    expect(ev.offers).toBeUndefined();
    expect(ev.maximumAttendeeCapacity).toBeUndefined();
    expect(ev.description).toBeUndefined();
    expect(ev.image).toBeUndefined();
  });

  test('a price with no stored currency gives an Event without offers', async ({ request }) => {
    const ev = find((await load(request, '/ws-full/?cw_test_nocurrency=1')).graph, 'Event');
    expect(ev.startDate).toBe('2099-03-02');
    expect(ev.offers).toBeUndefined();
  });

  test('an end date before the start is left out', async ({ request }) => {
    const ev = find((await load(request, '/ws-badend/')).graph, 'Event');
    expect(ev.startDate).toBe('2099-06-10');
    expect(ev.endDate).toBeUndefined();
  });

  test('a past workshop keeps real past dates, and one marked past with a future date has no Event', async ({ request }) => {
    const expired = find((await load(request, '/ws-expired/')).graph, 'Event');
    expect(expired.startDate).toBe('2020-01-03');
    expect(expired.endDate).toBe('2020-01-10');
    expect(expired.eventStatus).toBe('https://schema.org/EventScheduled');
    for (const path of ['/ws-past/', '/ws-past-full/']) {
      const { graph } = await load(request, path);
      const scheduledFuture = graph.filter((n) => n['@type'] === 'Event' && n.eventStatus === 'https://schema.org/EventScheduled' && n.startDate > new Date().toISOString().slice(0, 10));
      expect(scheduledFuture, path).toEqual([]);
      expect(types(graph), path).not.toContain('Event');
    }
  });

  test('a title with a closing script tag still gives parseable JSON', async ({ request }) => {
    const { html, scripts, graph } = await load(request, '/sch-xss/');
    expect(scripts.length).toBe(1);
    expect(scripts[0]).not.toMatch(/<\/script/i);
    expect(scripts[0]).not.toContain('<');
    expect(find(graph, 'Event').name).toBe('Evil </script><script>alert(1)</script> workshop');
    expect(html.match(SCRIPT_RE).length).toBe(1);
  });

  test('password-protected workshops give no Event and leak nothing', async ({ request }) => {
    const leaks = {
      '/ws-protected/': ['Test place P', '1111', 'Protected summary', '2099-07', 'cw-test-password'],
      '/ws-protected-full/': ['Test place R', '2222', 'Locked summary', 'Locked body', '2097-02', 'cw-test-hero', 'cw-test-password'],
      '/private-videos/': ['cw-test-password'],
    };
    for (const [path, words] of Object.entries(leaks)) {
      const { scripts, graph } = await load(request, path);
      expect(types(graph), path).not.toContain('Event');
      expect(types(graph), path).not.toContain('VideoObject');
      const page = find(graph, 'WebPage');
      expect(page, path).toBeTruthy();
      expect(page.primaryImageOfPage, path).toBeUndefined();
      expect(page.mainEntity, path).toBeUndefined();
      expect(page.description, path).toBeUndefined();
      expect(types(graph), path).toContain('BreadcrumbList');
      for (const w of words) expect(scripts[0], `${path} leaks ${w}`).not.toContain(w);
    }
  });
});

test.describe('VideoObject', () => {
  test('only testimonials with poster, title, Vimeo id and a stored video date, on the front page', async ({ request }) => {
    const { graph } = await load(request, '/');
    const videos = findAll(graph, 'VideoObject');
    expect(videos.map((v) => v.embedUrl).sort()).toEqual(['https://player.vimeo.com/video/12345678', 'https://player.vimeo.com/video/34567890']);
    const one = videos.find((v) => v.embedUrl.endsWith('12345678'));
    expect(one.name).toBe('Quote one');
    expect(one.thumbnailUrl).toMatch(/cw-test-hero/);
    expect(one.uploadDate).toBe('2024-05-06');
    expect(one.contentUrl).toBeUndefined();
    expect(one.description).toBe('First quote text with a few words.');
    // The undated video (t-two) and the quote without a video (t-three) are left out.
    expect(videos.some((v) => v.name === 'Quote two' || v.name === 'Quote three')).toBe(false);
    const page = find(graph, 'WebPage');
    expect(page.video.map((r) => r['@id']).sort()).toEqual(videos.map((v) => v['@id']).sort());
  });

  test('a video date in the future is not used; no testimonials, no VideoObject', async ({ request }) => {
    const future = await load(request, '/?cw_test_vdate=future');
    expect(findAll(future.graph, 'VideoObject').map((v) => v.name)).toEqual(['Video only']);
    const none = await load(request, '/?cw_test_home=notest');
    expect(types(none.graph)).not.toContain('VideoObject');
    expect(find(none.graph, 'WebPage').video).toBeUndefined();
  });

  test('no other page prints a VideoObject', async ({ request }) => {
    for (const path of ['/contact/', '/ws-full/', '/category/uncategorized/']) {
      expect(types((await load(request, path)).graph), path).not.toContain('VideoObject');
    }
  });
});

test.describe('SEO plugin coexistence', () => {
  test('with an SEO plugin active the theme prints only the Event, with an inline organizer', async ({ request }) => {
    const { graph } = await load(request, '/ws-full/?cw_test_seo=1');
    expect(types(graph)).toEqual(['Event']);
    const ev = graph[0];
    expect(ev.startDate).toBe('2099-03-02');
    expect(ev.organizer['@type']).toBe('Organization');
    expect(ev.organizer.name).toBe('Cinewright');
    expect(ev.organizer.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    expect(Object.keys(ev.organizer).sort()).toEqual(['@type', 'name', 'url']);
    expect(refs(graph)).toEqual([]);
  });

  test('on the front page it prints only the VideoObjects; elsewhere nothing', async ({ request }) => {
    const home = await load(request, '/?cw_test_seo=1');
    expect([...new Set(types(home.graph))]).toEqual(['VideoObject']);
    expect(refs(home.graph)).toEqual([]);
    for (const path of ['/contact/?cw_test_seo=1', '/ws-undated/?cw_test_seo=1', '/?s=film&cw_test_seo=1']) {
      const res = await request.get(path);
      expect((await res.text()).includes('application/ld+json'), path).toBe(false);
    }
  });

  test('without an SEO plugin the theme prints the full graph', async ({ request }) => {
    const { graph } = await load(request, '/ws-full/');
    expect(types(graph)).toEqual(expect.arrayContaining(['Organization', 'Person', 'WebSite', 'WebPage', 'BreadcrumbList', 'Event']));
  });
});
