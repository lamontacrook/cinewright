# Cinewright redesign

A redesign of https://cinewright.com/ (documentary travel workshops), produced with the
[stardust](https://stardust.style) skill (adobe/skills marketplace, v0.55.0) on top of
[impeccable](https://github.com/pbakaus/impeccable) (v4.13.1, a hard dependency).

This started as a design project. The deliverable is now a standalone WordPress theme
(`wp-theme/cinewright/`) built from the design and the homepage prototype. Prototypes and the
design specification remain the source of truth for the look. Nothing here is deployed; the owner
does the cut-over from a runbook that the plan produces later (`docs/wp/staging-runbook.md`, Task 18).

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
| `tools/` | Build scripts, such as `package.mjs`. |
| `playwright.config.mjs` | Test config; starts the Playground server itself. |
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
- In progress: the WordPress theme, per `docs/superpowers/plans/2026-12-10-cinewright-wp-theme.md`.

## Commands

Run from the repo root. Check state before doing anything:

```bash
node stardust/scripts/stardust/state.mjs summary
node stardust/scripts/stardust/ledger.mjs tail -n 10
node stardust/scripts/stardust/design-validate.mjs design
```

WordPress theme (WordPress runs only through `@wp-playground/cli`; no PHP or Docker needed):

```bash
npm run wp:start   # Playground on http://127.0.0.1:9400 (CW_PORT to change), admin logged in, theme mounted live
npm run wp:serve   # same, anonymous; what the tests use
npm test           # Playwright; starts and stops the Playground server itself
npm run package    # writes dist/cinewright.zip (single top-level cinewright/ folder)
```

Run the design detector on a prototype:

```bash
impeccable detect stardust/prototypes/index-cinematic.html
```

Playwright must be import-resolvable from the repo root (`npm i` restores it; use
`--legacy-peer-deps`). View a prototype with `open stardust/prototypes/index-cinematic.html`.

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
2. The primary "Chat with Us" call to action is an `sms:` link, which does nothing on most
   desktop browsers. It needs a form, email or booking link.
3. Past offers on `india-up-close` (2018) and `documentary-launching-pad` (2021): archive or mark.
   "Max 8 students" and the Zoom class line come from the 2021 page and may be out of date.
4. The body font is system-only, so it renders differently across machines.
5. Workshop thumbnails exist only at 400x210, so enlarged cards look soft without originals.
6. The target event for the festival countdown is unknown.

## Hosting

The live site runs on Bluehost as WordPress with Elementor and Elementor Pro, the OceanWP theme
(with an `oceanwp-child` child theme), and several Elementor add-ons. There is no stardust path to
WordPress. The plan is a standalone classic theme, `wp-theme/cinewright/`, uploaded as
`dist/cinewright.zip` and tested on a Bluehost staging site after a full backup; see
`docs/superpowers/plans/2026-12-10-cinewright-wp-theme.md`. Do not request or store hosting or WordPress credentials in this repo.

## Secrets

Never commit `.env` files, captured session state (`_storage-state.json`, `*-clearance.json`),
tokens or credentials. They are already git-ignored; keep it that way.
