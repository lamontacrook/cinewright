# Cinewright redesign

A redesign of https://cinewright.com/ (documentary travel workshops), produced with the
[stardust](https://stardust.style) skill (adobe/skills marketplace, v0.55.0) on top of
[impeccable](https://github.com/pbakaus/impeccable) (v4.13.1, a hard dependency).

This started as a design project. The deliverable is now a standalone WordPress theme
(`wp-theme/cinewright/`) built from the design and the homepage prototype. Prototypes and the
design specification remain the source of truth for the look. Nothing here is deployed; the owner
does the cut-over from the runbook `docs/wp/staging-runbook.md`.

## Goal

- **Deliverable:** a standalone WordPress theme, `wp-theme/cinewright/`, that implements the
  design below, scores 100 on Lighthouse and gives clean structured facts to AI search.
- **Direction:** more expressive and cinematic.
- **Audience:** new visitors deciding whether to sign up for a documentary travel workshop.
- **Mode:** brand-faithful. Palette, logo and font families are pinned to what was captured
  from the live site. "Bolder" means scale, weight, contrast, imagery and motion. It does not
  mean new fonts or colours.

## Where things are

| Path | What it is |
|---|---|
| `stardust/current/` | Captured evidence of the live site (pages, screenshots, brand extraction, `design/` describing the current site). Read-only evidence; do not edit. |
| `design/` | Target design context: `tokens/tokens.json`, `DESIGN.md`, `PRODUCT.md`, `context.json`. |
| `stardust/direction.md`, `stardust/direction.json` | The resolved direction and reasoning trace. |
| `stardust/prototypes/` | `index-proposed.html` (static), `index-cinematic.html` (motion), `index-shape.md` (page brief), `index-improvements.md`. |
| `stardust/state.json` | Per-page status. `index` is prototyped; the other four pages are directed. |
| `stardust/journal.md`, `stardust/status.jsonl` | Append-only history. Add entries; never rewrite old ones. |
| `stardust/scripts/` | Copies of the plugin scripts the pipeline runs. |
| `wp-theme/cinewright/` | The WordPress theme (the deliverable). |
| `tests/wp/` | Playground blueprints, fixtures mu-plugin and Playwright specs. |
| `tools/` | Build scripts: `package.mjs`, `review.mjs`, `snapshot.mjs`, `lh.mjs`, `build-content.mjs`, `build-tokens.mjs`, `standins.mjs`. |
| `docs/wp/` | `staging-runbook.md` (the owner's cut-over steps), `inventory.json` (the 41 live pages and plugins), `components.md`, `lighthouse-results.md`, `geo-gaps.md` (what AI search still lacks). |
| `dist/snapshot/` | Static copies of every audited page, for the Lighthouse and detector gates (git-ignored). |
| `playwright.config.mjs`, `playwright.snapshot.config.mjs`, `lighthouserc.json` | Test configs (Playground tests; snapshot tests) and the Lighthouse assertions. |
| `dist/` | Built `cinewright.zip` (git-ignored). |
| `docs/superpowers/plans/` | The WordPress theme implementation plan. |
| `.impeccable/` | Design-detector config, including narrowly scoped ignore entries. |

Screenshots, `stardust/validation/` and `stardust/.work/` are git-ignored run residue.

## Status

- Done: extract (5 pages), direct, prototype for the homepage.
- Not approved: the homepage prototype. Approval folds it back into `design/`.
- Not started: prototypes for `dancing-in-the-streets`, `documentary-launching-pad`,
  `india-up-close`, `newsletter`.
- Not run, and out of scope: stardust migrate, deploy and rollout (they target AEM Edge Delivery).
- Done: the WordPress theme `wp-theme/cinewright/` (version 1.0.0), per
  `docs/superpowers/plans/2026-12-10-cinewright-wp-theme.md`. It packages to `dist/cinewright.zip`
  (about 0.4 MB) and a clean Playground install from the zip showed no PHP errors. The inventory now
  holds 41 pages, not 5.
- Gates, honest results (local, on stand-in photos cut from screenshots, not on the live site):
  Playwright suite and the accessibility and detector gate pass; Lighthouse mobile on 42 snapshot
  pages: 32 at 100 in all four categories, 10 at 100 in Performance, Accessibility and Best practices
  with one named SEO exception each (pages hidden from search on purpose, a locked page, and two
  pages whose captured link wording is "here" and "LEARN MORE"). Mobile and desktop results are in
  `docs/wp/lighthouse-results.md`. The live site has not been measured; do not claim 100 for it.
- Nothing is deployed. Next: the owner follows `docs/wp/staging-runbook.md` on a Bluehost staging copy.

## Commands

Run from the repo root. Check state before doing anything:

```bash
node stardust/scripts/stardust/state.mjs summary
node stardust/scripts/stardust/ledger.mjs tail -n 10
node stardust/scripts/stardust/design-validate.mjs design
```

WordPress theme (WordPress runs only through `@wp-playground/cli`; no PHP or Docker needed):

```bash
npm run review        # live local site, admin logged in, opens the browser; Ctrl-C stops it
npm run wp:start      # Playground on http://127.0.0.1:9400 (CW_PORT to change), admin logged in, theme mounted live
npm run wp:serve      # same, anonymous; what the tests use
npm test              # Playwright; starts and stops the Playground server itself
npm run snapshot      # static copies of every audited page in dist/snapshot/
npm run test:snapshot # Playwright checks against the snapshot (detector and accessibility)
npm run lh            # Lighthouse (mobile) on the snapshot; `node tools/lh.mjs --desktop` for desktop
npm run build:tokens  # tokens.css from design/tokens/tokens.json (`npm run check:tokens` only checks)
npm run build:content # page markup in wp-theme/cinewright/content/ from the captured pages
npm run package       # writes dist/cinewright.zip (single top-level cinewright/ folder)
```

Run the design detector on a prototype:

```bash
impeccable detect stardust/prototypes/index-cinematic.html
```

Playwright must be import-resolvable from the repo root (`npm i` restores it; use
`--legacy-peer-deps`). View a prototype with `open stardust/prototypes/index-cinematic.html`.

## Review and edit locally

- `npm run review` starts a live site at `http://127.0.0.1:9400/` (`CW_PORT` to change), already logged
  in as admin, and opens it in your browser. The theme folder is mounted, so a saved file shows on
  refresh. Ctrl-C stops the server.
- `npm run snapshot` writes static copies of every audited page to `dist/snapshot/`, which you can open
  from disk or feed to `npm run lh`.
- Edits made on the local site (Customizer settings, workshop details, pages) are not saved anywhere
  that carries over to Bluehost. The local site is rebuilt from the theme files each time. Make real
  edits on staging, following `docs/wp/staging-runbook.md`.
- Optional rehearsal: import a Bluehost backup into a local WordPress app (WordPress Studio or Local),
  then upload `dist/cinewright.zip` there with Appearance > Themes > Add Theme > Upload Theme.

## Rules

- **Use the pipeline.** Drive redesign work through the stardust skills (`extract`, `direct`,
  `prototype`) and record any deviation in `stardust/direction.md`. Do not hand-build a parallel
  crawler or compiler.
- **Never invent facts.** Workshop dates, places, prices and enrolment details were not captured.
  They are dashed `data-placeholder` slots. Leave them until the owner supplies real values.
  Headlines, workshop names and testimonials are the captured wording.
- **Stay brand-faithful.** No new fonts or colours outside the captured set (Montserrat headings,
  the Lucida Sans Unicode body stack, the eight captured hex values in `design/tokens/tokens.json`).
- **Do not edit captured evidence** in `stardust/current/` to silence a finding. Suppress with
  `impeccable hooks ignore-value <rule> <value> --file <path> --reason ...` and say why.
- **Shipped prototypes must stay at 0 detector findings**, work at 360px width, keep 44px touch
  targets, and honour `prefers-reduced-motion` and no-JavaScript.
- **Do not crawl the live site beyond the stated page cap**, and keep the 1000ms pacing.
- **Use plain verbs and sentence case** in copy. Preserve the captured voice.

## Open owner decisions

1. Dates, places and prices for the five workshops.
2. The primary "Text Me" call to action (captured as "Chat with Us") is an `sms:` link, which does
   nothing on most desktop browsers. The theme also links to the Contact page. It needs a form,
   email or booking link.
3. Past offers on `india-up-close` (2018) and `documentary-launching-pad` (2021): archive or mark.
   "Max 8 students" and the Zoom class line come from the 2021 page and may be out of date.
4. The body font is system-only, so it renders differently across machines.
5. Workshop thumbnails exist only at 400x210, so enlarged cards look soft without originals.
6. The target event for the festival countdown is unknown.
7. Search descriptions, titles and social tags have two modes. With no SEO plugin active the theme
   writes them, and this is the mode every local Lighthouse and GEO check measured. With Yoast or
   another SEO plugin active the theme stands those tags down and the owner writes descriptions in
   that plugin; the theme still prints event and video structured data, `/llms.txt` and the crawler
   rules. The runbook recommends deactivating Yoast on staging for the first check. Which mode the
   live site uses is the owner's choice.

## Hosting

The live site runs on Bluehost as WordPress with Elementor and Elementor Pro, the OceanWP theme
(with an `oceanwp-child` child theme), and several Elementor add-ons. There is no stardust path to
WordPress. The plan is a standalone classic theme, `wp-theme/cinewright/`, uploaded as
`dist/cinewright.zip` and tested on a Bluehost staging site after a full backup; see
`docs/superpowers/plans/2026-12-10-cinewright-wp-theme.md`. Do not request or store hosting or WordPress credentials in this repo.

## Secrets

Never commit `.env` files, captured session state (`_storage-state.json`, `*-clearance.json`),
tokens or credentials. They are already git-ignored; keep it that way.
