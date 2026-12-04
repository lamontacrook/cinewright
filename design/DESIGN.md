---
name: "Cinewright"
description: "Documentary travel workshops taught by Tom Donohue: a slate-dark, photograph-led system with one orange safelight."
colors:
  slate: "#101830"
  slate-raised: "#1f1d3a"
  safelight: "#f25a28"
  leader: "#ffffff"
  proof: "#f2f2f2"
  script: "#4a4a4a"
  script-bold: "#333333"
  cue-blue: "#1e73be"
  bg: "#101830"
  fg: "#ffffff"
  accent: "#f25a28"
typography:
  display:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "104px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-1px"
  h1:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "76px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.5px"
  h2:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "57px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.5px"
  h3:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "43px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0px"
  h4:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0px"
  h5:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0px"
  body:
    fontFamily: "\"Lucida Sans Unicode\", \"Lucida Grande\", sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0.2px"
  body-sm:
    fontFamily: "\"Lucida Sans Unicode\", \"Lucida Grande\", sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.2px"
  label:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.4px"
rounded:
  primary: "2px"
  button: "23px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  "2xl": "64px"
components:
  button-primary:
    backgroundColor: "{colors.safelight}"
    textColor: "{colors.slate}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "14px 28px"
  button-secondary:
    backgroundColor: "{colors.slate-raised}"
    textColor: "{colors.leader}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "14px 28px"
  card:
    backgroundColor: "{colors.slate-raised}"
    textColor: "{colors.proof}"
    typography: "{typography.body}"
    rounded: "{rounded.primary}"
    padding: "24px"
  badge:
    backgroundColor: "{colors.safelight}"
    textColor: "{colors.slate}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.button}"
    padding: "4px 12px"
  link:
    textColor: "{colors.leader}"
    typography: "{typography.body}"
  link-paper:
    textColor: "{colors.cue-blue}"
    typography: "{typography.body}"
---

<!-- stardust:provenance
  writtenBy:        stardust:direct
  writtenAt:        2026-12-04T14:44:00Z
  readArtifacts:
    - stardust/current/_brand-extraction.json
    - stardust/current/_computed-styles.json
    - stardust/current/design/DESIGN.md
    - stardust/current/design/tokens/tokens.json
    - stardust/prototypes/index-improvements.md
    - design/PRODUCT.md
  synthesizedInputs: []
  stardustVersion:  0.55.0
-->

# Design System: Cinewright (target)

## Overview

**Creative North Star: "House Lights Down"**

The page goes dark the way a cinema does before the reel starts, and the photograph becomes the light source. Slate is the room, one orange safelight marks where to act, and everything else is a still from a real workshop shown large. The site keeps what the capture already owns (the logo, the navy home field, the orange, Montserrat) and pushes it: a bigger and more disciplined type scale, full-width photography with a scrim you can read through, and motion that reveals the next photograph or the next fact.

The expressive axis is committed everywhere and drenched on the hero only. Tone moves from neutral to warmer and adventurous, but credible: facts, group sizes and named people carry the confidence, not adjectives. Density is balanced (64px sections on desktop).

Key characteristics:
- Slate ground site-wide; white (leader) for the header band, paper sections and headlines; one orange.
- Montserrat at 800 and 600 on a 1.333 scale up to a 104px hero display; body in the captured Lucida Sans Unicode stack at 18px.
- Photography first: heroes and workshop cards are full-width image frames with named aspect ratios, never thumbnails.
- One shell for every page type: white header band, slate body, one footer.
- Motion limited to hero and gallery reveals (arrival register), always with a static fallback.

Voice: first-person and inviting, plain about credentials. "Join me in Maine for CIFF." "Make the film only you can make." Mixed-case headings. No invented copy, figures or dates.

## Colors

A slate field with one warm light and two whites. All values are the captured palette; nothing is new.

### Primary
- **Safelight** (#f25a28): the Cinewright orange. The single action colour: button and badge fills (label in slate, 5.24:1), text and rules on slate (5.24:1) or slate-raised (4.84:1). On white it is only for text of 24px and above (3.35:1), never for body links or small labels.

### Secondary
- **Cue Blue** (#1e73be): links inside paper (white) surfaces only (4.94:1 on white). On slate it fails (3.56:1), so links on slate are white with an orange underline.

### Neutral
- **Slate** (#101830): the page ground and the base of every scrim.
- **Slate Raised** (#1f1d3a): cards, stat and countdown tiles, footer. Safelight on it is 4.84:1.
- **Leader** (#ffffff): the header band (the logo needs a light ground), paper sections for long reading, headlines on slate (17.57:1).
- **Proof Grey** (#f2f2f2): body copy on slate (15.69:1). The captured interior footer grey.
- **Script Grey** (#4a4a4a, 8.86:1 on white) and **Script Bold** (#333333): body and headings on paper surfaces.

### Named Rules
**The One Safelight Rule.** Orange appears once per view as the action, plus rules and large numerals. It is never spread across decorations. The three captured near-oranges (#e15e2f, #f56d01, #ff4900) and the amber hover (#dd9933) are retired into this one value.

**The Scrim Rule.** Text over photography sits on a slate scrim at least 0.65 opaque in the text zone (white text stays at or above 5.5:1 over a pure-white photo). No text-shadow substitutes for a scrim.

**The Paper Rule.** Long reading (policies, itineraries) may switch to a leader-white section with script-grey text; it never mixes with slate inside one block.

## Typography

**Display and heading font:** Montserrat (Google Fonts, `display=swap`; load 600 and 800), with `sans-serif` fallback. One family for every heading on every page; Raleway, Roboto, Josefin Sans, Calibri and arial from the capture are retired.
**Body font:** "Lucida Sans Unicode", "Lucida Grande", sans-serif, as captured. This is a system stack; it is not loaded, so rendering varies by platform (see the open item in direction.md).

**Character:** Heavy geometric headlines against a plain humanist body. The contrast in weight, not decoration, is the expressiveness.

### Hierarchy
- **Display** (800, 104px or `clamp(3rem, 8vw, 6.5rem)`, line 1.1, -1px): one per site, the hero headline, first viewport only.
- **H1** (800, 76px, 1.1): page title; exactly one per page.
- **H2** (800, 57px, 1.1): section title.
- **H3** (600, 43px, 1.1): card and subsection title.
- **H4** (600, 32px, 1.1): lower-third names, facts-strip titles.
- **H5** (600, 24px, 1.25): small titles, quote attribution.
- **Body** (400, 18px, 1.65, 0.2px): prose, capped at 72ch (`max.prose` 720px).
- **Body small** (400, 16px, 1.5): captions, fine print, footer. Nothing is smaller than 16px.
- **Label** (Montserrat 600, 16px, 0.4px): buttons, nav, units.

Scale ratio is 1.333 (fourth) from 18px body, a deliberate step above the 1.25 default for the committed axis, because the user asked for bolder type. It replaces the captured 70/50/49/41/25/23/20/15px set.

### Named Rules
**The Left-Edge Rule.** Reading text (quotes, paragraphs) is left-aligned. Centring is for single-line headings and numerals only.
**The One H1 Rule.** Student names and card titles are not headings above their level; the heading order follows the outline.

## Layout

Full-bleed bands on a 1200px container (the captured Elementor boxed width of 1140px, widened one step) with a 720px prose column (the captured 700px entry header, widened). Section padding is 64px on desktop, 48px tablet (below 1024px), 32px mobile (below 640px); the hard floor for multi-section brand pages (40 to 64px) holds. Spacing is a 4pt scale (4, 8, 16, 24, 48, 64). Grids use 24px gaps. Photography runs edge to edge inside bands; text blocks stay on the container.

Every photograph lives in a named frame ratio so a series reads as one reel: 2.39:1 for wide hero or gallery bands, 16:9 for cards, 4:5 for portraits. Frames crop the captured photographs; they never stretch them.

The first viewport of the first page of any visit shows, in order: the header band, the hero image, one headline, one line of subcopy, one primary action. The hero ends directly on the slate field, with no light band between.

## Elevation & Depth

Depth comes from the scrim, from slate-raised cards on slate, and from a hairline frame, not from glow. The captured white glow around tiles is retired because it only read against navy and vanished on the white seam; one trace of it stays as the primary button's hover and focus halo.

### Shadow Vocabulary
- **Frame** (`box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14)`): hairline around photographs and cards on slate.
- **Lift** (`box-shadow: 0 24px 48px -16px rgba(0, 0, 0, 0.55)`): cards that sit over photography.
- **Pill glow** (`box-shadow: 0 2px 12px 0 rgba(255, 255, 255, 0.45)`): primary button hover and focus only; the captured 12px glow at lower strength.

### Motion

Register: **arrival**, restricted to the hero and gallery reveals (user phrase: "push toward bolder type, imagery and motion"). Tokens are `--ease-out-cubic`, `--ease-out-quart`, `--ease-expo`, `--enter-duration` 700ms, `--enter-stagger` 90ms, `--parallax-translate` 35, `--parallax-fade` 0.55, `--parallax-progress` 0 to 1 (script-driven), plus `--crossfade-duration` 1400ms and `--slide-hold` 6000ms for the hero photograph sequence.
- Hero photograph sequence: the captured four-slide slideshow is kept; slides crossfade over 1400ms and hold 6000ms, with a slow push-in on the active slide. The scrim deepens as the page scrolls past the hero.
- Hero text enters on load with a 90ms stagger (eyebrow, headline, subcopy, action).
- Gallery and card entrances: fade and 40px rise on scroll, staggered across peers.
- Counters (the captured stat row) count up once on entry.
- Under `prefers-reduced-motion: reduce`: no crossfade or push-in (the first photograph is shown, nothing auto-advances), no parallax, no entrance transforms (content is visible immediately), counters show their final values.

## Shapes

Mostly square. Photographs and cards are 2px (`--radius`, the captured scroll-to-top radius), because the capture shows every photo tile, banner and callout square. Buttons and badges are 23px pills (the captured Chat with Us radius). Dots and avatars are 50%. The captured 19px countdown-tile radius is retired.

## Components

Abstract roles only; page deployments (which sections, literal labels, order) belong in each page's shape brief.

- **button-primary**: safelight fill, slate label, 23px pill, label type, 14px 28px padding; hover adds the pill glow and a fill shift, never a colour change to amber. **button-secondary**: slate-raised fill, white label. One primary action per view.
- **card**: slate-raised surface, 2px radius, 24px padding, proof-grey text; image-led cards put the photograph in a 16:9 frame above the text.
- **badge**: safelight pill with slate text for states such as a past workshop; never decorative.
- **link**: white with an orange underline on slate; **link-paper**: cue blue underlined on paper surfaces.
- **header**: a leader-white band carrying the logo, a four-link nav and the Maine Media Workshops + College mark. It is at the top of every page, not sticky, and the logo only ever sits on this light band.
- **footer**: one footer for every page: slate-raised, copyright line left, social links right, links white with orange underline.
- **hero-sequence** (signature role): the first-viewport photograph sequence with scrim, one headline, one subcopy line and one primary action placed under the text; static first-photograph fallback.
- **cta-band**: a full-width band with a display or H2 line and one primary action, used for an enrolment-style prompt only where a real route exists.
- **workshop-card**: image-led card (16:9) with the workshop name in H3 and a facts line limited to captured values; an explicit placeholder state for missing dates or prices; a past-workshop state that drops price and "spots left" copy.
- **facts-strip**: four labelled cells directly under a detail page's title (for example dates, group size, format, length), filled only from captured values.
- **lower-third**: the attribution device for quotes and video: name in H4 or H5, role and cohort beneath, set at the lower left of the image or quote, as the captured video tiles already do.
- **stat-row**: three or four numerals with mixed-case labels, count-up on entry; only the captured figures.
- **persistent-help**: the "Chat with Us" route, reachable from the header and the hero; a text-message link, not a widget.
- **contents-rail**: a sticky in-page list of section headings for pages longer than about four screens.
- **empty-state panel**: a labelled panel for pages or sections whose content does not exist yet, instead of raw template text.

## Do's and Don'ts

### Do
- Do keep the logo on leader white and keep the Maine Media mark beside it.
- Do pair every orange fill with a slate label; test every text and background pair for AA.
- Do show a real photograph at full width wherever a workshop is promised; use the captured URLs at the same semantic position.
- Do write in the captured first-person voice: "Join me in Maine for CIFF." "Make the film only you can make." "Become a Cinewright!"
- Do state facts where they exist (group size, format, dates) and mark the gap where they do not (`data-placeholder`).
- Do give every motion a static equivalent under `prefers-reduced-motion`.

### Don't
- Don't use film-cliché decoration: grain overlays, clapperboard or film-strip icons, lens flares, black letterbox bars as ornament.
- Don't set text over a photograph without the scrim, and don't rely on text-shadow.
- Don't centre paragraphs, set text below 16px, or use more than one H1.
- Don't add a font or colour outside this file: no Raleway, Roboto, Josefin Sans or amber hover; no second orange.
- Don't invent prices, dates, spot counts, testimonials or statistics; the 2018 "last minute promotional price" and "four spots left" lines are past-dated and must not be shown as live.
- Don't build a sticky top nav, a solid-plus-outlined button pair under an oversized hero, or a streaming-style poster wall.
- Don't flatten the hero slideshow to a single still, and don't let motion delay the text.
