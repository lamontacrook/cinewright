import { test, expect } from '@playwright/test';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// Content conversion (pure Node) and the importer (driven through test-only endpoints in
// fixtures.php, because the default test server is anonymous and the importer needs an
// administrator, an editor and a nonce).

const ROOT = resolve(import.meta.dirname, '..', '..');
const CONTENT = resolve(ROOT, 'wp-theme/cinewright/content');
const inventory = JSON.parse(readFileSync(resolve(ROOT, 'docs/wp/inventory.json'), 'utf8')).pages;
const manifest = JSON.parse(readFileSync(resolve(CONTENT, 'manifest.json'), 'utf8'));
const read = (f) => readFileSync(resolve(CONTENT, f), 'utf8');

const blk = (name, inner) => `<!-- wp:${name} -->\n${inner}\n<!-- /wp:${name} -->`;
const para = (t) => blk('paragraph', `<p>${t}</p>`);
const entry = (slug, extra = {}) => ({ slug, title: slug, post_type: 'page', template: '', file: `${slug}.html`, meta: {}, status: 'ready', issues: [], ...extra });

/** Calls the importer test endpoint. */
async function imp(request, q) {
  const res = await request.post('/?cw_test_imp=1', { form: { q: JSON.stringify(q) } });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`endpoint did not return JSON: ${text.slice(0, 400)}`); }
}
const run = (request, q) => imp(request, { op: 'run', as: 'admin', nonce: 'good', ...q });
const reset = (request, slugs = [], titles = []) => imp(request, { op: 'reset', slugs, titles });
const key = (slug, type = 'page') => `${type}:${slug}`;

test.describe('content conversion (no WordPress)', () => {
  test('every inventory slug is in the manifest, once, in inventory order', () => {
    expect(manifest.map((m) => m.slug)).toEqual(inventory.map((p) => p.slug));
    expect(inventory.length).toBe(41);
  });

  test('manifest entries have the documented shape', () => {
    for (const m of manifest) {
      expect(Object.keys(m).sort(), m.slug).toEqual(['file', 'issues', 'meta', 'post_type', 'slug', 'status', 'template', 'title']);
      expect(['ready', 'needs-review', 'skip'], m.slug).toContain(m.status);
      expect(['page', 'post'], m.slug).toContain(m.post_type);
      expect(Array.isArray(m.issues), m.slug).toBe(true);
      if (m.status === 'skip') {
        expect(m.file, m.slug).toBeNull();
        expect(m.issues.length, `${m.slug} needs a reason`).toBeGreaterThan(0);
      } else {
        expect(m.file, m.slug).toMatch(/^[a-z0-9-]+\.html$/);
        expect(existsSync(resolve(CONTENT, m.file)), m.slug).toBe(true);
      }
      if (m.status === 'needs-review') expect(m.issues.length, m.slug).toBeGreaterThan(0);
      // Facts are never carried: only a verbatim summary and the past flag.
      expect(Object.keys(m.meta).filter((k) => !['_cw_summary', '_cw_status'].includes(k)), m.slug).toEqual([]);
    }
  });

  test('skipped, review and ready entries follow the rulings', () => {
    const by = Object.fromEntries(manifest.map((m) => [m.slug, m]));
    const skip = ['index', 'oceanwp-library-footer', 'oceanwp-library-header', 'elementor-hf-argentina', 'elementor-hf-subscribe-now', 'slide-anything-test', 'videos-2', '4-week-doc-school-private', 'blog', 'category-buenos-aires', 'tag-buenos-aires', 'tag-cinematography', 'tag-documentary', 'tag-tango', 'tag-workshops'];
    for (const s of skip) expect(by[s].status, s).toBe('skip');
    expect(by.index.issues[0]).toMatch(/front-page template/);
    expect(by['category-buenos-aires'].issues[0]).toBe('archive, rendered by the theme');
    for (const s of ['ciff', 'cinewright', 'rearwindowseries', 'registration-doc-school', 'newsletter', 'contact', 'backwindow', 'spain']) expect(by[s].status, s).toBe('needs-review');
    expect(by['sea-kayaking-mmw'].status).toBe('needs-review');
    expect(by['sea-kayaking-mmw'].issues).toContain('overlaps /kayaking/; owner decides which to keep');
    expect(by['india-up-close'].issues.join(' ')).toMatch(/pasted script text/);
    expect(by.ciff.issues.join(' ')).toMatch(/raw HTML/);
    expect(by.cinewright.issues.join(' ')).toMatch(/video-only/);
    expect(by.rearwindowseries.issues.join(' ')).toMatch(/duplicated content: repeats the text of \/backwindow\//);
    expect(by.backwindow.issues.join(' ')).toMatch(/dead internal link: \/whorkshops\//);
    expect(by['registration-doc-school'].issues).toContain('keeps Forminator payment form; import by hand');
    expect(read('registration-doc-school.html')).toContain('[forminator_form id="1990"]');
    expect(by.newsletter.issues.join(' ')).toMatch(/\[newsletter\]/);
    // Task 15: the contact page gets the contact template from the manifest; the newsletter page keeps the plain one.
    expect(by.contact.template).toBe('templates/contact.php');
    expect(by.contact.issues).not.toContain('template assigned by the theme');
    expect(by.newsletter.template).toBe('');
    expect(by.newsletter.issues).toContain('template assigned by the theme');
    expect(by.calendar.template).toBe('templates/calendar.php');
    expect(by.calendar.status).toBe('needs-review');
    expect(by.calendar.issues).toContain('calendar template lists workshops; captured entries are past and need entering as workshop details');
    for (const s of ['backwindow', 'embrace', 'production-splash-page', 'rearwindowseries']) expect(by[s].template, s).toBe('templates/production.php');
    expect(by['dancing-in-the-streets'].post_type).toBe('post');
    expect(by.spain.template).toBe('templates/workshop.php');
    expect(by['artist-way'].template).toBe('templates/workshop.php');
    expect(by.contact.template).toBe('templates/contact.php');
    // Past status only where the inventory says so; never any other meta.
    for (const p of inventory) {
      const m = by[p.slug];
      if (m.meta._cw_status) expect(p.past, p.slug).toBe(true);
    }
  });

  test('content files are lean, safe block markup with no second h1', () => {
    for (const m of manifest.filter((x) => x.file)) {
      const html = read(m.file);
      expect(html.length, m.file).toBeLessThan(60000);
      expect(html, m.file).not.toMatch(/<(script|iframe|style|object|embed|form|input)\b/i);
      expect(html, m.file).not.toMatch(/\son[a-z]+\s*=/i);
      expect(html, m.file).not.toMatch(/javascript:|data:[a-z]+\/[a-z]+;base64/i);
      expect(html, m.file).not.toMatch(/\sstyle=/i);
      expect(html, m.file).not.toMatch(/<h1\b/i);
      expect(html, m.file).not.toMatch(/elementor/i);
      expect(html, m.file).not.toMatch(/https?:\/\/(www\.)?cinewright\.com(?!\/wp-content\/uploads\/)/i); // internal links are root-relative
      // every block comment is balanced
      const opens = [...html.matchAll(/<!-- wp:([a-z-]+)[ \-]/g)].length;
      const closes = [...html.matchAll(/<!-- \/wp:([a-z-]+) -->/g)].length;
      expect(opens, m.file).toBe(closes);
    }
  });

  test('text is copied verbatim, typos included', () => {
    expect(read('spain.html')).toContain('Beginer to intermediate');
    expect(read('spain.html')).toContain('curriculmn');
    expect(read('spain.html')).toContain('costal');
    const spain = JSON.parse(readFileSync(resolve(ROOT, 'stardust/current/pages/spain.json'), 'utf8'));
    const words = (s) => s.replace(/&#9[13];/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
    const out = words(read('spain.html'));
    for (const line of spain.body.slice(0, 12)) {
      const first = line.replace(/\s+/g, ' ').trim().slice(0, 60);
      expect(out, line.slice(0, 40)).toContain(first);
    }
  });

  test('videos are plain URLs on their own line; images keep alt and uploads URLs', () => {
    expect(read('what-is-a-cinewright-2.html')).toContain('<p>https://vimeo.com/699840798</p>');
    expect(read('dancing-in-the-streets.html')).toContain('<p>https://www.youtube.com/watch?v=7g18rsXKto4</p>');
    expect(read('spain.html')).toMatch(/<img src="https:\/\/cinewright\.com\/wp-content\/uploads\/2023\/01\/desola[^"]+" alt="" width="1024" height="683"\/>/);
    expect(read('dancing-in-the-streets.html')).toContain('<a href="/argentina/">Buenos Aires</a>');
  });

  test('testimonials.json holds the captured home page quotes, verbatim', () => {
    const t = JSON.parse(read('testimonials.json'));
    expect(t.length).toBe(6);
    expect(t.filter((x) => x.quote).map((x) => x.attribution)).toEqual(['David Jester', 'Gaetan Pelletier', 'Sharon Hughes']);
    expect(t.filter((x) => x.vimeo_id).map((x) => x.vimeo_id)).toEqual(['699437002', '699376626', '699378058']);
    const home = JSON.parse(readFileSync(resolve(ROOT, 'stardust/current/pages/index.json'), 'utf8')).body.join('\n');
    for (const x of t.filter((y) => y.quote)) expect(home).toContain(x.quote);
    for (const x of t.filter((y) => y.poster)) expect(x.poster).toMatch(/^https:\/\/cinewright\.com\/wp-content\/uploads\//);
  });

  test('the converter is up to date with the files on disk', () => {
    execFileSync('node', ['tools/build-content.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
  });
});

test.describe('importer: dry run, safety, writes', () => {
  test.beforeEach(async ({ request }) => {
    await reset(request, ['imp-a', 'imp-b', 'imp-c', 'imp-new', 'imp-post', 'imp-trash', 'artist-way', 'dancing-in-the-streets-imp'], ['Imp quote', 'Imp video', 'Imp two']);
  });

  test('the real manifest validates and every content file passes the safety checks', async ({ request }) => {
    const r = await run(request, { kind: 'real_files' });
    expect(r.result.manifest_error).toBeNull();
    expect(r.result.count).toBe(41);
    // Every ready file is safe. Needs-review files may be refused; the only reasons allowed are a shortcode kept on purpose.
    const ready = manifest.filter((m) => m.status === 'ready').map((m) => m.slug);
    for (const s of ready) expect(r.result.problems[s], s).toBeUndefined();
    for (const [s, why] of Object.entries(r.result.problems)) {
      expect(['newsletter', 'registration-doc-school'], s).toContain(s);
      expect(why).toMatch(/shortcode/i);
    }
    expect(r.result.checked).toBe(manifest.filter((m) => m.file).length);
  });

  test('the dry run writes nothing and describes each entry', async ({ request }) => {
    const before = await run(request, { kind: 'count' });
    const r = await run(request, { kind: 'plan', manifest: 'real' });
    const after = await run(request, { kind: 'count' });
    expect(after.result).toEqual(before.result);
    const rows = Object.fromEntries(r.result.map((x) => [x.slug, x]));
    expect(Object.keys(rows).length).toBe(41);
    const handWork = ['newsletter', 'registration-doc-school']; // the scan refuses a plugin shortcode: hand work
    for (const m of manifest) {
      const row = rows[m.slug];
      if (m.status === 'ready') expect(['create', 'update', 'unchanged'], m.slug).toContain(row.action);
      else if (m.status === 'needs-review' && !handWork.includes(m.slug)) {
        // Importable by choice: selectable, the manifest template kept, the issues carried on the row.
        expect(['create', 'update', 'unchanged'], m.slug).toContain(row.action);
        expect(row.needs_review, m.slug).toBe(true);
        expect(row.issues, m.slug).toEqual(m.issues);
        expect(row.template, m.slug).toBe(m.template);
      } else {
        expect(row.action, m.slug).toBe('skip');
        expect(row.reason, m.slug).toBeTruthy();
        expect(row.selectable, m.slug).toBe(false);
      }
    }
    for (const s of handWork) expect(rows[s].reason, s).toMatch(/shortcode/i);
    expect(rows.contact.template).toBe('templates/contact.php');
    expect(rows.contact.selectable).toBe(true);
    expect(rows['dancing-in-the-streets'].post_type).toBe('post');
    expect(rows['artist-way'].action).toBe('create');
    expect(rows['artist-way'].selectable).toBe(true);
  });

  test('a ready entry replaces the content, sets template and meta, keeps the old content as a revision', async ({ request }) => {
    const old = para('Old Elementor text.');
    const neu = para('New block text.');
    const m = [entry('imp-a', { template: 'templates/workshop.php', meta: { _cw_summary: 'A single captured sentence about this workshop.', _cw_status: 'past' } })];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: old, menu_order: 7, date: '2019-03-04 05:06:07' }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': neu }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.ok).toBe(true);
    expect(r.result.results[0]).toMatchObject({ slug: 'imp-a', outcome: 'updated' });
    const p = r.posts[key('imp-a')];
    expect(p.content.trim()).toBe(neu);
    expect(p.template).toBe('templates/workshop.php');
    expect(p.meta._cw_summary).toBe('A single captured sentence about this workshop.');
    expect(p.meta._cw_status).toBe('past');
    expect(p.revisions.map((x) => x.trim())).toContain(old);
    // nothing but content changes on the post itself
    expect(p).toMatchObject({ status: 'publish', name: 'imp-a', menu_order: 7, parent: 0, title: 'Imp A' });
    expect(p.date).toBe('2019-03-04 05:06:07');
    expect(p.author).toBe(r.result.user);
    expect(p.meta._cw_import_backup ?? null).toBeNull();
  });

  test('running twice leaves one copy and reports unchanged', async ({ request }) => {
    const m = [entry('imp-a')];
    const neu = para('Only once.');
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: para('Before.') }];
    const first = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': neu }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(first.result.results[0].outcome).toBe('updated');
    const revs = first.posts[key('imp-a')].revisions.length;
    const second = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': neu }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(second.result.results[0]).toMatchObject({ outcome: 'unchanged' });
    expect(second.result.results[0].message).toMatch(/unchanged/i);
    const p = second.posts[key('imp-a')];
    expect(p.content.trim()).toBe(neu);
    expect(p.content.split('Only once.').length - 1).toBe(1);
    expect(p.revisions.length).toBe(revs);
    const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': neu } });
    expect(plan.result[0].action).toBe('unchanged');
  });

  test('a missing page is created as a draft, never published', async ({ request }) => {
    const m = [entry('imp-new', { title: 'Imp New' }), entry('imp-post', { title: 'Imp Post', post_type: 'post' })];
    const files = { 'imp-new.html': para('Fresh page.'), 'imp-post.html': para('Fresh post.') };
    const plan = await run(request, { kind: 'plan', manifest: m, files });
    expect(plan.result.map((x) => x.action)).toEqual(['create', 'create']);
    const r = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-new', 'imp-post'], observe: [{ slug: 'imp-new' }, { slug: 'imp-post', type: 'post' }] });
    expect(r.result.results.map((x) => x.outcome)).toEqual(['created', 'created']);
    expect(r.posts[key('imp-new')]).toMatchObject({ status: 'draft', title: 'Imp New', name: 'imp-new' });
    expect(r.posts[key('imp-post', 'post')]).toMatchObject({ status: 'draft', title: 'Imp Post' });
    expect(r.posts[key('imp-new')].content.trim()).toBe(files['imp-new.html']);
    const again = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-new', 'imp-post'], observe: [{ slug: 'imp-new' }] });
    expect(again.result.results.map((x) => x.outcome)).toEqual(['unchanged', 'unchanged']);
    expect(again.posts[key('imp-new')].status).toBe('draft');
  });

  test('only ticked entries are applied', async ({ request }) => {
    const m = [entry('imp-a'), entry('imp-b')];
    const files = { 'imp-a.html': para('A.'), 'imp-b.html': para('B.') };
    const r = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-b'], observe: [{ slug: 'imp-a' }, { slug: 'imp-b' }] });
    expect(r.result.results.map((x) => x.slug)).toEqual(['imp-b']);
    expect(r.posts[key('imp-a')].found).toBe(false);
    expect(r.posts[key('imp-b')].found).toBe(true);
    const none = await run(request, { kind: 'import', manifest: m, files, selected: [], observe: [{ slug: 'imp-a' }] });
    expect(none.result.results).toEqual([]);
    const unknown = await run(request, { kind: 'import', manifest: m, files, selected: ['not-in-manifest'], observe: [] });
    expect(unknown.result.results[0]).toMatchObject({ slug: 'not-in-manifest', outcome: 'skipped' });
  });

  test('a skip entry is never imported and says it is not carried over, with the reason', async ({ request }) => {
    const m = [entry('imp-b', { status: 'skip', file: null, issues: ['archive, rendered by the theme'] })];
    const r = await run(request, { kind: 'import', manifest: m, files: {}, selected: ['imp-b'], observe: [{ slug: 'imp-b' }] });
    expect(r.result.results[0].outcome).toBe('skipped');
    expect(r.result.results[0].message).toMatch(/not carried over.*archive, rendered by the theme/i);
    expect(r.posts[key('imp-b')].found).toBe(false);
  });

  test('a needs-review entry with safe content can be imported by choice: draft, manifest template, issues in the result', async ({ request }) => {
    const issues = ['carousel: image carousel converted to a static gallery', 'button without a link was dropped: "Watch Trailer"'];
    const m = [entry('imp-a', { status: 'needs-review', template: 'templates/contact.php', issues })];
    const files = { 'imp-a.html': para('A.') };
    const plan = await run(request, { kind: 'plan', manifest: m, files });
    expect(plan.result[0]).toMatchObject({ action: 'create', selectable: true, needs_review: true, issues, template: 'templates/contact.php' });
    const r = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0]).toMatchObject({ slug: 'imp-a', outcome: 'created' });
    expect(r.result.results[0].message).toMatch(/marked for review/i);
    expect(r.result.results[0].message).toContain('carousel: image carousel converted to a static gallery');
    const p = r.posts[key('imp-a')];
    expect(p.found).toBe(true);
    expect(p.status).toBe('draft');
    expect(p.template).toBe('templates/contact.php');
    expect(p.content.trim()).toBe(para('A.'));
    // A second run changes nothing.
    const again = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(again.result.results[0].outcome).toBe('unchanged');
  });

  test('an existing page imported from a needs-review entry keeps its status and gets a revision', async ({ request }) => {
    const m = [entry('imp-a', { status: 'needs-review', issues: ['carousel: converted'] })];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: para('Old.') }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('New.') }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('updated');
    const p = r.posts[key('imp-a')];
    expect(p.status).toBe('publish');
    expect(p.content.trim()).toBe(para('New.'));
    expect(p.revisions.map((x) => x.trim())).toContain(para('Old.'));
  });

  test('a needs-review entry whose content keeps a plugin shortcode is refused with the reason and left as hand work', async ({ request }) => {
    const m = [entry('imp-a', { status: 'needs-review', issues: ['keeps Forminator payment form; import by hand'] })];
    const files = { 'imp-a.html': '<!-- wp:paragraph -->\n<p>[forminator_form id="12"]</p>\n<!-- /wp:paragraph -->' };
    const plan = await run(request, { kind: 'plan', manifest: m, files });
    expect(plan.result[0]).toMatchObject({ action: 'skip', selectable: false });
    expect(plan.result[0].reason).toMatch(/shortcode/i);
    const r = await run(request, { kind: 'import', manifest: m, files, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('skipped');
    expect(r.result.results[0].message).toMatch(/shortcode/i);
    expect(r.posts[key('imp-a')].found).toBe(false);
  });

  const unsafe = {
    'an Elementor shortcode': ['[elementor-template id="5"]', /elementor/i],
    'an Elementor shortcode with a capital': ['<p>[Elementor id=1]</p>', /elementor/i],
    'an unknown shortcode': ['<p>[some_plugin id="3"]</p>', /shortcode/i],
    'a closing shortcode': ['<p>[/gallery]</p>', /shortcode/i],
    'a script tag': ['<p>x</p><script>alert(1)</script>', /script/i],
    'an iframe': ['<iframe src="https://example.com"></iframe>', /iframe/i],
    'a style tag': ['<style>p{color:red}</style>', /style/i],
    'an inline event handler': ['<p onclick="x()">x</p>', /event/i],
    'a javascript: URL': ['<p><a href="javascript:alert(1)">x</a></p>', /javascript/i],
    'markup kses would change': ['<p>x</p><marquee>y</marquee>', /allowed|changed|markup/i],
    'a form': ['<form action="/x"><input name="a"></form>', /form/i],
    'a shortcode with a value': ['<p>[foo=bar]</p>', /shortcode/i],
    'a self-closing shortcode': ['<p>[foo/]</p>', /shortcode/i],
    'a shortcode with a value and attributes': ['<p>[foo="a b" x=1]</p>', /shortcode/i],
    'a shortcode inside an ordinary comment': ['<!-- keep [gallery ids="1,2"] -->\n<!-- wp:paragraph -->\n<p>x</p>\n<!-- /wp:paragraph -->', /shortcode/i],
    'a shortcode right after a block comment': ['<!-- wp:paragraph -->[foo]<!-- /wp:paragraph -->', /shortcode/i],
    'an svg with an event handler': ['<svg onload="x()"></svg>', /svg|event/i],
    'a plain svg': ['<svg width="1"><circle/></svg>', /svg/i],
    'an object': ['<object data="x"></object>', /object/i],
    'an embed': ['<embed src="x">', /embed/i],
    'an input': ['<p>x</p><input name="a">', /input/i],
    'a textarea': ['<textarea></textarea>', /textarea/i],
    'a select': ['<select><option>1</option></select>', /select/i],
    'a button element': ['<button>Go</button>', /button/i],
    'a link element': ['<link rel="stylesheet" href="x.css">', /link/i],
    'a meta element': ['<meta http-equiv="refresh" content="0">', /meta/i],
    'a base element': ['<base href="https://example.com/">', /base/i],
    'a frame': ['<frame src="x">', /frame/i],
    'a srcdoc attribute': ['<p srcdoc="x">y</p>', /srcdoc/i],
    'a Custom HTML block': ['<!-- wp:html -->\n<p>x</p>\n<!-- /wp:html -->', /html block/i],
  };
  for (const [name, [content, reason]] of Object.entries(unsafe)) {
    test(`a file containing ${name} is skipped and listed, nothing is written`, async ({ request }) => {
      const m = [entry('imp-a')];
      const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': content }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
      expect(r.result.results[0].outcome).toBe('skipped');
      expect(r.result.results[0].message).toMatch(reason);
      expect(r.posts[key('imp-a')].found).toBe(false);
      const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': content } });
      expect(plan.result[0]).toMatchObject({ action: 'skip', selectable: false });
    });
  }

  test('literal square brackets written as entities are not shortcodes', async ({ request }) => {
    const m = [entry('imp-a')];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Wright &#91;noun&#93;: a craftsman.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('created');
  });

  test('a tampered manifest is refused whole: bad names, enums, unknown meta, fact meta', async ({ request }) => {
    const bad = [
      [entry('imp-a', { file: '../../wp-config.php' }), /file/i],
      [entry('imp-a', { file: 'imp-a.php' }), /file/i],
      [entry('imp-a', { file: 'dir/imp-a.html' }), /file/i],
      [entry('imp-a', { file: 'IMP-A.html' }), /file/i],
      [entry('imp-a', { slug: '../etc' }), /slug/i],
      [entry('imp-a', { status: 'published' }), /status/i],
      [entry('imp-a', { post_type: 'attachment' }), /post_type/i],
      [entry('imp-a', { template: '../../x.php' }), /template/i],
      [entry('imp-a', { meta: { _cw_place: 'Anywhere' } }), /meta/i],
      [entry('imp-a', { meta: { _cw_price: '100' } }), /meta/i],
      [entry('imp-a', { meta: { _cw_status: 'archived' } }), /meta/i],
      [entry('imp-a', { issues: 'none' }), /issues/i],
      [entry('imp-a', { title: 5 }), /title/i],
      [entry('imp-a', { status: 'ready', file: null }), /file/i],
    ];
    for (const [e, re] of bad) {
      const r = await run(request, { kind: 'import', manifest: [e], files: { 'imp-a.html': para('x') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
      expect(r.result.ok, JSON.stringify(e)).toBe(false);
      expect(r.result.error, JSON.stringify(e)).toBe('manifest');
      expect(r.result.message, JSON.stringify(e)).toMatch(re);
      expect(r.posts[key('imp-a')].found).toBe(false);
    }
    const dup = await run(request, { kind: 'import', manifest: [entry('imp-a'), entry('imp-a')], files: {}, selected: ['imp-a'], observe: [] });
    expect(dup.result.error).toBe('manifest');
    const notList = await run(request, { kind: 'import', manifest: { slug: 'imp-a' }, files: {}, selected: [], observe: [] });
    expect(notList.result.error).toBe('manifest');
  });

  test('workshop fact meta is never written', async ({ request }) => {
    const m = [entry('imp-a', { template: 'templates/workshop.php', meta: { _cw_summary: 'One captured sentence for the summary.' } })];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }], seed: [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: 'x', meta: { _cw_place: 'Seeded place' } }] });
    expect(r.result.results[0].outcome).toBe('updated');
    const meta = r.posts[key('imp-a')].meta;
    expect(meta._cw_place).toBe('Seeded place'); // untouched
    for (const k of ['_cw_start_date', '_cw_end_date', '_cw_price', '_cw_currency', '_cw_capacity']) expect(meta[k] ?? null, k).toBeNull();
    expect(meta._cw_summary).toBe('One captured sentence for the summary.');
  });

  test('existing summary and status are not overwritten; template is set when it differs', async ({ request }) => {
    const m = [entry('imp-a', { template: 'templates/workshop.php', meta: { _cw_summary: 'Captured sentence that is quite long enough.', _cw_status: 'past' } })];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: 'x', meta: { _cw_summary: 'Owner wrote this.', _cw_status: 'upcoming', _wp_page_template: 'elementor_header_footer' } }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }], seed });
    const p = r.posts[key('imp-a')];
    expect(p.meta._cw_summary).toBe('Owner wrote this.');
    expect(p.meta._cw_status).toBe('upcoming');
    expect(p.template).toBe('templates/workshop.php');
  });

  test('a page whose template belongs to another theme still updates, and keeps that template when the manifest sets none', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: 'old', meta: { _wp_page_template: 'elementor_header_footer' } }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }], seed });
    expect(r.result.results[0].outcome).toBe('updated');
    expect(r.posts[key('imp-a')].content.trim()).toBe(para('Body.'));
    expect(r.posts[key('imp-a')].template).toBe('elementor_header_footer');
  });

  test('matching: draft, private and pending pages match; trashed ones never do; a post does not match a page', async ({ request }) => {
    const m = [entry('imp-a'), entry('imp-b'), entry('imp-c'), entry('imp-trash'), entry('imp-post')];
    const files = Object.fromEntries(m.map((e) => [e.file, para(`Body ${e.slug}.`)]));
    const seed = [
      { slug: 'imp-a', type: 'page', status: 'draft', title: 'A', content: 'old' },
      { slug: 'imp-b', type: 'page', status: 'private', title: 'B', content: 'old' },
      { slug: 'imp-c', type: 'page', status: 'pending', title: 'C', content: 'old' },
      { slug: 'imp-trash', type: 'page', status: 'publish', trashed: true, title: 'T', content: 'old trash' },
      { slug: 'imp-post', type: 'post', status: 'publish', title: 'P', content: 'old post' },
    ];
    const r = await run(request, { kind: 'import', manifest: m, files, selected: m.map((e) => e.slug), seed, observe: [{ slug: 'imp-a' }, { slug: 'imp-b' }, { slug: 'imp-c' }, { slug: 'imp-trash' }, { slug: 'imp-post' }, { slug: 'imp-post', type: 'post' }] });
    expect(r.result.results.map((x) => x.outcome)).toEqual(['updated', 'updated', 'updated', 'created', 'created']);
    expect(r.posts[key('imp-a')].status).toBe('draft');
    expect(r.posts[key('imp-b')].status).toBe('private');
    expect(r.posts[key('imp-c')].status).toBe('pending');
    // the trashed page keeps its content; a new draft holds the import
    expect(r.posts[key('imp-trash')].status).toBe('draft');
    expect(r.result.trashed_untouched).toBe(true);
    expect(r.posts[key('imp-post', 'post')].content).toBe('old post');
    expect(r.posts[key('imp-post')].status).toBe('draft');
  });

  test('two pages with the same slug are ambiguous and skipped', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [
      { slug: 'imp-b', type: 'page', status: 'publish', title: 'B', content: 'b' },
      { slug: 'imp-a', type: 'page', status: 'publish', title: 'A one', content: 'one' },
      { slug: 'imp-a', type: 'page', status: 'publish', title: 'A two', content: 'two', as_child_of: 'imp-b' },
    ];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('x') }, selected: ['imp-a'], seed });
    expect(r.result.results[0].outcome).toBe('skipped');
    expect(r.result.results[0].message).toMatch(/more than one/i);
  });

  const backups = (meta) => Object.entries(meta).filter(([k]) => k.startsWith('_cw_import_backup')).map(([k, v]) => [k, v]);
  const OLD = 'First old "quoted" \\ content';

  test('a scheduled (future) page matches and keeps its status', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'future', date: '2036-01-02 03:04:05', title: 'Imp A', content: 'old' }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('updated');
    expect(r.posts[key('imp-a')]).toMatchObject({ status: 'future', date: '2036-01-02 03:04:05' });
  });

  test('a page with a parent is refused and the dry run names the parent', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [
      { slug: 'imp-b', type: 'page', status: 'publish', title: 'Parent B', content: 'b' },
      { slug: 'imp-a', type: 'page', status: 'publish', title: 'A', content: 'old', as_child_of: 'imp-b' },
    ];
    const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': para('Body.') }, seed });
    expect(plan.result[0]).toMatchObject({ action: 'skip', selectable: false });
    expect(plan.result[0].reason).toMatch(/parent Parent B \(\/imp-b\/\)/);
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('skipped');
    expect(r.posts[key('imp-a')].content).toBe('old');
  });

  test('two pages with one slug: the dry run lists each candidate with its parent', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [
      { slug: 'imp-b', type: 'page', status: 'publish', title: 'Parent B', content: 'b' },
      { slug: 'imp-a', type: 'page', status: 'publish', title: 'A one', content: 'one' },
      { slug: 'imp-a', type: 'page', status: 'draft', title: 'A two', content: 'two', as_child_of: 'imp-b' },
    ];
    const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': para('x') }, seed });
    expect(plan.result[0].reason).toMatch(/more than one/i);
    expect(plan.result[0].reason).toMatch(/no parent/);
    expect(plan.result[0].reason).toMatch(/parent Parent B/);
  });

  test('a replaced page template is kept once in _cw_import_prev_template and named in the result', async ({ request }) => {
    const m = [entry('imp-a', { template: 'templates/workshop.php' })];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'A', content: 'old', meta: { _wp_page_template: 'elementor_header_footer' } }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    const p = r.posts[key('imp-a')];
    expect(p.template).toBe('templates/workshop.php');
    expect(p.meta._cw_import_prev_template).toBe('elementor_header_footer');
    expect(r.result.results[0].message).toMatch(/elementor_header_footer.*_cw_import_prev_template/);
    // a later template change does not overwrite the first value
    const m2 = [entry('imp-a', { template: 'default' })];
    const r2 = await run(request, { kind: 'import', manifest: m2, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r2.posts[key('imp-a')].meta._cw_import_prev_template).toBe('elementor_header_footer');
  });

  test('with revisions off, the old content goes to _cw_import_backup and the result says so', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: OLD }];
    const one = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Second.') }, seed, selected: ['imp-a'], revisions: false, observe: [{ slug: 'imp-a' }] });
    expect(one.result.results[0].outcome).toBe('updated');
    expect(one.result.results[0].message).toMatch(/_cw_import_backup/);
    expect(one.posts[key('imp-a')].meta._cw_import_backup).toBe(OLD);
    expect(one.posts[key('imp-a')].revisions.length).toBe(0);
  });

  test('a second import with revisions off never loses the content it replaces: the backup is kept, a per-run key holds the new old content', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: OLD }];
    await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Second.') }, seed, selected: ['imp-a'], revisions: false, backup_suffix: 'RUN1' });
    const two = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Third.') }, selected: ['imp-a'], revisions: false, backup_suffix: 'RUN2', observe: [{ slug: 'imp-a' }] });
    expect(two.result.results[0].outcome).toBe('updated');
    const meta = two.posts[key('imp-a')].meta;
    expect(meta._cw_import_backup).toBe(OLD); // untouched
    expect(meta._cw_import_backup_RUN2.trim()).toBe(para('Second.'));
    expect(two.result.results[0].message).toMatch(/_cw_import_backup_RUN2/);
    expect(two.posts[key('imp-a')].content.trim()).toBe(para('Third.'));
  });

  test('when no backup can be stored the entry is skipped and the content is not changed', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: 'Current content.', meta: { _cw_import_backup: 'earlier one', _cw_import_backup_RUN3: 'earlier two' } }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('New.') }, seed, selected: ['imp-a'], revisions: false, backup_suffix: 'RUN3', observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('skipped');
    expect(r.result.results[0].message).toMatch(/could not be kept/i);
    expect(r.posts[key('imp-a')].content).toBe('Current content.');
    expect(r.posts[key('imp-a')].meta._cw_import_backup).toBe('earlier one');
    expect(r.posts[key('imp-a')].meta._cw_import_backup_RUN3).toBe('earlier two');
  });

  test('a revisions limit of 1 prunes the revision, so the previous content is saved in a custom field after the update', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: OLD }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Second.') }, seed, selected: ['imp-a'], revisions: 1, observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].outcome).toBe('updated');
    const p = r.posts[key('imp-a')];
    const recoverable = p.revisions.includes(OLD) || backups(p.meta).some(([, v]) => v === OLD);
    expect(recoverable).toBe(true);
    if (!p.revisions.includes(OLD)) expect(r.result.results[0].message).toMatch(/_cw_import_backup/);
    expect(p.content.trim()).toBe(para('Second.'));
  });

  test('with revisions on and unlimited, the old content is a revision and no backup field is written', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: OLD }];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Second.') }, seed, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.posts[key('imp-a')].revisions).toContain(OLD);
    expect(backups(r.posts[key('imp-a')].meta)).toEqual([]);
  });

  test('a page with Elementor data keeps it; the notice says to deactivate Elementor', async ({ request }) => {
    const m = [entry('imp-a')];
    const seed = [{ slug: 'imp-a', type: 'page', status: 'publish', title: 'Imp A', content: 'x', meta: { _elementor_edit_mode: 'builder', _elementor_data: '[{"id":"1"}]' } }];
    const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': para('Body.') }, seed });
    expect(plan.result[0].elementor).toBe(true);
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    expect(r.result.results[0].message).toMatch(/Elementor must be deactivated/);
    expect(r.posts[key('imp-a')].meta._elementor_edit_mode).toBe('builder');
    expect(r.posts[key('imp-a')].meta._elementor_data).toBe('[{"id":"1"}]');
  });

  test('images under uploads are mapped to attachments; others keep their URL and are reported', async ({ request }) => {
    const info = (await imp(request, { op: 'info' })).result;
    const rel = info.relative; // e.g. 2026/12/cw-test-hero.png
    const small = info.sizeRelative; // e.g. 2026/12/cw-test-hero-300x169.png
    const img = (src, alt = '') => blk('image', `<figure class="wp-block-image size-large"><img src="${src}" alt="${alt}"/></figure>`).replace('<!-- wp:image -->', '<!-- wp:image {"sizeSlug":"large","linkDestination":"none"} -->');
    const content = [
      img(`https://cinewright.com/wp-content/uploads/${rel}`, 'Full'),
      img(`https://cinewright.com/wp-content/uploads/${small}`, 'Resized'),
      img(`https://cinewright.com/wp-content/uploads/${rel.replace('cw-test-hero', 'cw-test-hero-e1664381245796-571x600')}`, 'Edited and resized'),
      img('https://cinewright.com/wp-content/uploads/2001/01/not-in-the-library.jpg', 'Missing'),
      img('https://www.mainemedia.edu/wp-content/uploads/2017/12/elsewhere.jpg', 'Elsewhere'),
      para('<a href="https://cinewright.com/wp-content/uploads/2001/01/waiver.pdf">Waiver</a>'),
    ].join('\n\n');
    const m = [entry('imp-a')];
    const r = await run(request, { kind: 'import', manifest: m, files: { 'imp-a.html': content }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] });
    const res = r.result.results[0];
    expect(res.outcome).toBe('created');
    const stored = r.posts[key('imp-a')].content;
    const id = info.id;
    expect(stored).toContain(`"id":${id}`);
    expect(stored).toMatch(new RegExp(`class="wp-image-${id}"`));
    // all three variants of the library image are mapped; the two others are not
    expect((stored.match(new RegExp(`class="wp-image-${id}"`, 'g')) || []).length).toBe(3);
    expect((stored.match(/"id":\d+/g) || []).length).toBe(3);
    expect(stored).not.toContain('cinewright.com/wp-content/uploads');
    expect(stored).toContain(`${info.baseurl}/2001/01/not-in-the-library.jpg`);
    expect(stored).toContain(`${info.baseurl}/2001/01/waiver.pdf`);
    expect(stored).toContain('https://www.mainemedia.edu/wp-content/uploads/2017/12/elsewhere.jpg');
    expect(res.images).toMatchObject({ mapped: 3 });
    expect(res.images.unmapped.sort()).toEqual([`${info.baseurl}/2001/01/not-in-the-library.jpg`, 'https://www.mainemedia.edu/wp-content/uploads/2017/12/elsewhere.jpg'].sort());
    const plan = await run(request, { kind: 'plan', manifest: m, files: { 'imp-a.html': content } });
    expect(plan.result[0].images).toMatchObject({ mapped: 3 });
    expect(plan.result[0].action).toBe('unchanged'); // already imported with the same mapping
  });

  test('a request without a valid nonce, or from an editor or a visitor, changes nothing', async ({ request }) => {
    const m = [entry('imp-a')];
    const base = { kind: 'import', manifest: m, files: { 'imp-a.html': para('Body.') }, selected: ['imp-a'], observe: [{ slug: 'imp-a' }] };
    for (const [as, nonce, error] of [['admin', 'none', 'nonce'], ['admin', 'bad', 'nonce'], ['editor', 'good', 'capability'], ['editor', 'none', 'nonce'], ['none', 'good', 'capability'], ['subscriber', 'good', 'capability']]) {
      const r = await run(request, { ...base, as, nonce });
      expect(r.result.ok, `${as}/${nonce}`).toBe(false);
      expect(r.result.error, `${as}/${nonce}`).toBe(error);
      expect(r.posts[key('imp-a')].found, `${as}/${nonce}`).toBe(false);
    }
    // a nonce made for another action does not work
    const wrong = await run(request, { ...base, nonce: 'other-action' });
    expect(wrong.result.error).toBe('nonce');
    const ok = await run(request, base);
    expect(ok.result.ok).toBe(true);
  });

  test('the real admin-post.php action, anonymous and without a nonce, changes nothing', async ({ request }) => {
    const before = await run(request, { kind: 'count' });
    for (const action of ['cw_import', 'cw_import_testimonials']) {
      const res = await request.post('/wp-admin/admin-post.php', { form: { action, 'cw_entries[]': 'artist-way' }, maxRedirects: 0 });
      expect([200, 302, 400, 403]).toContain(res.status());
    }
    const after = await run(request, { kind: 'count' });
    expect(after.result).toEqual(before.result);
  });

  // The anonymous harness has no logged-in browser session, so the real handler is driven through
  // do_action( 'admin_post_cw_import' ) in the test endpoint, with the redirect and wp_die captured.
  test('admin_post action as an editor with a valid nonce is refused with 403 and changes nothing', async ({ request }) => {
    const r = await run(request, { kind: 'admin_post', action: 'cw_import', as: 'editor', nonce: 'good', selected: ['artist-way'], observe: [{ slug: 'artist-way' }] });
    expect(r.result.redirect).toBeNull();
    expect(r.result.died.status).toBe(403);
    expect(r.posts[key('artist-way')].found).toBe(false);
    const t = await run(request, { kind: 'admin_post', action: 'cw_import_testimonials', as: 'editor', nonce: 'good' });
    expect(t.result.died.status).toBe(403);
    const none = await run(request, { kind: 'admin_post', action: 'cw_import', as: 'admin', nonce: 'none', selected: ['artist-way'], observe: [{ slug: 'artist-way' }] });
    expect(none.result.died.status).toBe(403);
    expect(none.posts[key('artist-way')].found).toBe(false);
  });

  test('admin_post action as an administrator with a valid nonce runs, redirects, and the screen shows the outcome', async ({ request }) => {
    const r = await run(request, { kind: 'admin_post', action: 'cw_import', as: 'admin', nonce: 'good', selected: ['artist-way'], observe: [{ slug: 'artist-way' }] });
    expect(r.result.died).toBeNull();
    expect(r.result.redirect).toMatch(/themes\.php\?page=cw-setup&cw_done=1/);
    expect(r.posts[key('artist-way')]).toMatchObject({ found: true, status: 'draft' });
    expect(r.result.results_html).toContain('Import result');
    expect(r.result.results_html).toMatch(/Artist Way<\/strong>: Created/);
  });

  test('the results screen escapes titles, messages and image URLs', async ({ request }) => {
    const r = await run(request, { kind: 'results_escape' });
    const html = r.result.html;
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&lt;script&gt;alert(2)&lt;/script&gt;');
    expect(html).not.toContain('<b>');
  });

  test('the two import forms carry nonce fields with distinct ids', async ({ request }) => {
    const r = await run(request, { kind: 'screen', manifest: [entry('imp-a')], files: { 'imp-a.html': para('A.') } });
    const ids = [...r.result.html.matchAll(/<input type="hidden" id="([^"]+)" name="_wpnonce"/g)].map((m) => m[1]);
    expect(ids.sort()).toEqual(['cw_import_nonce', 'cw_import_testimonials_nonce']);
    expect(new Set([...r.result.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])).size).toBe([...r.result.html.matchAll(/ id="([^"]+)"/g)].length);
  });

  test('the setup screen lists every entry with its state, a nonce and escaped output', async ({ request }) => {
    const m = [
      entry('imp-a', { title: '<b>Bold</b> & "quoted"' }),
      entry('imp-b', { status: 'needs-review', issues: ['form: has <script>a form</script>', 'carousel: converted'] }),
      entry('imp-c', { status: 'skip', file: null, issues: ['archive, rendered by the theme'] }),
    ];
    const r = await run(request, { kind: 'screen', manifest: m, files: { 'imp-a.html': para('A.'), 'imp-b.html': para('B.') } });
    const html = r.result.html;
    expect(html).toContain('admin-post.php');
    expect(html).toMatch(/name="action" value="cw_import"/);
    expect(html).toMatch(/name="_wpnonce"/);
    // A ready page is ticked by default; a needs-review page can be ticked but is not; a skip page has no checkbox.
    expect(html).toMatch(/name="cw_entries\[\]" value="imp-a" checked/);
    expect(html).toMatch(/name="cw_entries\[\]" value="imp-b"(?! checked)/);
    expect(html).not.toMatch(/name="cw_entries\[\]" value="imp-c"/);
    // Issues are shown beside the needs-review page in words, and escaped.
    expect(html).toMatch(/Needs review/);
    expect(html).toContain('carousel: converted');
    expect(html).toContain('form: has &lt;script&gt;a form&lt;/script&gt;');
    expect(html).toMatch(/Not carried over[^<]*archive, rendered by the theme/);
    expect(html).not.toContain('<b>Bold</b>');
    expect(html).toContain('&lt;b&gt;Bold&lt;/b&gt;');
    expect(html).not.toContain('<script>a form');
    expect(html).toMatch(/Create draft/);
    expect(html).toMatch(/Import selected/);
    expect(html).toMatch(/Import testimonials/);
    expect(html).toMatch(/name="action" value="cw_import_testimonials"/);
    const guarded = await run(request, { kind: 'screen', as: 'editor', manifest: m, files: {} });
    expect(guarded.result.html).not.toContain('cw_entries');
  });
});

test.describe('importer: testimonials', () => {
  const items = [
    { title: 'Imp quote', quote: 'A captured “quote” with entities & marks.', attribution: 'Imp quote', vimeo_id: '', poster: null },
    { title: 'Imp video', quote: '', attribution: '', vimeo_id: '699437002', poster: null },
  ];
  test.beforeEach(async ({ request }) => { await reset(request, [], ['Imp quote', 'Imp video', 'Imp two', 'David Jester', 'Gaetan Pelletier', 'Sharon Hughes', 'https://vimeo.com/699437002', 'https://vimeo.com/699376626', 'https://vimeo.com/699378058']); });

  test('the real testimonials file validates and is planned as six drafts', async ({ request }) => {
    const r = await run(request, { kind: 'testimonials_plan' });
    expect(r.result.map((x) => x.action)).toEqual(Array(6).fill('create'));
  });

  test('video-only testimonials are titled with the captured Vimeo URL and titles are unique', async () => {
    const t = JSON.parse(read('testimonials.json'));
    for (const x of t.filter((y) => !y.quote)) expect(x.title).toBe(`https://vimeo.com/${x.vimeo_id}`);
    for (const x of t.filter((y) => y.quote)) expect(x.title).toBe(x.attribution);
    expect(new Set(t.map((x) => x.title)).size).toBe(t.length);
  });

  test('duplicate titles in the data are refused whole', async ({ request }) => {
    const dup = [items[0], { ...items[1], title: items[0].title }];
    const r = await run(request, { kind: 'testimonials_import', items: dup, observe_testimonials: ['Imp quote'] });
    expect(r.result.ok).toBe(false);
    expect(r.result.error).toBe('data');
    expect(r.result.message).toMatch(/same title/i);
    expect(r.testimonials['Imp quote'].count).toBe(0);
  });

  test('creates draft testimonials with meta, never a video date, and is idempotent', async ({ request }) => {
    const first = await run(request, { kind: 'testimonials_import', items, observe_testimonials: ['Imp quote', 'Imp video'] });
    expect(first.result.ok).toBe(true);
    expect(first.result.results.map((x) => x.outcome)).toEqual(['created', 'created']);
    const q = first.testimonials['Imp quote'];
    const v = first.testimonials['Imp video'];
    expect(q).toMatchObject({ status: 'draft', type: 'cw_testimonial', content: 'A captured “quote” with entities & marks.' });
    expect(q.meta._cw_attribution).toBe('Imp quote');
    expect(q.meta._cw_vimeo_id ?? null).toBeNull();
    expect(v.meta._cw_vimeo_id).toBe('699437002');
    expect(v.meta._cw_attribution ?? null).toBeNull();
    for (const t of [q, v]) expect(t.meta._cw_video_date ?? null).toBeNull();
    const second = await run(request, { kind: 'testimonials_import', items, observe_testimonials: ['Imp quote', 'Imp video'] });
    expect(second.result.results.map((x) => x.outcome)).toEqual(['unchanged', 'unchanged']);
    expect(second.testimonials['Imp quote'].count).toBe(1);
    expect(second.testimonials['Imp video'].count).toBe(1);
  });

  test('an existing testimonial with the same title is left alone, whatever its status', async ({ request }) => {
    const seed = [{ type: 'cw_testimonial', slug: 'imp-seeded', status: 'publish', title: 'Imp quote', content: 'Owner edited text.' }];
    const r = await run(request, { kind: 'testimonials_import', items: [items[0]], seed, observe_testimonials: ['Imp quote'] });
    expect(r.result.results[0].outcome).toBe('unchanged');
    expect(r.testimonials['Imp quote']).toMatchObject({ status: 'publish', content: 'Owner edited text.', count: 1 });
  });

  test('the poster URL is mapped to an attachment when it can be', async ({ request }) => {
    const info = (await imp(request, { op: 'info' })).result;
    const both = [
      { title: 'Imp video', quote: '', attribution: '', vimeo_id: '699437002', poster: `https://cinewright.com/wp-content/uploads/${info.relative}` },
      { title: 'Imp two', quote: '', attribution: '', vimeo_id: '699376626', poster: 'https://cinewright.com/wp-content/uploads/2001/01/missing-poster.png' },
    ];
    const r = await run(request, { kind: 'testimonials_import', items: both, observe_testimonials: ['Imp video', 'Imp two'] });
    expect(r.testimonials['Imp video'].thumbnail).toBe(info.id);
    expect(r.testimonials['Imp two'].thumbnail).toBe(0);
    expect(r.result.results[1].message).toMatch(/poster/i);
  });

  test('invalid testimonial data is refused whole', async ({ request }) => {
    for (const bad of [[{ title: '', quote: 'x', attribution: '', vimeo_id: '', poster: null }], [{ title: 'Imp quote', quote: 'x', attribution: '', vimeo_id: 'abc', poster: null }], [{ title: 'Imp quote', quote: 'x', attribution: '', vimeo_id: '', poster: 'javascript:alert(1)' }], { title: 'x' }, [{ title: 'Imp quote', quote: 5, attribution: '', vimeo_id: '', poster: null }]]) {
      const r = await run(request, { kind: 'testimonials_import', items: bad, observe_testimonials: ['Imp quote'] });
      expect(r.result.ok).toBe(false);
      expect(r.result.error).toBe('data');
      expect(r.testimonials['Imp quote'].count).toBe(0);
    }
  });

  test('no nonce, a wrong nonce or an editor changes nothing', async ({ request }) => {
    for (const [as, nonce, error] of [['admin', 'none', 'nonce'], ['admin', 'bad', 'nonce'], ['admin', 'other-action', 'nonce'], ['editor', 'good', 'capability'], ['none', 'good', 'capability']]) {
      const r = await run(request, { kind: 'testimonials_import', items, as, nonce, observe_testimonials: ['Imp quote'] });
      expect(r.result.ok, `${as}/${nonce}`).toBe(false);
      expect(r.result.error, `${as}/${nonce}`).toBe(error);
      expect(r.testimonials['Imp quote'].count, `${as}/${nonce}`).toBe(0);
    }
  });
});

test('content directory holds only the manifest, testimonials and one file per entry', () => {
  const expected = new Set(['manifest.json', 'testimonials.json', ...manifest.filter((m) => m.file).map((m) => m.file)]);
  expect(new Set(readdirSync(CONTENT))).toEqual(expected);
});

// Found on a clean install: WordPress 7.2 hands a value to the menu callback, and cw_importer_render_screen() read it as
// the manifest ("The manifest is not a list of entries"). The menu must call a wrapper that takes no arguments.
test('the setup menu page calls a wrapper that takes no arguments', () => {
  const src = readFileSync(resolve(ROOT, 'wp-theme/cinewright/inc/importer.php'), 'utf8');
  const call = /add_theme_page\(([\s\S]*?)\n\t\);/.exec(src);
  expect(call, 'add_theme_page call').not.toBeNull();
  expect(call[1]).toMatch(/'cw_importer_menu_screen'\s*$/);
  expect(src).toMatch(/function cw_importer_menu_screen\(\): void \{\s*cw_importer_render_screen\(\);\s*\}/);
});
