<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape (delegated task 3, group C)
  page:             category-buenos-aires
  pageUrl:          https://cinewright.com/category/buenos-aires/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  readArtifacts:    stardust/current/pages/category-buenos-aires.json, stardust/current/pages/category-buenos-aires.html, stardust/prototypes/index-cinematic.html, design/
  stardustVersion:  0.55.0
-->
---
slug: category-buenos-aires
archetype: archive (blog index, category and tag archives share one template)
register: brand
surprise: low
---

# Page shape: archive

Static, CSS-only motion (`data-reveal`). Shell (header, tokens, footer) copied from `index-cinematic.html`; no Lenis, no JS.

## Sections (render order)

1. **header** (`header`): shared white band, nav with Calendar not current.
2. **archive-header**: one `h1` "Buenos Aires Archives" (captured title). WordPress: `the_archive_title()`; blog index uses the page title. `archive-description` (optional): term description, absent when empty.
3. **post-list**: one `article.post-card` per post: `post-thumbnail` (optional, captured 1024x576 Taxi-wobilisque), `h2` title link (stretched link), date, excerpt (captured, verbatim including the bare YouTube URL), "Continue reading" link. Date is a `data-placeholder` slot: the capture holds none (WordPress supplies it).
4. **pagination** (optional): Previous, current page, Next; the only post means a single page. Shown only when more than one page.
5. **empty-state** (optional, `hidden` in this file): "Nothing posted here yet." with Text Me (`sms:++12022463321`) and Contact (`/contact/`). Rendered instead of the post list when the loop is empty.
6. **footer**: shared.

Owner-editable text sits in no `entry-content` here: archives have no block-editor body.
