# Journal — Cinewright redesign

Chronological log of every prompt execution. Most recent at the bottom.
See `skills/stardust/reference/journal-format.md` for entry format.

---

## 2026-12-04T14:45:30Z — Divergence, Improvements, Product, Design and Direction phases — brand-faithful direction resolved for cinewright.com

**Prompt:** Run the stardust direct phases 2, 2.5, 3, 4 and 5 for the five extracted pages with the user's phrase ("More expressive and cinematic ... push toward bolder type, imagery and motion") and Phase 1 decisions already fixed by the orchestrator.

**Decisions:**
- Mode A (brand-faithful), signal-strong. Palette and type families pinned; no pin conflict, so failure mode (c) did not fire. "Bolder type" read as scale, weight and contrast in the captured families.
- Movements: expressive restrained to committed (hero drenched), tone warmer but credible, distinctiveness familiar to distinctive, density balanced (default), ia-fidelity reimagined (default).
- Seed rolled 1950s x Cross-stitch sampler x Broadcast captioning x cream; decade and craft overridden by the designer (2025-now, Photogram), ground overridden brand-faithful (Mode C); register retained as the lower-third device.
- Palette: the 8 captured colours renamed brand-native (Slate, Slate Raised, Safelight, Leader, Proof, Script, Script Bold, Cue Blue); three near-oranges and the amber hover collapsed; no new hex.
- Type: Montserrat only for headings; 1.333 scale from 18px body to a 104px hero display; Raleway, Roboto, Josefin Sans, Calibri and arial retired.
- Motion register arrival, restricted to hero and gallery reveals, reduced-motion fallback mandatory; hero slideshow kept as a photograph sequence (locked signature).
- N = 1 variant: design/ at project root. `.hlxignore` and root DESIGN.md / PRODUCT.md links skipped (not an EDS project; write scope limited).
- Five improvements written against evidence read from thumbnails and crops of the captured screenshots and computed contrast ratios.

**Artifacts touched:**
- stardust/prototypes/index-improvements.md — created
- design/tokens/tokens.json, design/DESIGN.md, design/PRODUCT.md, design/context.json — created
- .impeccable/design.json — updated (sidecar from tokens)
- stardust/direction.json, stardust/direction.md — created
- stardust/state.json — updated (direction block; 5 pages extracted to directed)
- stardust/status.jsonl — appended (direct phases, non-strict)
- stardust/current/** — read

**Findings worth flagging:**
- `ledger.mjs` has no `direct` entry in its PHASES table: `--strict` refuses every direct line. Plain-mode lines were written with SKILL.md heading names.
- The extraction records the home hero at 900px tall; the full-page screenshot paints 536px. Only slide 1 was visible for contrast checks.
- White-on-#e15e2f (3.59:1), #f25a28 on white (3.35:1), orange footer links on #f2f2f2 (2.99:1) and #1e73be on navy (3.56:1) all fail AA; the redesign pairs orange fills with slate labels (5.24:1) and uses blue on white only.
- india-up-close still shows a 2018 "last minute promotional price" and the 2026 carousel includes Launching Pad, whose own page is dated 2021.

**Open questions:**
- Are density balanced and ia-fidelity reimagined (both defaults) what the owner wants? (assumed yes)
- Is the system-only Lucida Sans Unicode body stack acceptable, or should a captured web-loaded family replace it? (kept as captured)
- 2026 workshop dates, prices and the enrolment route (none captured).

**Next:** `$stardust prototype index --cinematic` to write the shape brief and render the home page against design/.

---

## 2026-12-04T14:56:00Z — Prototype — Phase 1 shape brief for index written

**Prompt:** Run stardust:prototype index with the cinematic layer, run every gate, stop before approval.

**Decisions:**
- Brief authored directly (no impeccable shape, per page-shape-brief.md); the user-confirmation wait was skipped because the orchestrating agent delegated the whole run and review happens on the finished files.
- Section order: header, hero sequence, first-timer triptych (promoted), workshops ledger (promoted from carousel), testimonials, stats, CIFF closing band (demoted, countdown dropped), footer.
- Captured duplicate tile set dropped; Vimeo posters link out instead of iframes; placeholders for dates and prices.

**Artifacts touched:**
- stardust/prototypes/index-shape.md — created
- stardust/.work/prototype/ — thumbnails of captured screenshot and video posters (looked at downsized)

**Open questions:** none yet

**Next:** Phase 2 render via impeccable craft.

---

## 2026-12-04T15:20:00Z — Prototype — Phase 2 render and quality gates for index complete

**Prompt:** Run stardust:prototype index with the cinematic layer, run every gate, stop before approval.

**Decisions:**
- Rendered index-proposed.html (static) and index-cinematic.html (arrival register from direction.json: Lenis sidecar, hero push-in and parallax, rising plate, scroll reveals, one-time count-up).
- Fixed reveal triggers that could not finish at max scroll (closing band) by capping triggers to the reachable range; raised nav and text-link targets to 44px.
- Anti-toolbox: two hits already recorded in direction.json (stat bar, dark palette), both justified; no new hits. Montserrat detector warning is the pinned brand family, no ignore entry added.

**Artifacts touched:**
- stardust/prototypes/index-proposed.html, index-cinematic.html, lenis.min.js, lenis.min.css, assets/favicon.jpg — created
- stardust/state.json — index set to prototyped
- stardust/validation/index/ — motion screenshots

**Open questions:**
- 2026 dates, prices and the enrolment route for the five workshops (placeholders).
- Primary CTA is an sms: link (captured); confirm a desktop-friendly route.
- Launching Pad facts (Max: 8 students, One Hour Zoom Class per week) come from the 2021 capture.

**Next:** human review of the two files; approval is not run.

---

## 2026-12-10T17:00:00Z — Change of direction: WordPress theme as the deliverable

**Prompt:** Turn the design prototype repo into a standalone WordPress theme that targets 100 on Lighthouse and strong GEO.

**Decisions:**
- Deliverable is `wp-theme/cinewright/`, a classic theme. Edge Delivery migrate, deploy and rollout stay out of scope.
- WordPress runs locally only through `@wp-playground/cli`; Playwright tests start the server themselves.

**Files touched:**
- AGENTS.md, stardust/direction.md, package.json, .gitignore — updated
- wp-theme/cinewright/, tests/wp/, tools/package.mjs, playwright.config.mjs — created

**Next:** Task 2 of the plan.

---

## 2026-12-10 — whole-site inventory (WordPress theme plan, task 2)

Owner approved raising the crawl cap for this task. Sitemap: `sitemap_index.xml` (Yoast; `wp-sitemap.xml` 301s to it) lists 39 public URLs across the post, page, oceanwp_library, elementor-hf, category and post_tag sitemaps. Crawled the 34 not yet captured with `stardust/scripts/extract/crawl.mjs` (`--pages-file`, `--skip-captured`, `--max 0`, concurrency 2, 1000ms pacing): 34/34 captured, 0 failed. Four URLs (two `?oceanwp_library=` templates, two `/elementor-hf/` templates) redirect to the homepage and were captured as homepage copies; five tag archives duplicate the category archive. The live homepage now says "Upcoming 2027 Workshops" / "Text Me", unlike the 2026-12-04 capture. Phases 2.5 to 5 (vision check, brand surface, design seed) were not re-run: brand is pinned and unchanged. `state.json` now lists 39 pages (34 new ones `extracted`). Output: `docs/wp/inventory.json`.

---

## 2026-12-10 — homepage refresh and inventory extension (WordPress theme plan, task 2 follow-up)

Re-captured the homepage with the bundled crawler (`--pages https://cinewright.com/ --max 1`, 1000ms pacing; the crawler has no `--refresh` flag, so the single-page run overwrote `index.{json,html}`). Changes against the 2026-12-04 capture: "Chat with Us" became "Text Me" (href unchanged), "Upcoming 2026 Workshops" became "Upcoming 2027 Workshops", "Who We Are." (a link to /who-we-are/) became unlinked "Who am I?", "Argentina" became "South America" in the "Experiential learning" line, "Join me in Maine for CIFF." became "Join me for Crafting Your Story.", the countdown target moved from Sep 14 2026 19:00 to Jan 09 2027 19:00 (-3), and the counters' "+" moved from prefix to suffix. The homepage prototype was built from the earlier text and is now stale in those places; the status stays `prototyped` (history entry only). The crawler's capture hooks also added file-scoped detector ignore entries for the captured HTML to `.impeccable/config.json`. `docs/wp/inventory.json` gained `migrate`, `past`, `representative`, `posts` and `seoPlugin`.

---

## 2026-12-10 — inventory fix round 1 (WordPress theme plan, task 2)

Captured the two navigation-linked pages missing from the sitemap with the bundled crawler (`--skip-captured`, 1000ms pacing): `/videos-2/` and `/4-week-doc-school-private/` both return 200 with a WordPress post-password form, content not captured. Inventory corrections: `dancing-in-the-streets` typed `post`, `spain` is the workshop representative, `production-splash-page` lost an artifact video record, `past` made consistent for 2021-only pages.

---

## 2026-12-10 — prototypes recorded (WordPress theme plan, task 6b)

The nine prototypes in `stardust/prototypes/*-proposed.html` (spain, what-is-a-cinewright-2, backwindow, category-buenos-aires, dancing-in-the-streets, calendar, contact, newsletter, registration-doc-school; commit 63b22ce) were never recorded. They are now `prototyped` in `state.json` through `state.mjs advance`. They were written in parallel and use different class names for the same parts, so `docs/wp/components.md` supersedes their class names; where a prototype differs, that file wins for the theme.

---

## 2026-12-11 — WordPress theme reached package stage (WordPress theme plan, task 18)

The `cinewright` theme is built and packaged: `npm run package` writes `dist/cinewright.zip` (about 0.4 MB, one top-level `cinewright/` folder, version 1.0.0, with `readme.txt` and a 1200x900 `screenshot.png`). A clean Playground install from the zip, through the Upload Theme screen, showed no PHP errors on `/`, a 404 and Appearance > Cinewright setup. That install found one defect, fixed in the same commit: WordPress 7.2 passes a value to the menu callback, which the setup screen read as the manifest ("The manifest is not a list of entries"); the menu now calls a wrapper with no arguments.

Local Lighthouse (mobile, 42 pages): 32 at 100 in all four categories, 10 at 100 in three with one named SEO exception each; see `docs/wp/lighthouse-results.md`. These are local results on stand-in photos, not a result for the live site.

Nothing is deployed. The owner does the cut-over from `docs/wp/staging-runbook.md`. No prototype or `design/` change; the homepage prototype is still not approved.

---
