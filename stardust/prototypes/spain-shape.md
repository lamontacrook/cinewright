# Shape brief: workshop template (prototype page: /spain/)

Template for all 13 workshop pages. Prototype file: `spain-proposed.html`. Spain was chosen as the base; the template was checked against `artist-way` (facts, testimonials), `4-week-film-school-on-line` (fullest: facts, instructor, equipment, register link) and `documentary-launching-pad` (thinnest: dates, group size, numbered steps, gallery).

## Order of regions

| # | `data-section` | Required | Markup |
|---|---|---|---|
| 1 | `title` | yes | `section.workshop-head`: photo band (`img.workshop-head__media` + scrim), then in `.workshop-head__in` the items below |
| 1a | (h1) | yes | one `<h1>`, the page title |
| 1b | `past-label` | optional | `p.badge` "Past workshop"; shown when the captured dates are past |
| 1c | (summary) | yes | `p.summary`, one sentence (Spain: the captured h2 tagline, demoted to a paragraph) |
| 1d | `facts` | yes | `dl.facts` of `div > dt + dd`: Dates, Place, Price, Group size (required, placeholder if not captured); Level, Schedule, Format (`div[data-optional]`) |
| 1e | `cta` | live offers only | `div.actions`: `a.btn.btn--lg` "Text Me" (`sms:++12022463321`) and `a.text-link` "Contact" (`/contact/`). Omitted on past workshops (kept as an HTML comment in the prototype) |
| 2 | `body` | yes | `section.page-body > .wrap > div.entry-content`; everything inside is owner-editable block content |
| 3 | `closing` | yes | `section.closing`: h2 and actions. Past: "See the calendar" + "Contact". Live: "Text Me" + "Contact" |

## Inside `.entry-content` (core-block mapping)

Plain paragraphs, `h2`/`h3`, lists, quotes, details, images. Prototype uses:

- `div.wp-block-media-text` (Media & Text block; `.has-media-on-the-right` flips it): image + paragraphs.
- `ol.wp-block-list` `data-section="inclusions"` (Spain: housing, meals, credits, Catalan, English, short film). Same shape serves the Launching Pad six steps.
- `figure.wp-block-gallery` `data-section="gallery"` `data-optional`: figures with images (replaces the Elementor carousel; static grid, no JS).
- `h2 > a` for a linked sub-heading (Spain: Universitat Rovira I Virgili).

Optional regions, absent when a page lacks them. CSS for each is in the prototype and was checked at 360 and 1440 in a throwaway copy with sample content (copy deleted):

| `data-section` (all `data-optional`) | Pages | Markup |
|---|---|---|
| `instructor` | 4-week, argentina, buenos-aires, ciff, crafting, launching-pad, kayaking, sea-kayaking | `section.region-card` with `h2` and paragraphs (Group block) |
| `itinerary` | ciff, india-up-close, kayaking, mexico | `section` with `h2`, `ul`/`ol`, paragraphs (equipment, lodging, logistics use the same shape) |
| `policies` | india-up-close, mexico | `section` of `details > summary + p` (Details blocks) |
| `video` | argentina, buenos-aires, mexico, dancing-in-the-streets | `a.vimeo-facade[data-vimeo]` or `a.video-facade` (YouTube), poster `img` + `span.video__play`; never an iframe |
| `testimonials` | artist-way | `section` with `h2` and `blockquote > p + cite` per quote |
| `gallery` | argentina, buenos-aires, launching-pad, kayaking, spain | as above |
| `past-label` | 10 of 13 pages carry past dates | `p.badge` |

Not templated: the shared header carousel (the title band image replaces it), the "REGISTER" link on the 4-week page (an off-site Maine Media link; keep as a plain link or `.btn` inside the body).

## Facts and placeholders

Spain captured: dates "July 4th – July 29th, 2023", place Tarragona, Spain (from the body text), price "Tuition: $3,920*" with its footnote, level "Beginer to intermediate" (captured spelling). Group size is not captured: dashed `data-placeholder` slot. Pages with no dates, place or price get a placeholder in that `dd` (never an empty `dd`).

## Motion

CSS only. Title band children rise in (`enterUp`, 700ms, staggered); gallery reveals with `animation-timeline: view()` where supported. Everything is visible without JavaScript and under `prefers-reduced-motion`. No script on the page.

## Deviations from the shell

Added `.badge`, `.btn--secondary`, `dl.facts` (the homepage `.facts` list is not reused), `.workshop-head`, `.entry-content` rules, optional-region styles. Removed Lenis, Google Fonts and all script. Montserrat is declared with `sans-serif` fallback only.
