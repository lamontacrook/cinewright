# Cinewright WordPress theme implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Every task is sized for one Sonnet subagent (`model: sonnet`) with a fresh context. A task's implementer sees only its own task plus "Design decisions" and "Global constraints". Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a standalone WordPress theme (`cinewright.zip`, installed through Appearance > Themes > Upload Theme on Bluehost) that renders the whole Cinewright site without Elementor, scores 100 in all four Lighthouse categories, and is structured for AI search engines (GEO).

**Architecture:** A classic PHP theme with no page builder and no runtime dependencies. Templates are hand-written from the stardust prototypes; page bodies are core blocks; workshops are Pages with a "Workshop" template and typed meta fields, so existing URLs do not change. A one-button importer inside the theme converts the captured Elementor pages into block content on staging.

**Tech stack:** PHP 8.0+, WordPress 6.5+, plain CSS (custom properties from `design/tokens/tokens.json`), one small vanilla JS file, Node 20 tooling (`@wp-playground/cli`, Playwright, Lighthouse CI, axe). No Composer, no bundler, no jQuery.

**Spec:** There is no separate spec file. The "Design decisions" section below is the spec. Design intent lives in `design/DESIGN.md`, `design/PRODUCT.md`, `stardust/direction.md` and `stardust/prototypes/`.

## Design decisions

| # | Decision | Reason |
|---|---|---|
| D1 | Standalone classic theme named `cinewright`, in `wp-theme/cinewright/`. Not a child of OceanWP, not a block theme. | A 100 score needs full control of markup, CSS and scripts. OceanWP and block-theme global styles both add weight we cannot remove cleanly. |
| D2 | Elementor, Elementor Pro and the Elementor add-ons are deactivated at cut-over. No template may depend on them. | Elementor pages cannot reach 100. |
| D3 | Workshops stay WordPress **Pages** using template `templates/workshop.php`, with meta fields. No custom post type for workshops. | Keeps every existing URL. No redirects needed. |
| D4 | Testimonials are a non-public custom post type `cw_testimonial`. | The owner can edit them; they need no URLs. |
| D5 | Workshop facts (dates, place, price, capacity) are meta fields. Empty fields render the dashed `data-placeholder` slot and are left out of structured data. | "Never invent facts" rule. Schema with invented or empty values hurts GEO. |
| D6 | Primary call to action is a Customizer setting. Default label is the captured "Chat with Us"; default URL is `/contact/`. The `sms:` link becomes a secondary link shown only on touch devices. | Resolves open owner decision 2 without inventing a new verb. Owner can change it. |
| D7 | The contact form is native to the theme (`admin-post.php`, nonce, honeypot, `wp_mail`). | Elementor Pro forms disappear with Elementor. No plugin dependency. |
| D8 | Lenis is removed. Motion is CSS plus one deferred script of at most 3 KB. Vimeo loads only after a click (facade). Montserrat 600 and 800 are self-hosted as `woff2`. All CSS is inlined in `<head>`. | Each of these is a direct Lighthouse cost in the prototype. |
| D9 | Images come from the existing Media Library, served as WebP with `srcset`. No hotlinks to `cinewright.com` in templates. | Same origin, responsive sizes, modern format. |
| D10 | The theme emits its own JSON-LD, `/llms.txt`, and AI-crawler rules in `robots.txt`. It emits meta description, canonical and Open Graph tags only when no SEO plugin is active. | GEO needs clean structured facts; duplicate tags from two sources are a defect. |
| D11 | The Lighthouse gate runs against static HTML snapshots of every page, rendered by WordPress Playground, mobile preset, median of 3 runs. Server response time is checked separately on Bluehost staging. | Playground's PHP is too slow to measure server time fairly; a snapshot measures what the theme controls. |
| D12 | Uncaptured pages are captured and designed through the stardust pipeline (`extract`, `prototype`) before templates are written. | Project rule: use the pipeline. Templates need a design to copy. |
| D13 | Content migration is an importer screen under Appearance > Cinewright setup. It is idempotent, matches pages by slug, and relies on WordPress revisions for undo. | The only delivery route is a zip upload; there is no shell access assumed. |

**Non-goals:** WooCommerce or payments, a booking system, multilingual support, a blog redesign beyond default styles, editing `stardust/current/`, deploying to production (the owner does cut-over from the runbook).

## Global constraints

- Palette: only the eight hex values in `design/tokens/tokens.json`. Scrims and shadows are alpha values of those colours.
- Fonts: Montserrat (headings, weights 600 and 800 only) and the captured Lucida Sans Unicode body stack. No other family.
- Never invent dates, places, prices, enrolment details, FAQs or testimonials. Headlines, workshop names and testimonials use the captured wording from `stardust/current/pages/*.json`.
- Copy: plain verbs, sentence case, captured voice.
- Every page works at 360px width with no horizontal scroll, has 44px minimum touch targets, honours `prefers-reduced-motion`, and is fully readable with JavaScript off.
- Zero requests to third-party origins on first load (no Google Fonts, no Vimeo, no CDN).
- Budgets per page: inline CSS at most 24 KB, JavaScript at most 3 KB, at most 2 font files, one preloaded font (Montserrat 800).
- PHP: every function, hook and option is prefixed `cw_`; text domain `cinewright`; all output escaped; every form and admin action has a nonce and a capability check.
- Do not edit `stardust/current/`. Append to `stardust/journal.md` and `stardust/status.jsonl`; never rewrite old entries.
- No credentials, `.env` files or session state in the repo.
- Crawl pacing stays at 1000ms.
- Each task ends with `npm test` passing and one commit. Do not push.

## Review focus

1. **A workshop with no facts filled in.** Expect placeholders on the page, no `Event` or `Course` node in JSON-LD, and no PHP notices. Tested in Task 6 and Task 12.
2. **An SEO plugin (Yoast or Rank Math) is active.** Expect exactly one `<title>`, one canonical, one meta description, and no duplicate schema types. Tested in Task 13.
3. **A page body still contains an Elementor shortcode or an unknown plugin shortcode.** Expect the importer to report it and skip the page, not publish raw `[shortcode]` text. Tested in Task 14.
4. **Long workshop titles and long attributions at 360px.** Expect wrapping without overflow or clipped text. Tested in Task 5 and Task 8.
5. **Contact form abuse and mail failure.** Expect a filled honeypot or bad nonce to be rejected silently, and a `wp_mail` failure to show an error that keeps the visitor's text. Tested in Task 10.

## File map

```
wp-theme/cinewright/
  style.css                 theme header only
  functions.php             requires inc/*.php, nothing else
  index.php  page.php  front-page.php  404.php  search.php  header.php  footer.php
  templates/workshop.php    "Workshop" page template
  templates/contact.php     "Contact" page template
  template-parts/home/      hero.php first-timer.php workshops.php proof.php stats.php closing.php
  template-parts/           workshop-card.php facts.php vimeo-facade.php cta.php
  inc/setup.php             supports, menus, image sizes
  inc/assets.php            inline CSS, deferred JS, dequeue bloat, font preload
  inc/customizer.php        hero photos, call to action, stats, organisation facts
  inc/workshops.php         meta registration, queries, fact rendering
  inc/testimonials.php      cw_testimonial post type
  inc/images.php            WebP output, srcset helpers
  inc/contact.php           form handler
  inc/schema.php            JSON-LD graph
  inc/seo.php               title, description, canonical, Open Graph
  inc/geo.php               /llms.txt, robots.txt rules
  inc/importer.php          Appearance > Cinewright setup
  assets/css/               tokens.css (generated) base.css shell.css home.css workshop.css content.css editor.css
  assets/js/motion.js       reveal and hero sequence
  assets/fonts/             montserrat-600.woff2 montserrat-800.woff2
  content/                  manifest.json and one <slug>.html of block markup per page
tools/                      build-tokens.mjs build-content.mjs snapshot.mjs package.mjs
tests/wp/                   blueprint.json fixtures.php *.spec.mjs
docs/wp/                    inventory.json staging-runbook.md
lighthouserc.json
```

## Task order and parallel work

| Stage | Tasks | Can run in parallel |
|---|---|---|
| A. Groundwork | 1, then 2, then 3 | Task 3 runs one subagent per page type |
| B. Theme core | 4, 5, 6 in order | After 6: tasks 7, 8, 9, 10 in parallel (separate files); then 11 |
| C. GEO and SEO | 12, 13 | In parallel after stage B |
| D. Migration | 14, 15 | In parallel after stage B |
| E. Gates and delivery | 16, 17, 18 in order | No |

Stage A needs one owner approval before Task 2 (see that task).

---

### Task 1: Record the change of direction and scaffold the theme and test harness

**Files:**
- Modify: `AGENTS.md` (Goal, Where things are, Status, Commands, Hosting), `stardust/direction.md` (append under "Named deviations"), `stardust/journal.md`, `stardust/status.jsonl`, `package.json`, `.gitignore`
- Create: `wp-theme/cinewright/{style.css,functions.php,index.php}`, `tests/wp/blueprint.json`, `tests/wp/fixtures.php`, `tests/wp/smoke.spec.mjs`, `playwright.config.mjs`, `tools/package.mjs`

**Interfaces:**
- Produces: npm scripts `wp:start` (Playground on `http://127.0.0.1:9400`, admin logged in by the blueprint, theme mounted live so a saved file shows on refresh, at `/wordpress/wp-content/themes/cinewright`, blueprint applied), `test` (Playwright, starts the server itself), `package` (writes `dist/cinewright.zip` with a single top-level `cinewright/` folder). Fixture pages created by `fixtures.php`: `home` (static front page), `dancing-in-the-streets`, `documentary-launching-pad`, `india-up-close`, `newsletter`, `contact`.

- [ ] **Step 1:** Read the current `@wp-playground/cli` documentation for the `server`, `--mount`, `--blueprint` and `--port` flags before writing scripts. Add dev dependencies `@wp-playground/cli`, `@playwright/test`, `@lhci/cli`, `@axe-core/playwright`.
- [ ] **Step 2:** Write `tests/wp/smoke.spec.mjs`: `GET /` returns 200; body contains `<html lang=`; response has no PHP warning text (`Warning:`, `Notice:`, `Deprecated:`); the active theme reported by `/wp-json/` is `cinewright`.
- [ ] **Step 3:** Run `npm test`. Expected: fails (no theme).
- [ ] **Step 4:** Create the theme skeleton. `style.css` header: `Theme Name: Cinewright`, `Version: 0.1.0`, `Requires at least: 6.5`, `Requires PHP: 8.0`, `Text Domain: cinewright`. `functions.php` only loads `inc/*.php` files that exist.
- [ ] **Step 5:** Write `tools/package.mjs`. Verify: `npm run package && unzip -l dist/cinewright.zip | head` shows every path starting `cinewright/` and no `node_modules`, tests or dotfiles.
- [ ] **Step 6:** Update `AGENTS.md`: the deliverable is now the WordPress theme; Edge Delivery migrate, deploy and rollout stay out of scope; add the three npm commands; replace the "child theme page template" plan in Hosting with this plan's path. Append the deviation to `stardust/direction.md` and one journal and ledger entry.
- [ ] **Step 7:** Run `npm test`. Expected: pass. Commit `feat(wp): scaffold cinewright theme and test harness`.

### Task 2: Inventory the whole site

**Owner approval needed first:** `AGENTS.md` caps the crawl at 5 pages. This task raises the cap to the sitemap's page count at 1000ms pacing. Do not start until the owner has agreed.

**Files:**
- Create: `docs/wp/inventory.json`
- Modify: `stardust/state.json` (through the extract skill only), `stardust/journal.md`

**Interfaces:**
- Produces: `docs/wp/inventory.json`, an array of `{ "slug", "url", "title", "archetype", "captured": bool, "shortcodes": [], "forms": [], "embeds": [], "notes" }`, plus a top-level `"plugins"` list (detected from asset paths in captured HTML) and `"phpVersionKnown": false`. `archetype` is one of `home`, `workshop`, `content`, `contact`, `calendar`, `newsletter`, or a new name with a one-line justification.

- [ ] **Step 1:** Fetch `https://cinewright.com/wp-sitemap.xml` (and `sitemap_index.xml` if present). List every public page URL. This is the cap.
- [ ] **Step 2:** Run the `stardust:extract` skill with the cap set to that count. Use the skill; do not write a crawler.
- [ ] **Step 3:** Build `inventory.json` from `stardust/current/pages/*.json`. Record every shortcode, form, iframe and third-party script per page. Mark past-dated offers in `notes`.
- [ ] **Step 4:** Verify: `node -e "const i=require('./docs/wp/inventory.json');console.log(i.pages.length, new Set(i.pages.map(p=>p.archetype)))"` prints the sitemap count and the archetype set. Every sitemap URL appears exactly once.
- [ ] **Step 5:** Commit `docs(wp): whole-site inventory`.

### Task 3: Prototype one page per archetype

Run one subagent per archetype found in Task 2, other than `home` (already prototyped).

**Files:**
- Create: `stardust/prototypes/<slug>-proposed.html` and `<slug>-shape.md` for one representative page per archetype

**Interfaces:**
- Consumes: `docs/wp/inventory.json`, `design/`, `stardust/prototypes/index-cinematic.html` (the shell, header and footer to reuse verbatim).
- Produces: one static prototype per archetype. Each marks its regions with `data-section` names; Tasks 8 and 9 copy markup and CSS from these files.

- [ ] **Step 1:** Run `stardust:prototype <slug>` for the representative page. Representative pages: `workshop` uses `dancing-in-the-streets`; `newsletter` uses `newsletter`; others use the first page of that archetype in the inventory.
- [ ] **Step 2:** Remove Lenis and Google Fonts references from the output; use the system fallback until Task 4 supplies the font files.
- [ ] **Step 3:** Verify: `impeccable detect stardust/prototypes/<slug>-proposed.html` reports 0 findings; the page has one `<h1>`, no horizontal scroll at 360px, and every missing fact is a `data-placeholder` slot.
- [ ] **Step 4:** Commit `design: <archetype> prototype`.

### Task 4: Tokens, fonts and base CSS

**Files:**
- Create: `tools/build-tokens.mjs`, `wp-theme/cinewright/assets/css/{tokens.css,base.css}`, `wp-theme/cinewright/assets/fonts/montserrat-{600,800}.woff2`, `tests/wp/tokens.spec.mjs`
- Modify: `package.json` (script `build:tokens`)

**Interfaces:**
- Produces: CSS custom properties with the exact names used in `stardust/prototypes/index-cinematic.html` (`:root` block), generated from `design/tokens/tokens.json`. `@font-face` rules use `font-display: swap` and the Latin subset only.

- [ ] **Step 1:** Write `tokens.spec.mjs`: every hex in `tokens.css` is one of the eight in `tokens.json`; `tokens.css` contains every custom property name found in the prototype's `:root`; each font file is under 30 KB.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Write `build-tokens.mjs` and generate `tokens.css`. Get Montserrat from the `@fontsource/montserrat` npm package (SIL Open Font License) and copy the two Latin `woff2` files; add the licence text as `assets/fonts/OFL.txt`.
- [ ] **Step 4:** Write `base.css`: reset, type scale (16, 18, 24, 32, 43, 57, 76, 104px), body stack, focus ring, `.screen-reader-text`, `[data-placeholder]` dashed style, a `prefers-reduced-motion` block that sets all animation and transition durations to 0.01ms.
- [ ] **Step 5:** Run `npm test`. Expected: pass. Commit `feat(wp): tokens, fonts and base styles`.

### Task 5: Shell, asset loading and clean-up of WordPress defaults

**Files:**
- Create: `wp-theme/cinewright/{header.php,footer.php,page.php,404.php}`, `inc/setup.php`, `inc/assets.php`, `inc/customizer.php`, `assets/css/shell.css`, `template-parts/cta.php`, `tests/wp/shell.spec.mjs`

**Interfaces:**
- Produces:
  - `cw_inline_css(array $files): void` prints one `<style id="cw-css">` holding `tokens.css`, `base.css`, `shell.css` plus the files passed. Templates call `cw_page_css( string ...$names )` before `get_header()` to add page CSS (for example `cw_page_css( 'home' )`).
  - `cw_primary_cta(): array` returns `[ 'label' => string, 'url' => string ]` from theme mods `cw_cta_label` (default `Chat with Us`) and `cw_cta_url` (default `home_url( '/contact/' )`).
  - `cw_org(): array` returns `[ 'name', 'founder', 'founder_url', 'founding_year', 'sms', 'instagram', 'facebook' ]` from theme mods; defaults are the captured values in `stardust/current/pages/index.json`.
  - Menu locations `primary` and `footer`. Image sizes `cw-hero` (1920 wide), `cw-card` (800 wide), `cw-thumb` (400 wide).

- [ ] **Step 1:** Write `shell.spec.mjs` against `/` and `/contact/`:
  - no request goes to an origin other than the test host;
  - the page loads no `jquery`, `wp-emoji`, `wp-embed`, `wp-block-library` or `global-styles` asset, and no `<link rel="stylesheet">` at all;
  - first focusable element is a skip link that targets `#main`;
  - exactly one `<header>`, `<main id="main">`, `<footer>` and one `<h1>`;
  - at viewports 360x740 and 1440x900: `document.documentElement.scrollWidth <= innerWidth`, and every `a, button, input, select, textarea` in the header and footer is at least 44px in both dimensions;
  - with a page titled with 120 characters and no spaces longer than 20, the 360px check still passes;
  - `<link rel="preload" as="font">` appears exactly once and points at `montserrat-800.woff2`.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Port the header, navigation and footer markup and CSS from `stardust/prototypes/index-cinematic.html`. The mobile menu is a `<details>` element, so it works without JavaScript. Navigation labels come from the WordPress menu, with a fallback list of the captured labels.
- [ ] **Step 4:** Implement `inc/assets.php`: inline CSS, dequeue the assets named in Step 1, remove the emoji, oEmbed discovery, generator, RSD and shortlink head output. Load `wp-block-library` only on pages whose content `has_blocks()` and never on the front page.
- [ ] **Step 5:** Implement `inc/setup.php` and the call to action and organisation sections of `inc/customizer.php`.
- [ ] **Step 6:** Run `npm test`. Expected: pass. Commit `feat(wp): shell and asset loading`.

### Task 6: Workshop data model

**Files:**
- Create: `inc/workshops.php`, `template-parts/facts.php`, `template-parts/workshop-card.php`, `tests/wp/workshops.spec.mjs`
- Modify: `tests/wp/fixtures.php` (two workshops with all facts, one with none, one with status `past`)

**Interfaces:**
- Produces:
  - Page meta, registered with `show_in_rest` and shown in a "Workshop details" meta box: `_cw_start_date` and `_cw_end_date` (`Y-m-d`), `_cw_place`, `_cw_price` (digits and decimal point), `_cw_currency` (ISO 4217, default `USD`), `_cw_capacity` (integer), `_cw_status` (`upcoming`, `past`; default `upcoming`), `_cw_summary` (one sentence, captured wording).
  - `cw_is_workshop( int $post_id ): bool` (true when the page template is `templates/workshop.php`).
  - `cw_get_workshops( string $status = 'upcoming' ): WP_Post[]` (`upcoming`, `past` or `any`; ordered by start date, undated last).
  - `cw_workshop_facts( int $post_id ): array` with keys `start`, `end`, `place`, `price`, `currency`, `capacity`, `status`, `summary`; each value is `?string`, `null` when empty.
  - `cw_fact( ?string $value, string $label ): string` returns the escaped value, or `<span data-placeholder>` containing the label when `null`.
  - `template-parts/facts.php` renders a `<dl class="facts">`; `template-parts/workshop-card.php` renders one `<article class="workshop-card">`.

- [ ] **Step 1:** Write `workshops.spec.mjs` using a fixture page that prints the helpers' output:
  - a workshop with all facts shows each value and no `[data-placeholder]`;
  - a workshop with no facts shows four `[data-placeholder]` slots, the page has no PHP notice text, and no digits appear inside `.facts`;
  - `cw_get_workshops()` returns only `upcoming`, in start-date order, with the undated workshop last; `cw_get_workshops( 'past' )` returns only the past one;
  - saving `_cw_price` as `6,280 USD` stores `6280`; saving `_cw_start_date` as `tomorrow` stores an empty string.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement `inc/workshops.php` and the two template parts. Dates display through `wp_date()` with the site's date format; a date range in one month prints the month once.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): workshop data model`.

### Task 7: Front page

**Files:**
- Create: `front-page.php`, `template-parts/home/{hero,first-timer,workshops,proof,stats,closing}.php`, `template-parts/vimeo-facade.php`, `inc/testimonials.php`, `inc/images.php`, `assets/css/home.css`, `tests/wp/home.spec.mjs`
- Modify: `inc/customizer.php` (hero photos, hero headline and standfirst, stats), `tests/wp/fixtures.php`

**Interfaces:**
- Consumes: `cw_page_css`, `cw_primary_cta`, `cw_org`, `cw_get_workshops`, `workshop-card.php`.
- Produces:
  - Post type `cw_testimonial` (`public => false`, `show_ui => true`), meta `_cw_attribution`, `_cw_vimeo_id`; the quote is the post content, the poster is the featured image.
  - `cw_img( int $attachment_id, string $size, array $attr = [] ): string` returns an `<img>` with `srcset`, `sizes`, `width`, `height`, `decoding="async"` and `loading="lazy"` unless `$attr['priority']` is true, which sets `fetchpriority="high"` and `loading="eager"`.
  - `cw_vimeo_facade( string $vimeo_id, string $title, int $poster_id ): string` returns a `<a href="https://vimeo.com/{id}" class="vimeo-facade" data-vimeo="{id}">` wrapping the poster and a play label.
  - Theme mods `cw_hero_images` (comma-separated attachment IDs, up to 4), `cw_hero_title`, `cw_hero_standfirst`, `cw_stats` (JSON array of `{value,label}`).

- [ ] **Step 1:** Write `home.spec.mjs`:
  - the six sections appear in this order by `data-section`: `hero`, `what-is-a-cinewright`, `upcoming-workshops`, `student-testimonials`, `tom-since-2002`, `closing-cta`;
  - the first hero `<img>` has `fetchpriority="high"`, no `loading="lazy"`, a `srcset` with at least 4 widths, and explicit `width` and `height`; every other image on the page has `loading="lazy"`;
  - there is no `<iframe>` on load and no request to `vimeo.com`; with JavaScript off, each testimonial video is a plain link to `vimeo.com`;
  - with `prefers-reduced-motion: reduce`, only the first hero photo is visible and no element has a running animation;
  - with JavaScript off, every section's text is visible (`opacity` is 1);
  - the workshops section lists exactly the fixture's upcoming workshops; with none, it shows the captured section heading and the call to action, not an empty grid;
  - 360px overflow and 44px target checks from Task 5 pass on this page.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Port each section's markup and CSS from `stardust/prototypes/index-cinematic.html`, replacing hard-coded content with theme mods, workshops and testimonials. The hero crossfade is CSS keyframes (1400ms fade, 6000ms hold). Headings keep the captured wording as defaults.
- [ ] **Step 4:** Implement `inc/images.php`: `cw_img`, plus an `image_editor_output_format` filter mapping JPEG to WebP at quality 72.
- [ ] **Step 5:** Run `npm test`. Expected: pass. Commit `feat(wp): front page`.

### Task 8: Workshop template

**Files:**
- Create: `templates/workshop.php`, `assets/css/workshop.css`, `tests/wp/workshop.spec.mjs`

**Interfaces:**
- Consumes: `cw_workshop_facts`, `facts.php`, `cw_img`, `cta.php`, the workshop prototype from Task 3.

- [ ] **Step 1:** Write `workshop.spec.mjs` against the full and the empty fixture workshops:
  - order inside `<main>` is: `<h1>` (page title), the one-sentence summary, `dl.facts`, then the block content;
  - headings never skip a level;
  - a `past` workshop shows a visible "Past workshop" label next to the title and no primary call to action;
  - a title of 90 characters passes the 360px overflow check;
  - the featured image is the priority image; other images are lazy.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Port markup and CSS from the workshop prototype. The summary and facts come before the body so that a reader, or an AI engine, gets the answer first.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): workshop template`.

### Task 9: Content, calendar, newsletter, search and 404 templates

**Files:**
- Create: `search.php`, `assets/css/{content.css,editor.css}`, one `templates/<archetype>.php` for each extra archetype in `docs/wp/inventory.json`, `tests/wp/content.spec.mjs`
- Modify: `page.php`, `404.php`, `index.php`, `inc/setup.php` (`add_editor_style`)

**Interfaces:**
- Consumes: prototypes from Task 3, `docs/wp/inventory.json`.
- Produces: styles for these core blocks only: paragraph, heading, list, quote, image, gallery, columns, group, buttons, separator, table, embed, details, shortcode. `content.css` is added by `page.php` only.

- [ ] **Step 1:** Write `content.spec.mjs` against a fixture page holding one of each listed block: prose width is at most 720px; images never overflow at 360px; buttons meet 44px; a table scrolls inside its own wrapper; `/a-missing-page/` returns 404 with one `<h1>` and a link home; a page containing the newsletter shortcode recorded in the inventory renders the shortcode's output or, when the plugin is absent, a visible notice to the editor only.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement the templates and CSS from the prototypes. For `calendar`: if the inventory shows a plugin shortcode, render it inside the shell; otherwise list `cw_get_workshops()` by date.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): content templates`.

### Task 10: Contact template and form

**Files:**
- Create: `templates/contact.php`, `inc/contact.php`, `tests/wp/contact.spec.mjs`

**Interfaces:**
- Produces: form posting to `admin-post.php` with `action=cw_contact`; fields `cw_name`, `cw_email`, `cw_message`, optional `cw_workshop` (select of upcoming workshop titles), honeypot `cw_website`, nonce `cw_contact_nonce`. Recipient is theme mod `cw_contact_to`, default `get_option( 'admin_email' )`. Redirects back with `?sent=1` or `?error=<code>`.

- [ ] **Step 1:** Write `contact.spec.mjs`:
  - a valid submission redirects to `?sent=1` and shows a confirmation in an `aria-live` region;
  - an invalid email shows an error tied to the field with `aria-describedby`, and the name and message keep their values;
  - a filled honeypot or a missing nonce redirects to `?sent=1` without sending (assert through a test-only `wp_mail` logger in `fixtures.php`);
  - when `wp_mail` returns false, the page shows an error, keeps the visitor's text, and shows the fallback contact link;
  - every input has a `<label>`, an `autocomplete` value, and is at least 44px tall;
  - a header value containing a newline in `cw_name` does not appear in the mail headers.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement the handler and template. Reply-To is the visitor's address; From is the site's.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): contact form`.

### Task 11: Motion script

**Files:**
- Create: `assets/js/motion.js`, `tests/wp/motion.spec.mjs`
- Modify: `inc/assets.php` (enqueue with `defer`, in the footer)

**Interfaces:**
- Consumes: `.vimeo-facade[data-vimeo]`, `[data-reveal]` attributes already present in ported markup.

- [ ] **Step 1:** Write `motion.spec.mjs`: `motion.js` is at most 3072 bytes; `[data-reveal]` elements gain `is-visible` when scrolled into view; with reduced motion the script adds no classes and the count-up stats show their final captured values at once; clicking a facade replaces it with an `<iframe>` from `player.vimeo.com` with `title` set, and focus moves to the iframe; before any click there is no Vimeo request.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement with one `IntersectionObserver`. Hidden-until-revealed styles apply only under `html.js`, and that class is set by a one-line inline script in `header.php`.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): motion`.

### Task 12: Structured data

**Files:**
- Create: `inc/schema.php`, `tests/wp/schema.spec.mjs`

**Interfaces:**
- Consumes: `cw_org`, `cw_is_workshop`, `cw_workshop_facts`.
- Produces: `cw_schema_graph(): array` (filter `cw_schema_graph`), printed as one `<script type="application/ld+json">` in `wp_head` with an `@graph`.

Nodes: `Organization` (`@id` `{home}#org`, name, url, logo, `sameAs` Instagram and Facebook, `founder`); `Person` (`{home}#founder`, name and `sameAs` from `cw_org`); `WebSite` (`{home}#site`); `WebPage` per page with `isPartOf`, `about`, `dateModified`; `BreadcrumbList` on every page except home; on workshop pages an `Event` only when start date and place are both set, with `offers` only when price is set, `eventStatus` and `organizer`; `VideoObject` for a testimonial only when it has a poster, a title and a Vimeo ID.

- [ ] **Step 1:** Write `schema.spec.mjs`:
  - every page has exactly one JSON-LD script that parses, and every `@id` reference resolves inside the graph;
  - home has `Organization`, `Person`, `WebSite`, `WebPage` and no `BreadcrumbList`;
  - the full fixture workshop has an `Event` whose `startDate`, `location.name` and `offers.price` equal the fixture values;
  - the empty fixture workshop has no `Event` node, and no node anywhere has an empty string, `null` or placeholder text as a value;
  - a workshop with date and place but no price has an `Event` with no `offers`;
  - a `past` workshop is not marked `EventScheduled` with a future date;
  - with a title containing `</script>`, the JSON still parses.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement. Encode with `wp_json_encode( $graph, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG )`. Drop empty values recursively before printing.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): structured data`.

### Task 13: Meta tags, llms.txt and crawler rules

**Files:**
- Create: `inc/seo.php`, `inc/geo.php`, `tests/wp/seo.spec.mjs`
- Modify: `tests/wp/fixtures.php` (a switch that defines `WPSEO_VERSION` for one test)

**Interfaces:**
- Produces: `cw_seo_plugin_active(): bool` (true when `WPSEO_VERSION`, `RANK_MATH_VERSION`, `AIOSEO_VERSION` or `SEOPRESS_VERSION` is defined); `cw_meta_description( int $post_id ): string` (manual excerpt, else `_cw_summary`, else the first 155 characters of content cut at a word).

- [ ] **Step 1:** Write `seo.spec.mjs`:
  - each page has exactly one `<title>`, one canonical, one meta description of 50 to 160 characters, and `og:title`, `og:description`, `og:url`, `og:image`, `og:type`;
  - with the SEO-plugin switch on, the theme prints no description, canonical or Open Graph tags, and `cw_schema_graph` omits `WebSite`, `WebPage` and `BreadcrumbList` but keeps `Organization`, `Person`, `Event`;
  - `/llms.txt` returns 200 as `text/plain; charset=utf-8`, starts with `# Cinewright`, has a one-paragraph summary taken from the captured home copy, and lists every published page as `- [Title](URL): description` under `## Workshops` or `## Pages`; a workshop line includes dates, place and price only when set;
  - `/robots.txt` contains `Allow: /` groups for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Google-Extended`, and a `Sitemap:` line pointing at `wp-sitemap.xml`;
  - `/wp-sitemap.xml` lists pages and does not list `cw_testimonial`;
  - the 404 and search pages have `noindex`.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Implement. Serve `/llms.txt` from a rewrite rule flushed on theme switch; cache the body in a transient cleared on `save_post`. Extend robots through the `robots_txt` filter.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Commit `feat(wp): meta tags, llms.txt and crawler rules`.

### Task 14: Content conversion and importer

**Files:**
- Create: `tools/build-content.mjs`, `wp-theme/cinewright/content/manifest.json`, `wp-theme/cinewright/content/<slug>.html` (one per inventory page), `inc/importer.php`, `tests/wp/importer.spec.mjs`
- Modify: `package.json` (script `build:content`)

**Interfaces:**
- Consumes: `stardust/current/pages/<slug>.{json,html}` (read-only), `docs/wp/inventory.json`.
- Produces: `manifest.json` as an array of `{ "slug", "title", "template", "file", "meta": { "_cw_summary": ... }, "status": "ready" | "needs-review", "issues": [] }`. The importer screen at Appearance > Cinewright setup (capability `manage_options`) lists each entry with its state and offers "Import selected".

- [ ] **Step 1:** Write `importer.spec.mjs` (logged in as admin in Playground):
  - importing a `ready` entry replaces the page's content with the file's block markup, sets the template and meta, and creates a revision of the previous content;
  - running the import twice leaves one copy of the content and reports "unchanged";
  - an entry whose slug has no matching page is created as a draft, never published;
  - a `needs-review` entry, or a file containing `[elementor`, an unknown shortcode or a `<script>` tag, is skipped and listed with its reason;
  - image URLs under `/wp-content/uploads/` are mapped to attachment IDs with `attachment_url_to_postid()`; an unmapped image keeps its URL and is reported;
  - a request without the nonce, or from an editor-role user, changes nothing;
  - workshop fact meta is never written by the importer.
- [ ] **Step 2:** Run `npm test`. Expected: fails.
- [ ] **Step 3:** Write `build-content.mjs` with cheerio: take each captured page's main content, drop Elementor wrappers, widgets with no text, inline styles and scripts, and emit core block markup (headings, paragraphs, lists, images, quotes, buttons, embeds). Text is copied verbatim. Mark an entry `needs-review` when it contains a form, carousel, countdown, tabs or any structure with no block equivalent, and say which in `issues`.
- [ ] **Step 4:** Implement `inc/importer.php`.
- [ ] **Step 5:** Verify: `npm run build:content` then `node -e "const m=require('./wp-theme/cinewright/content/manifest.json');console.table(m.map(e=>({slug:e.slug,status:e.status,issues:e.issues.length})))"`. Every inventory slug is present. List the `needs-review` pages in the commit message body.
- [ ] **Step 6:** Run `npm test`. Expected: pass. Commit `feat(wp): content conversion and importer`.

### Task 15: Accessibility and design-detector gate

**Files:**
- Create: `tools/snapshot.mjs`, `tests/wp/a11y.spec.mjs`
- Modify: `package.json` (script `snapshot`), `tests/wp/fixtures.php` (run the importer so Playground holds real content)

**Interfaces:**
- Produces: `npm run snapshot` writes `dist/snapshot/<slug>/index.html` for every manifest page plus the 404 page, with theme assets copied and URLs rewritten to relative paths, and `dist/snapshot/pages.json` listing them.

- [ ] **Step 1:** Write `a11y.spec.mjs`: for every manifest page at 360x740 and 1440x900, axe (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`, `best-practice`) reports 0 violations; the overflow and 44px checks from Task 5 pass on every page.
- [ ] **Step 2:** Write `tools/snapshot.mjs` with Playwright.
- [ ] **Step 3:** Run `npm test` and `npm run snapshot && impeccable detect dist/snapshot/*/index.html`. Expected: 0 violations, 0 findings. Fix defects in the owning template or CSS file; do not add ignore rules without a `--reason`.
- [ ] **Step 4:** Commit `test(wp): accessibility and detector gate`.

### Task 16: Lighthouse gate at 100

**Files:**
- Create: `lighthouserc.json`
- Modify: `package.json` (script `lh`), any theme file that fails an audit

**Interfaces:**
- Consumes: `dist/snapshot/` and `pages.json` from Task 15.

- [ ] **Step 1:** Write `lighthouserc.json`: `staticDistDir` `dist/snapshot`, every URL in `pages.json`, `numberOfRuns` 3, mobile preset with default throttling, assertions `categories:performance`, `categories:accessibility`, `categories:best-practices`, `categories:seo` each `["error", {"minScore": 1, "aggregationMethod": "median-run"}]`, plus `largest-contentful-paint` at most 2000ms, `cumulative-layout-shift` at most 0.02, `total-blocking-time` at most 50ms.
- [ ] **Step 2:** Run `npm run snapshot && npm run lh`. Expected on first run: some failures.
- [ ] **Step 3:** Fix each failing audit in the theme file that owns it, re-run, and repeat until every page passes. Do not lower a threshold, skip an audit or remove a page. If one audit cannot pass for a reason outside the theme, stop and report the audit, the page and the reason.
- [ ] **Step 4:** Run the gate with the desktop preset once and record both result tables in `docs/wp/lighthouse-results.md`.
- [ ] **Step 5:** Commit `test(wp): lighthouse gate at 100`.

### Task 17: GEO content check

**Files:**
- Create: `tests/wp/geo.spec.mjs`, `docs/wp/geo-gaps.md`

**Interfaces:**
- Consumes: `dist/snapshot/`.

- [ ] **Step 1:** Write `geo.spec.mjs` against each snapshot with JavaScript disabled:
  - all body copy is in the HTML (text length with JavaScript off equals length with it on, within 2%);
  - one `<h1>`, no skipped heading levels, and each `<h2>` section holds at least one paragraph or list;
  - every image has `alt`; decorative ones have `alt=""`;
  - every workshop page has the summary sentence and `dl.facts` within the first 1200 characters of `<main>` text;
  - every internal link in the snapshot resolves to a snapshot page or a URL in the inventory;
  - JSON-LD, canonical and `llms.txt` URLs all agree on trailing slash and host.
- [ ] **Step 2:** Run `npm test`; fix defects in the owning file.
- [ ] **Step 3:** Write `docs/wp/geo-gaps.md`: a table of every fact an AI engine would want and the theme cannot state because the owner has not supplied it (per workshop: dates, place, price, capacity, enrolment route; site-wide: postal address or service area, contact email, founder biography source). One row per gap, with the WordPress field where the owner enters it. Do not fill any of them in.
- [ ] **Step 4:** Commit `test(wp): GEO content check and gap list`.

### Task 18: Package and staging runbook

**Files:**
- Create: `docs/wp/staging-runbook.md`, `wp-theme/cinewright/screenshot.png` (1200x900, from the home snapshot), `wp-theme/cinewright/readme.txt`
- Modify: `wp-theme/cinewright/style.css` (version `1.0.0`), `AGENTS.md` (Status)

- [ ] **Step 1:** Run `npm test && npm run snapshot && npm run lh && npm run package`. Expected: all pass; `dist/cinewright.zip` is under 2 MB with one top-level `cinewright/` folder.
- [ ] **Step 2:** Install the zip into a clean Playground with no fixtures through the Upload Theme screen and activate it. Expected: no PHP errors on `/`, on a 404, and on Appearance > Cinewright setup.
- [ ] **Step 3:** Write `docs/wp/staging-runbook.md` for the owner, in order:
  1. Take a full backup (files and database) in the Bluehost portal.
  2. Create a staging copy (Websites > Manage > Staging).
  3. On staging: Appearance > Themes > Add Theme > Upload Theme, choose `cinewright.zip`, Install Now, Activate.
  4. Appearance > Cinewright setup: import the `ready` pages; work through the `needs-review` list by hand.
  5. Appearance > Customize: hero photos, call to action, contact recipient, organisation facts. Fill in workshop details on each workshop page.
  6. Settings > Reading: set the static front page. Appearance > Menus: assign `primary` and `footer`. Settings > Permalinks: Save once (activates `/llms.txt`).
  7. Plugins: deactivate Elementor, Elementor Pro and each Elementor add-on listed in `docs/wp/inventory.json`. Keep them installed until sign-off.
  8. Turn on Bluehost page caching. Confirm PHP is 8.0 or later.
  9. Check every URL in `docs/wp/inventory.json` loads; send one contact form message; open `/llms.txt`, `/robots.txt`, `/wp-sitemap.xml`.
  10. Run PageSpeed Insights on the staging home page and one workshop page. Record scores. A Performance score under 100 with server response time flagged is a hosting matter: note it and the measured response time.
  11. Validate one workshop URL in Google's Rich Results Test and the Schema.org validator.
  12. Push staging to production only after sign-off. Roll back by reactivating `oceanwp-child` and the Elementor plugins, or by restoring the backup.

  State plainly that no hosting or WordPress credentials go in the repo.
- [ ] **Step 4:** Add npm script `review`: runs `wp:start`, waits for `http://127.0.0.1:9400/` to answer, then opens the home page with the admin session already logged in (Playground's blueprint `login` step). Add a "Review and edit locally" section to `AGENTS.md`: `npm run review` for a live site that reflects file saves on refresh; `npm run snapshot` for static copies in `dist/snapshot/`; local Customizer and workshop edits do not carry over to Bluehost; an optional rehearsal by importing a Bluehost backup into a local WordPress app (Studio or Local) and uploading the zip there.
- [ ] **Step 5:** Update the Status section of `AGENTS.md`. Commit `docs(wp): package and staging runbook`.

---

## What the owner still has to supply

These block a complete result but not the build: workshop dates, places and prices; where the primary call to action should lead if not `/contact/`; whether past offers (2018, 2021) are archived or marked as past; the recipient address for the contact form; original-size workshop photographs (current thumbnails are 400x210 and will look soft, though they will not fail Lighthouse); the festival countdown's target, without which the countdown is left out.
