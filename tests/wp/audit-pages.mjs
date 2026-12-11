// The pages the accessibility gate and the static snapshot both visit.
// Not a spec (testMatch is *.spec.mjs). Used by a11y.spec.mjs and tools/snapshot.mjs.
//
// Real content: tests/wp/fixtures.php can load the converted Cinewright pages (the "real content" set, option
// cw_test_real). It is off by default so the other specs see only their own fixtures. setReal() switches it.
import fs from 'node:fs';

const MANIFEST = new URL('../../wp-theme/cinewright/content/manifest.json', import.meta.url);

export const manifest = () => JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));

/** Turns the real-content set on or off through the fixtures endpoint. Returns the endpoint's JSON. */
export async function setReal(request, on) {
  const res = await request.get(`/?cw_test_real=${on ? 'on' : 'off'}`, { timeout: 180_000 });
  const json = await res.json();
  if (!json.ok) throw new Error(`cw_test_real=${on ? 'on' : 'off'} failed: ${JSON.stringify(json)}`);
  return json;
}

/** Hidden inputs of the first form.contact-form in a page's HTML. */
function hiddenFields(html) {
  const form = /<form[^>]*class="contact-form"[\s\S]*?<\/form>/.exec(html);
  const out = {};
  for (const m of (form ? form[0] : '').matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const name = /name="([^"]*)"/.exec(m[0]);
    const value = /value="([^"]*)"/.exec(m[0]);
    if (name) out[name[1]] = value ? value[1] : '';
  }
  return out;
}

/** A contact page URL carrying a stored error view (a fresh one each call: reading the key deletes it). */
export async function contactErrorUrl(request, path) {
  await request.get('/?cw_test_contact=reset');
  const html = await (await request.get(path)).text();
  const fields = { ...hiddenFields(html), cw_name: '', cw_email: 'not an email', cw_message: 'A message that is kept.', cw_workshop: '', cw_hp_check: '' };
  const res = await request.post('/wp-admin/admin-post.php', { form: fields, maxRedirects: 0 });
  const loc = res.headers().location;
  if (!loc || !loc.includes('cw_form=')) throw new Error(`no stored error view for ${path}: ${loc}`);
  const u = new URL(loc);
  return u.pathname + u.search;
}

/**
 * Every audited page: { slug, label, group, url | resolve(request), template?, manifest? }.
 * slug is the folder name under dist/snapshot (the home page is "index").
 */
export function auditPages() {
  const pages = [];
  const add = (slug, label, url, extra = {}) => pages.push({ slug, label, group: 'extra', url, ...extra });
  add('index', 'home', '/');
  add('blog-index', 'blog index', '/?post_type=post');
  add('category-archive', 'category archive', '/category/tpl-notes/');
  add('single-post', 'single post', '/tpl-post-a/');
  add('search-results', 'search with results', '/?s=zebraquartz');
  add('search-empty', 'search without results', '/?s=zzzqqqnothing');
  add('404', '404', '/no-such-page-here/');
  add('locked-page', 'locked page', '/private-videos/');
  add('calendar-fixture', 'calendar', '/cal-intro/');
  add('workshop-full', 'workshop, full', '/ws-full/');
  add('workshop-empty', 'workshop, empty', '/ws-undated/');
  add('contact-fixture', 'contact, plain', '/contact-intro/');
  add('contact-fixture-sent', 'contact, sent', '/contact-intro/?sent=1');
  pages.push({ slug: 'contact-fixture-error', label: 'contact, error', group: 'extra', resolve: (request) => contactErrorUrl(request, '/contact-intro/') });
  for (const e of manifest()) {
    if (e.status === 'skip') continue;
    pages.push({ slug: e.slug, label: `${e.slug} (${e.status})`, group: 'manifest', url: `/${e.slug}/`, template: e.template, manifest: e });
    if (e.template === 'templates/contact.php') {
      add('contact-sent', 'contact (real), sent', `/${e.slug}/?sent=1`);
      pages.push({ slug: 'contact-error', label: 'contact (real), error', group: 'extra', resolve: (request) => contactErrorUrl(request, `/${e.slug}/`) });
    }
  }
  return pages;
}
