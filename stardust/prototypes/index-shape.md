<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape
  writtenAt:        2026-12-04T14:55:00Z
  page:             index
  pageUrl:          https://cinewright.com/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  consumedBy:       impeccable:craft
  readArtifacts:
    - stardust/current/pages/index.json
    - stardust/current/pages/index.html
    - stardust/current/_brand-extraction.json
    - stardust/direction.md
    - stardust/direction.json
    - stardust/prototypes/index-improvements.md
    - design/ (DESIGN.md, PRODUCT.md, tokens)
  stardustVersion:  0.55.0
-->
---
slug: index
url: https://cinewright.com/
register: brand
surprise: low
dominantDimension: composition/photograph-led-ledger
---

# Page shape: index (home)

Single-variant run (N = 1), `ia-fidelity: reimagined`, Mode A. Surprise is `low`: brand-faithful plus the five improvements in `index-improvements.md`, plus the full signature (four-photograph hero sequence). `low` does not mean generic: the craft bar is the committed expressive axis (drenched hero, 104px display, full-width photography, arrival motion) inside the captured palette and families.

## Sections (in render order)

1. **header** (`system-component role: header`) — leader-white band (the logo needs a light ground): logo left, four-link nav (Home, Calendar, Inquiries, Productions) and the Maine Media Workshops + College mark right. Static, not sticky. Hrefs as captured. At 360px the nav is a second row of the same four links (no collapse unless the mobile audit demands it).
2. **hero-sequence** — the signature. Four captured photographs (`slider01-1-1.jpg`, `slider0202.jpg`, `kevin-beck-QcymFCzRYLI-unsplash-scaled.jpg`, `Taxi-wobilisque-scaled.jpg`) crossfading 1400ms with a 6000ms hold; slate scrim >= 0.65 under the text zone, no text-shadow. One `h1` "Documentary Travel Workshops" at the display size; one lede line ("Become a Cinewright! Learn to shoot, edit and tell a story in an exotic location or on-line with MAINE MEDIA WORKSHOPS +College"); the one primary action **Chat with Us** (`sms:++12022463321`) directly under the lede; a quiet text link "Upcoming 2026 Workshops" as the secondary. Ends directly on slate. Reduced motion: first photograph only, nothing advances.
3. **first-timer triptych** (`data-section="what-is-a-cinewright"`) — the three captured home tiles, promoted to answer the newcomer before any selling: What is a Cinewright? / Who We Are. / Why a Workshop?, each a 4:5 portrait frame (`supportive-caring-1024x1024-1.jpg`, `3.jpg`, `seakayak-regular.jpg`) with the title as a lower-third over a scrim and the captured sentence beneath, left-aligned. The middle frame drops 48px (staggered, not an equal 3-up). Each panel is one link (captured label href); each title is an `h2`. The captured duplicate second tile set (a responsive twin, with "Travel and learn like no other adventure..." and "Tom Donohue, EMMY nominated, ...") is dropped as a duplicate.
4. **workshops ledger** (`data-section="upcoming-workshops"`) — `h2` "Upcoming 2026 Workshops" (links to /calendar/), captured strapline "Experiential learning in Argentina, Maine and virtually on-line." Five ledger rows (4 Week Doc School, Launching Pad, Mexico Introduction, Mexico Advanced Project, Buenos Aires; captured order from the carousel's first slide): 16:9 frame (captured 400x210 thumbnails, rendered at about 480px so they are not upscaled past 1.2x), name as `h3`, facts line from captured values only. Launching Pad shows "Max: 8 students" and "One Hour Zoom Class per week" (from `pages/documentary-launching-pad.json`, a page dated 2021: owner to confirm for 2026). Every card shows a `data-placeholder` slot for dates and price, which the capture does not hold. All cards link /calendar/ (captured). Not a poster wall: a ledger, names at display scale, one row per workshop so a visitor can compare.
5. **testimonials** (`data-section="student-testimonials"`) — `h2` "Testimonials from our students" (captured as an animated headline). Left column: the three written quotes (David Jester, Gaetan Pelletier, Sharon Hughes) verbatim, left-aligned at body size, the first set larger as the lead; attribution as a lower-third (name only: no role or cohort was captured for written quotes). Right column: the three Vimeo tiles (captured overlay images `Seth-sin-letras.png`, `Gabriella-sin-letras-1024x556.png`, `Sorrel-sin-Letras.png`, 16:9, burned-in captions "Seth Young / Student / Cinewright Argentina", "Gabriella Loubriel / 4 Week Doc School (on-line)", "Sorrel Watson / 4 Week Doc School (on-line)") as poster-and-play links to the captured Vimeo player URLs (no embedded iframes: the prototype stays self-contained). Quotes and videos are deliberately not paired: the captured layout alternated them but the names differ.
6. **stat-row** (`data-section="tom-since-2002"`) — `h2` "Tom's workshops since 2002"; three display numerals: +30 Workshop, +200 Students, +6 Countries (captured figures and labels, verbatim), count-up on entry in the cinematic file.
7. **cta-band** (`role: cta-band`) — slate-raised full-width band: `h2` "Join me in Maine for CIFF." and "Make the film only you can make." with the single primary action **Chat with Us** (`sms:++12022463321`). Demoted from its captured position (between carousel and testimonials) to close the page after the proof. The captured countdown (00 Days 00 Hours 00 Minutes 00 Seconds) is dropped: its target event is not named anywhere in the capture (direction open item).
8. **footer** (`role: footer`) — one footer: slate-raised, "© COPYRIGHT - CINEWRIGHT" left (verbatim), Facebook and Instagram right (captured hrefs).

### Order versus the captured page

Captured: header, hero, tiles (twice), workshops carousel, CIFF band with countdown, testimonials, stats, footer. Proposed: header, hero, tiles (once, promoted to a lead panel for first-timers), workshops (promoted from a 400px carousel to a ledger with facts), testimonials, stats, CIFF band (demoted to closer, countdown dropped), footer. The IA priority `workshop-routing` (before testimonials) holds; `primary-conversion-route` holds (Chat with Us in the first viewport and again at the close); the hero sequence is locked and kept.

## Layout strategy

- Container 1200px (`--max-width`), prose 720px (`--max-prose`), 24px grid gap, section padding 32px mobile, 48px at 640px, 64px at 1024px (tokens). Mobile-first: only `@media (width >= N)` queries.
- Hero: full-bleed, `min-height` about 86vh capped, text zone bottom-left on the container, scrim `--scrim-hero` plus `--scrim-side`.
- Triptych: three columns from 1024px, middle frame offset 48px; stacks below 640px; 2 columns at 640px.
- Ledger: single column of rows; image-left (about 480px) and content-right from 1024px; stacked below.
- Testimonials: 7/5 columns from 1024px (quotes left, video tiles right); stacked below.
- Frame ratios: hero full-bleed (cropped to the viewport band), 4:5 portraits, 16:9 cards and video tiles.

## Key states

- Default: described above.
- Missing data: dates and prices render as `data-placeholder` slots (dashed 2px safelight outline, monospace "PLACEHOLDER" eyebrow, tinted ground).
- Reduced motion: hero shows photograph 1, no push-in, no parallax, no entrance transforms, counters show final values. No-JS: everything visible (cinematic file carries a `<noscript>` override).
- Loading/Error: not applicable (static page).

## Interaction model

- Header and footer links as captured. Hero primary and the CIFF band primary: `sms:++12022463321`.
- Hero secondary "Upcoming 2026 Workshops": in-page anchor to the ledger.
- Triptych panels, ledger rows: whole card is one link (stretched pseudo-element); focus ring is the orange outline.
- Video tiles: link to the captured Vimeo player URL in a new tab (`rel="noopener"`), play glyph drawn in CSS.

## Data attributes

- `header[data-section="header"][data-intent="navigate"][data-layout="contained"]`
- `section[data-section="hero"][data-intent="emotional hook and primary action"][data-layout="full-bleed"][data-media="image"][data-items="4"]`
- `section[data-section="what-is-a-cinewright"][data-intent="answer the first-timer"][data-layout="grid"][data-items="3"][data-media="image"]`
- `section[data-section="upcoming-workshops"][data-intent="help the visitor compare workshops"][data-layout="stack"][data-items="5"][data-media="image"]`
- `section[data-section="student-testimonials"][data-intent="build trust"][data-layout="split-media"][data-items="6"][data-media="video"]`
- `section[data-section="tom-since-2002"][data-intent="build trust"][data-layout="grid"][data-items="3"][data-media="none"]`
- `section[data-section="closing-cta"][data-intent="drive action"][data-layout="full-bleed"][data-media="none"]`
- `footer[data-section="footer"][data-intent="navigate"][data-layout="contained"]`

## Unsourced content (placeholder list)

- `section[data-section="upcoming-workshops"] .ledger__row .ph` (x5) — `other`: dates, place, price for each 2026 workshop; the capture holds none (the captured Launching Pad page is dated 2021, and the carousel gives names only).

Placeholder ribbon labels are direction-authorized chrome (friction #3) and are not listed. Not placeholders but flagged for the owner (see report): Launching Pad facts from a 2021-dated page; the captured stat label "Workshop" (singular).

## Open questions for craft

- Whether the ledger rows alternate image side. Resolved here: no, a straight ledger reads as a schedule and avoids a zig-zag template.
- Whether to embed Vimeo iframes. Resolved here: no, poster-and-link keeps the file self-contained and avoids four network embeds.

## Provenance (JSON)

```json
{
  "capturedSourceLineage": [
    { "section": "header", "source": "site-wide system-component: pages/index.json#ctas (Home, Calendar, Inquiries, Productions), logo, Maine Media mark (index.html header section)" },
    { "section": "hero-sequence", "source": "pages/index.json#headings[0..1], ctas[Chat with Us], _brand-extraction.json#voice.heroImage.slides" },
    { "section": "what-is-a-cinewright", "source": "index.html: three Elementor tiles (section 3817f5a5); the duplicate set (536eae2) dropped" },
    { "section": "upcoming-workshops", "source": "pages/index.json#headings 'Upcoming 2026 Workshops', carousel (5 slides), strapline; Launching Pad facts from pages/documentary-launching-pad.json" },
    { "section": "student-testimonials", "source": "pages/index.json#body quotes, #headings (3 names, 'Testimonials from our students'), media.iframes (3 Vimeo), cssBackgrounds overlays" },
    { "section": "tom-since-2002", "source": "pages/index.json#headings 'Tom's workshops since 2002'; counters in index.html (30, 200, 6)" },
    { "section": "closing-cta", "source": "pages/index.json#body 'Join me in Maine for CIFF.', 'Make the film only you can make.', Chat with Us; relocated and countdown dropped" },
    { "section": "footer", "source": "site-wide system-component: '© COPYRIGHT - CINEWRIGHT', Facebook, Instagram" }
  ],
  "antiTemplatePass": [
    { "pattern": "hero with floating pill (captured)", "defaultReflex": "centered-stack hero with two-button CTA pair", "alternatives": ["left-aligned text zone on a drenched photograph with one primary and a text link", "split hero, text left photograph right"], "picked": "left-aligned text zone, one primary under the lede, text link secondary", "rationale": "improvement 1; the hero is the locked signature so the photograph stays the full ground" },
    { "pattern": "three tiles", "defaultReflex": "3-up equal image-card grid", "alternatives": ["staggered 4:5 frames with lower-third titles", "one lead panel plus two stacked"], "picked": "staggered 4:5 frames with lower-thirds, middle offset", "rationale": "the captured tiles are portrait photographs already; the lower-third is the captured video-caption device (direction off-toolbox move)" },
    { "pattern": "5-card workshop carousel", "defaultReflex": "5-up image-card grid / poster wall", "alternatives": ["2-column grid of 16:9 cards", "ledger rows with name at display scale"], "picked": "ledger rows", "rationale": "decision content: a visitor compares names and facts; the ledger gives each workshop one row and keeps the 400px thumbnails below 1.2x upscale; reference-grounded alternatives skipped (Mode A, no research)" },
    { "pattern": "testimonial tiles (quote | video zig-zag)", "defaultReflex": "centred quote cards with avatars", "alternatives": ["quote/video alternating rows (captured)", "two columns: quotes left, reel right"], "picked": "two columns, left-aligned quotes with lower-third names, reel of posters right", "rationale": "Left-Edge Rule; unpairs quotes from videos whose names differ" },
    { "pattern": "stat row", "defaultReflex": "stat-callout bar of 3 boxed tiles", "alternatives": ["display numerals on hairline dividers", "inline sentence"], "picked": "display numerals on hairline dividers beside the h2", "rationale": "captured stat row kept as the brand's own proof (justified hit in direction.json)" }
  ],
  "substrateTransitions": {
    "default": "slate #101830",
    "exceptions": [
      { "section": "hero-sequence", "purpose": "photograph is the substrate; slate scrim and a final slate fade land it on the page ground" },
      { "section": "closing-cta", "purpose": "slate-raised band separates the close from the proof" }
    ]
  },
  "voiceClassification": [
    { "section": "header", "classification": "captured-verbatim" },
    { "section": "hero-sequence", "classification": "captured-verbatim", "source": "pages/index.json#headings, ctas" },
    { "section": "what-is-a-cinewright", "classification": "captured-verbatim" },
    { "section": "upcoming-workshops", "classification": "captured-verbatim; placeholder slots are direction-authorized chrome per friction #3" },
    { "section": "student-testimonials", "classification": "captured-verbatim" },
    { "section": "tom-since-2002", "classification": "captured-verbatim" },
    { "section": "closing-cta", "classification": "captured-verbatim" },
    { "section": "footer", "classification": "captured-verbatim" }
  ],
  "signatureElements": [
    { "kind": "hero photograph sequence", "capturedSource": "_brand-extraction.json#voice.heroImage.slides (4 slides; Elementor slideshow, fade, 500ms transition, 5000ms hold, ken burns zoom-out)", "mechanism": "four stacked img elements, CSS opacity keyframes (1400ms crossfade, 6000ms hold); cinematic file adds a slow push-in", "fallback": "prefers-reduced-motion: first photograph only, no advance; no-JS: CSS-only crossfade still runs" }
  ]
}
```
