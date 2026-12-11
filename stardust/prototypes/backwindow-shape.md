<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape
  writtenAt:        2026-12-10T18:00:00Z
  page:             backwindow
  pageUrl:          https://cinewright.com/backwindow/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  consumedBy:       impeccable:craft
  readArtifacts:
    - stardust/current/pages/backwindow.json
    - stardust/current/pages/rearwindowseries.json
    - stardust/current/pages/embrace.json
    - stardust/current/pages/production-splash-page.json
    - stardust/prototypes/what-is-a-cinewright-2-proposed.html
    - design/
  stardustVersion: 0.55.0
-->
---
slug: backwindow
url: https://cinewright.com/backwindow/
archetype: production
register: brand
surprise: low
---

# Page shape: backwindow (archetype `production`)

Reuses the content page frame (shell, `.entry-content` 720px measure with `.alignwide` breakouts, closing CTA, block styles). Adds a film hero. Serves backwindow and rearwindowseries (near duplicate: same sections, different copy and no festival news), embrace and production-splash-page with the variations below.

## Sections (render order)

1. **header**: shell header.
2. **film-hero** (`film-hero`): tagline "Thirty Kids, Thirty Cameras, an inside view on an infamous neighborhood:" (captured h3/h2 lines), `h1` Back Window, captured first paragraph as the summary lead, then **film-facts** `dl.facts` (Director: Tom Donohue; Festival: official selection at BaFiCi out of 4,000 submissions; Release and runtime: placeholder). A quiet "Watch the video" link. Poster (captured `Poster-Back-Window-logo-BaFiCi-2023-Custom-1.jpg`, 2:3) on the right from 1024px, below the text on phones.
3. **body** (`.entry-content`):
   - **video** (`video`): YouTube facade `a.video-facade[data-youtube]` (captured embed 15D1zF7cRBs, poster from ytimg, 480x360 cropped to 16:9). The captured Watch Trailer, Watch Faculty Talk and Watch Excerpt buttons have no href, so one placeholder slot stands in for them.
   - **film-story** (`film-story`): the remaining captured paragraphs.
   - **festival-news** (`festival-news`, optional): callout with the captured modal copy.
   - **faculty-talk** (`faculty-talk`, optional): core media-text block, image left, h2 "Faculty presentation Maine Media Workshops + College" and its sentence.
   - **director-note** (`director-note`, optional): pullquote "Reza: Shooting Back", two captured paragraphs verbatim, attribution.
   - **credential** (`credential`, optional): h2 "Emmy Nominated for "Outstanding Artistic & Cultural Achievement"".
4. **closing-cta**: "Make the film only you can make." with Text Me and Contact. The captured WORKSHOPS button pointed at /whorkshops/ (a typo, probably a dead link), so the page links to /calendar/ through the shell nav instead.
5. **footer**: shell footer.

## Optional sections for the sibling pages (CSS exists, not rendered here)

- Student testimonials (embrace): `figure.wp-block-quote` blocks in `.entry-content`, same styling as the content page quote; attribution in `cite`.
- Second video (embrace: two Vimeo): another `figure.wp-block-embed` with `a.vimeo-facade`.
- Awards and laurels (embrace, production-splash-page): `figure.wp-block-image` row (laurel PNGs, 1024x680).
- Film list with years (production-splash-page): `h2` per film with a facade/thumbnail, paragraph, "See Clip" link; use repeated `.wp-block-media-text`.
- Countdown: dropped (all targets past, events not named).

## Layout strategy

Phone first. Hero: single column, 8/4 columns at 1024px. Facts: 1 / 2 / 3 columns at 0 / 640 / 1024 (hero uses 3 from 1024). Media-text: stacked, 5/7 at 1024px.

## Key states

- Missing facts render as `data-placeholder` slots (release year and runtime; trailer, faculty talk and excerpt links).
- Reduced motion / no JS: nothing animates, nothing hidden.
