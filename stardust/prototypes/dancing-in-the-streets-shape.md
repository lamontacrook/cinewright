<!-- stardust:provenance
  writtenBy:        stardust:prototype/shape (delegated task 3, group C)
  page:             dancing-in-the-streets
  pageUrl:          https://cinewright.com/dancing-in-the-streets/
  againstDirection: stardust/direction.md (Active 2026-12-04T14:45:00Z)
  readArtifacts:    stardust/current/pages/dancing-in-the-streets.json, stardust/current/pages/dancing-in-the-streets.html, stardust/prototypes/index-cinematic.html, design/
  stardustVersion:  0.55.0
-->
---
slug: dancing-in-the-streets
archetype: single blog post (WordPress post, not a page)
register: brand
surprise: low
---

# Page shape: single post

1. **header** shared.
2. **post-header**: `h1` "Dancing in the Streets", date (placeholder: not captured), `featured-image` (optional, captured Taxi-wobilisque-1536x864 under a slate scrim, decorative `alt=""`).
3. **post-content**: one `div.entry-content` holding captured paragraph (with captured link "Buenos Aires" to /argentina/) and a `figure.wp-block-embed.is-provider-youtube` whose only child is `a.video-facade` (`data-youtube="7g18rsXKto4"`, aria-label "Play video: Je Suis Lacan", captured iframe title). No iframe. The poster is YouTube's derived `hqdefault.jpg` thumbnail (not in the capture).
4. **post-navigation**: "Back to Buenos Aires Archives" (/category/buenos-aires/) and "See the calendar".
5. **footer** shared.

All regions of the body map to core blocks (paragraph, embed). Categories and tags are not shown in the capture and are omitted.
