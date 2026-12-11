<!-- stardust:provenance
  writtenBy: stardust:direct
  writtenAt: 2026-12-04T14:45:00Z
  readArtifacts:
    - stardust/state.json
    - stardust/current/_brand-extraction.json
    - stardust/current/_computed-styles.json
    - stardust/current/brand-review.html
    - stardust/current/design/PRODUCT.md
    - stardust/current/design/tokens/tokens.json
    - stardust/current/pages/index.json
    - stardust/current/pages/documentary-launching-pad.json
    - stardust/current/pages/india-up-close.json
    - stardust/current/pages/dancing-in-the-streets.json
    - stardust/current/pages/newsletter.json
    - stardust/current/assets/screenshots/ (thumbnails and crops only)
  synthesizedInputs: []
  stardustVersion: 0.55.0
-->
---
title: "More expressive and cinematic. Primary audience: new visitors deciding whether to sign up for a documentary travel workshop. Keep the Cinewright brand identity (logo, navy and orange), push toward bolder type, imagery and motion."
resolvedAt: 2026-12-04T14:45:00Z
toolkitVersion: "v1.0 (stardust v2)"
schemaVersion: 1
---

# Active direction (2026-12-04T14:45:00Z)

## Phrase

> More expressive and cinematic. Primary audience: new visitors deciding whether to sign up for a documentary travel workshop. Keep the Cinewright brand identity (logo, navy and orange), push toward bolder type, imagery and motion.

## Restatement

Keep the brand (logo, navy and orange, the captured type families, the four-photo hero) and raise its volume. Move the expressive axis from restrained to committed, with the hero drenched; make the tone warmer and more adventurous while staying credible; move distinctiveness from familiar to distinctive. Bolder means a larger and more disciplined type scale, heavier weights, stronger contrast, full-width photography and cinematic motion, all inside the captured palette and families. The reader is a new visitor deciding whether to sign up; the page should let a first-timer picture themselves making a film, then route them to the one action the site has: chat or inquire.

## Movements

- **register** — `brand` (inherited from `stardust/current/design/PRODUCT.md` and `_brand-extraction.json#register`)
- **expressive axis** — `restrained` → `committed`, drenched on the hero only (moved by "more expressive and cinematic", "bolder")
- **tone** — `neutral` → warmer and adventurous but credible (implied by "cinematic"; held back by the audience being a deciding buyer)
- **density** — `balanced` (default: the phrase did not move it; assumption recorded as `density: balanced (default)`; the multi-section hard floor of 40 to 64px also applies because the home page has more than 5 sections)
- **distinctiveness** — `familiar` → `distinctive` (implied by "expressive")
- **audience** — new visitors deciding whether to sign up for a documentary travel workshop (stated in the phrase); secondary: returning students and Maine Media Workshops + College alumni, press and partners (assumption from the co-brand mark and testimonials). Primary conversion: enquire about an upcoming workshop through the captured routes (Chat with Us, Inquiries, Calendar).
- **ia-fidelity** — `reimagined` (default; the phrase did not auto-pin it; assumption)
- **constraints** — brand-faithful (logo, navy, orange kept); `prefers-reduced-motion` fallback required; palette and type families pinned (Mode A)
- **motion** — requested by the user ("push toward ... motion"); register decision recorded below

Interpretation recorded as a named assumption: **"bolder type" is read inside Mode A** as a bolder type scale, weight and contrast using the captured families (Montserrat for headings, the captured Lucida Sans Unicode stack for body), not as new font families. **Mode A pin conflict check: none.** The phrase asks to keep the logo, navy and orange and to push type, imagery and motion, which does not require violating a pin, so failure mode (c) does not fire.

## Gaps and questions

None asked. Phase 1 (reasoning, plan, density and ia-fidelity defaults) was resolved upstream and handed to this run as fixed decisions; no clarifying question was put to the user in this run. Open product questions that the captured evidence cannot answer are listed under "Open items" below.

## Anchor references

- (none) — Mode A; the captured brand surface supplies the anchors and no reference research was run.

## Anti-references

- The Generic-2026-SaaS silhouette (toolkit § 1): "bolder" and "expressive" are its most common triggers; guardrailed.
- Film-cliché decoration: grain or noise overlays, clapperboard and film-strip icons, lens flares, letterbox black bars as ornament.
- Dark mode as a reflex: the slate ground is the brand's own captured home field, recorded as an audited hit rather than a style choice.
- Streaming-service poster-wall layouts and luxury-travel stock photography.

## Divergence inputs

- **mode** — Mode A (brand-faithful). Captured signal `signal-strong` (8 palette colours; Montserrat and Lucida Sans Unicode named). Palette and type families pinned to the captured surface; image-reuse contract holds (the four captured hero URLs, tile photographs and carousel images are reused at the same semantic position); synthesised placeholders are forbidden (gaps are shown as `data-placeholder`).
- **seed** — `Cinewright|2026-12-04` MD5 `16075ac6e96d0a2f749b91f35ea6a1b5` rolled `1950s × Cross-stitch sampler × Broadcast captioning × cream`. `picked_by`: deterministic roll then designer overrides. Overrides: decade → `2025-now` (the phrase asks for cinematic; a period idiom would age the brand), craft → `Photogram` (a stitched sampler has no tie to a photography workshop), ground → brand-native slate and white (Mode C override, reason `brand-faithful`). Retained from the roll: register `Broadcast captioning`, which becomes the lower-third attribution device and the facts-strip labelling, both already present in the captured video tiles.
- **font deck** — `brand-inherited` (`picked_by: user-constraint`): Montserrat headings, captured Lucida Sans Unicode body stack. Raleway, Roboto, Josefin Sans, Calibri and arial are retired from use (not added to).
- **palette** — inherited from `_brand-extraction.json` (`picked_by: user-constraint`), role-renamed to brand-native names: Slate #101830, Slate Raised #1f1d3a, Safelight #f25a28, Leader #ffffff, Proof Grey #f2f2f2, Script Grey #4a4a4a, Script Bold #333333, Cue Blue #1e73be. No new hex. The near-duplicate oranges #e15e2f, #f56d01 and #ff4900 and the amber #dd9933 collapse into Safelight; #000000 is dropped as unused. Scrims and shadows are alpha values of captured colours.
- **anti-toolbox audit** — 2 hits, both justified: Stat-callout bar (the capture's own counters, captured figures only) and the dark-mode palette family (inherited from the captured home field). Four near-hits audited and cleared (Generic-2026-SaaS silhouette, hero text without scrim, cream-family ground, uppercase condensed display). Four candidate moves removed (grain overlay, letterbox bars, sticky top nav, marquee). Two off-toolbox moves: the frame-ratio system and lower-third attribution on written quotes. Full record in `stardust/direction.json#divergence`.
- **brand-faithful inversions** — pure-white retention, hex format retention, saturated colour retention, sharp-corner retention on photography (with the applies-when note), reserved colour for Cue Blue. Pure-black retention, all-uppercase headings, photo-treatment, glassmorphism and gradient-text inversions do not apply to this capture.
- **type scale** — 1.333 ratio from 18px body (16, 18, 24, 32, 43, 57, 76, 104px); a deliberate step above the committed default of 1.25 because the user asked for bolder type. Replaces the captured 70/50/49/41/25/23/20/15px set.
- **density and spacing** — balanced: section padding 64 / 48 / 32px (desktop / tablet / mobile); 4pt spacing scale; container 1200px (captured Elementor 1140px widened one step), prose 720px (captured 700px).
- **radius, shadow** — photographs and cards 2px; buttons and badges 23px pills (captured); the captured 19px countdown radius and the white tile glow are retired; one trace of the pill glow stays as the primary button's hover and focus halo.

### Signature preservation

The home hero is a four-photograph background slideshow (`heroMedium` is null: no video, canvas or Lottie). It is preserved as a hero photograph sequence in the first viewport: the four captured photographs reused, crossfade kept, a static first-photograph fallback under `prefers-reduced-motion`, and a slate scrim under the text zone. Recorded as a `locked` entry in `iaPriorities[]`; exempt from the surprise budget and from `ia-fidelity`.

### Motion register decision

Register `arrival`, restricted to hero and gallery reveals. `registerRationale`: "user-phrase: 'push toward bolder type, imagery and motion' (with 'cinematic')"; the PRODUCT.md Brand Personality tags (`place-led`, `first-person`, `aspirational`) match no heuristic row cleanly, so the default `arrival` applies; tie-break against `editorial` because editorial refuses the count-ups the captured stat row uses, while arrival refuses only padding above 96px (64px used) and decorative motion on search surfaces (none exist). A `prefers-reduced-motion` fallback is mandatory. Tokens are the arrival defaults copied verbatim, plus `--crossfade-duration` 1400ms and `--slide-hold` 6000ms for the hero sequence. `direct` only selects; `prototype --cinematic` applies.

### IA priorities recorded (Mode A § 8)

Three entries in `stardust/direction.json#iaPriorities[]`: the primary conversion route (Chat with Us, Inquiries, Calendar; verbs reused verbatim, no "Enrol" or "Register" introduced because no enrolment flow was captured), the workshop routing band before the testimonials, and the hero photograph sequence (locked). No § 8 trigger verb (buy, donate, apply, search row, crisis line) fires on the capture; the first two are recorded conservatively as `movable` under `reimagined`.

### Improvements list

`stardust/prototypes/index-improvements.md`: five items (hero scrim and detached action; orange family and contrast; type scale and heading order; workshop discovery, buried facts and past-dated offers; two shells, dead zones and the newsletter shortcode). Variant A renders against it.

## Command sequence (proposed)

1. `$stardust direct` (this run: direction, tokens, `design/`, improvements list)
2. `$stardust prototype index --cinematic` — shape brief, then render the home page against `design/` with the arrival register applied (this is the next step; nothing is rendered by `direct`)
3. `$impeccable critique` on the rendered prototype — verify the move landed without film-cliché or SaaS-silhouette slop
4. `$impeccable polish` — final pass
5. Prototype the four interior page types under the same shell, then `$stardust migrate`

## User confirmation

Not interactive in this run. The phrase is the user's, verbatim. The Phase 1 plan and every movement above were fixed by the orchestrating agent before this run and handed over as named assumptions; they were not re-confirmed with the user here. Correct any of them (notably density, ia-fidelity and the type-scale ratio) and `direct --re-direct` or a refinement will update the tokens.

## Pages in scope

- `index`, `documentary-launching-pad`, `india-up-close`, `dancing-in-the-streets`, `newsletter` (all 5 extracted pages: `extracted` → `directed`).

## Named deviations

- **Ledger phase names.** `ledger.mjs` has no `direct` entry in its `PHASES` table, so `--strict` refuses every `direct` line (exit 2). Lines were appended in plain mode with phase names taken from the SKILL.md headings (`divergence`, `improvements`, `product`, `design`, `direction`); each prints an "unknown skill" warning. The table needs a `direct` entry upstream.
- **Root links and `.hlxignore` not written.** Phase 4 step 3 says to link `DESIGN.md` and `PRODUCT.md` at the project root and list `design/` in `.hlxignore`. The project is not an EDS project and this run was limited to `design/`, `stardust/` and `.impeccable/design.json`, so neither was done.
- **Stitch lint did not run.** `@google/design.md` 0.4.0 is not installed; the validator exits 0 with one `stitch-lint-skipped` warning.
- **Deliverable changed to a WordPress theme (2026-12-10).** The stardust migrate, deploy and rollout phases target AEM Edge Delivery and stay out of scope. The homepage prototype and `design/` are implemented as a standalone classic theme in `wp-theme/cinewright/`, tested through WordPress Playground and Lighthouse. Uncaptured pages go through extract and prototype first. See `docs/superpowers/plans/2026-12-10-cinewright-wp-theme.md`.
- **Seed roll overridden twice** (decade, craft) and the ground by Mode C; recorded in `direction.json#divergence.seed.overrides`.

## Open items (owner or next step)

- 2026 dates, prices and enrolment route for each workshop were not captured; the design shows `data-placeholder` slots. The owner must supply them.
- Past-dated offers (india-up-close, 2018, "$6280 USD (SAVE 20%) – FOUR SPOTS LEFT!"; launching-pad, 2021) need an owner decision: archive, or mark as past.
- The logo exists in one raster variant (orange and black on transparent) and needs a light ground; a monochrome or inverted variant would let it sit on slate.
- The body stack "Lucida Sans Unicode", "Lucida Grande" is a system stack that is not loaded, so body rendering varies by platform; kept because Mode A pins the captured body stack. Options: keep, or choose a captured web-loaded body family (Roboto or Raleway) in a refinement.
- The home carousel thumbnails exist at 400×210 only; 16:9 cards at 560px or wider need the original photographs from the owner, or the images will soften.
- The extraction records the hero at 1440×900 while the full-page screenshot paints it 536px tall (y 182 to 717); the slideshow height is viewport-dependent. Only slide 1 was seen; contrast on slides 2 to 4 is unmeasured.
- The countdown's target event is not stated anywhere in the capture; the target design keeps a countdown only when its event is named.

---

# History

(none; first direction)
