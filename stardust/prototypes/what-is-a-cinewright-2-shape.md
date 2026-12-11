<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape
  writtenAt:        2026-12-10T18:00:00Z
  page:             what-is-a-cinewright-2
  pageUrl:          https://cinewright.com/what-is-a-cinewright-2/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  consumedBy:       impeccable:craft
  readArtifacts:
    - stardust/current/pages/what-is-a-cinewright-2.json
    - stardust/current/pages/who-we-are-4.json
    - stardust/current/pages/why-a-workshop.json
    - stardust/current/pages/productions.json
    - stardust/prototypes/index-cinematic.html
    - design/
  stardustVersion:  0.55.0
-->
---
slug: what-is-a-cinewright-2
url: https://cinewright.com/what-is-a-cinewright-2/
archetype: content
register: brand
surprise: low
---

# Page shape: what-is-a-cinewright-2 (archetype `content`, the generic page template)

The template serves what-is-a-cinewright-2, who-we-are-4 and why-a-workshop directly, and any plain page (title, optional lead image, body). Same shell as the home prototype (tokens, header, buttons, footer copied verbatim).

## Sections (render order)

1. **header** (`header`): shell header, unchanged.
2. **page-header** (`page-header`): `h1` (page title), then the summary lead `p.page-lead` directly after it. Here the lead is the captured "Wright [noun] ... Cinewright [noun] ..." definition. An orange 64px rule sits above the h1. Arrival motion only (CSS enterUp).
3. **section-nav** (`section-nav`, optional): captured sub-menu What is a Cinewright / Who We Are / Why a Workshop?, hrefs as captured, current page marked `aria-current="page"`. Shared by the three About pages; absent on pages outside that group.
4. **lead-image** (`lead-image`, optional, not used here): `<figure class="page-lead-image"><img ... width height alt></figure>` placed after section-nav, before `.entry-content`, 16:9 cover. Maps to the WordPress featured image.
5. **body** (`.entry-content`, 720px measure): everything the owner edits as core blocks.
   - Video embed as a poster link (`figure.wp-block-embed.alignwide > a.vimeo-facade[data-vimeo]`), captured Vimeo 699840798, thumbnail `death-in-living-color-thumbnail-1024x576.jpg`.
   - `h2` Death in Living Color, two captured paragraphs verbatim (including the captured typo "our the children"), byline paragraph (Tom, Cinewright Workshops).
   - **film-request** (`film-request`, optional): the email-only form ("Link pelicula Julian"), label is the captured placeholder text, Send button. `action="#"` because the Elementor endpoint is not part of the design; the WordPress build must wire a real form handler.
   - Supported blocks styled for other pages: h2 to h4, lists, quote and pullquote, images with captions, table (scrolls at narrow widths), details/summary, buttons (`.wp-block-buttons > .wp-block-button > a.wp-block-button__link`, `.is-style-outline`), `.alignwide`.
6. **more-workshops** (`more-workshops`, optional): the shared six-card workshop strip from the captured carousel (Mexico Introduction, Mexico Advanced Project, Launching Pad, Buenos Aires, Sea Kayaking, 4 Week Doc School), all linking /calendar/. Heading kept as captured, "Up-Coming Workshops 2024/25", which is stale, so a visible **Past workshop** label sits above it. Strapline captured. Thumbnails are 400x210 originals (soft at 1440).
7. **closing-cta** (`closing-cta`): `h2` "Make the film only you can make." (captured on the home page), **Text Me** (`sms:++12022463321`) and **Contact** (/contact/).
8. **footer**: shell footer.

## Per-page variations (same template)

- who-we-are-4: h2 "Workshop's resulting film:" then h2 "Back Window" with a Vimeo/YouTube facade and two long paragraphs; strip heading "Up-Coming Workshops 2024/25".
- why-a-workshop: h2 "On Beyond Fences" with facade; strip heading "Up-Coming Workshops 2022" (stale, past label applies).
- productions (legacy home copy): testimonial widgets; use `.wp-block-quote` (styled) plus facade blocks; probably dropped.
- cinewright (splash, one self-hosted MP4, no text) and slide-anything-test (`migrate: false`) do not fit; see report.

## Layout strategy

Container 1200px; prose capped at 720px, left aligned on the container edge, `.alignwide` blocks span the container; one column at every width (phone first, `@media (width >= N)` only). Cards: 1 / 2 / 3 columns at 0 / 640 / 1024. Tap targets 44px or more.

## Key states

- Missing lead image, section-nav, form, strip: simply omitted.
- Past dates: visible "Past workshop" label next to the dated heading.
- Reduced motion and no JavaScript: all content visible, no animation (page uses no JavaScript).
- Missing facts: none needed on this page; no placeholders.
