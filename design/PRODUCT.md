<!-- stardust:provenance
  writtenBy:        stardust:direct
  writtenAt:        2026-12-04T14:42:30Z
  readArtifacts:
    - stardust/state.json
    - stardust/current/_brand-extraction.json
    - stardust/current/design/PRODUCT.md
    - stardust/current/pages/index.json
    - stardust/current/pages/documentary-launching-pad.json
    - stardust/current/pages/india-up-close.json
    - stardust/current/pages/dancing-in-the-streets.json
    - stardust/current/pages/newsletter.json
    - stardust/prototypes/index-improvements.md
  synthesizedInputs: []
  stardustVersion:  0.55.0
-->

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: new visitors deciding whether to sign up for a documentary travel workshop (stated by the user). They are weighing a trip abroad or an on-line course, comparing what they would make, with whom and for how long, and wondering whether a first-timer belongs. Captured copy answers that worry directly: "no previous technical expertise is required" (launching-pad) and "You will be part of an exclusive and supportive group of 10-14 'CineWrights in Training'" (india-up-close).

Secondary: returning students and Maine Media Workshops + College alumni who come back for dates and the next workshop, and press or partners checking credentials.

_provenance: inferred. Basis: the user's phrase names the primary audience; secondary audiences from the home page's co-brand mark and student testimonials._

## Product Purpose

Make a first-time visitor believe, within one scroll, that they could make a film with Tom Donohue, then get them to ask about an upcoming workshop. Scope: the home page, workshop detail pages, the calendar entry points and the chat and inquiry routes of https://cinewright.com/. Success measures were not stated or captured.

## Positioning

A small group, one named teacher, a real place as the classroom: "Tom Donohue, EMMY-nominated National Geographic filmmaker and Maine Media Workshops faculty member leads small group expeditions to explore and document life in culturally rich settings." Taught with a personal camera, co-branded with Maine Media Workshops + College, running "since 2002".

_provenance: inferred from the captured hero and "What is a Cinewright?" copy; the site does not state a positioning claim in those words._

## Capabilities and Constraints

- Brand-faithful redesign (Mode A): the logo, the navy and orange, and the captured type families stay; boldness comes from scale, weight, contrast, imagery and motion, not from new fonts or colours.
- Navigation as captured: Home, Calendar, Inquiries, Productions. Conversion routes as captured: "Chat with Us" (an `sms:` link), Inquiries (`/contact/`), Calendar (`/calendar/`). No enrolment or registration flow was captured, so no "Enrol" or "Register" control may be invented.
- The only logo captured is a single raster (orange "CINE", black "WRIGHT" and rules, on transparent). It needs a light ground; a monochrome or inverted variant does not exist and must come from the owner.
- The hero is a four-photograph background slideshow and stays a photograph sequence.
- Every moving element needs a `prefers-reduced-motion` fallback that shows the same content statically.
- Source defects to fix, not copy: the `/newsletter/` shortcode page, navigation text as the home meta description, offers still shown for 2018 and 2021 dates.

## Brand Commitments

- Register: brand.
- Name: Cinewright ("Cinewright Productions & Workshops" in the logo lockup); the visitor is invited to "Become a Cinewright!". Co-brand: Maine Media Workshops + College, kept beside the logo.
- Personality (observed): aspirational, first-person, plain about credentials, proof carried by student quotes and video. Personality (resolved by the direction): more cinematic and adventurous, still credible. Trait tags for motion selection: `place-led`, `first-person`, `aspirational`.
- Voice rules: first-person invitations stay ("Join me in Maine for CIFF.", "Make the film only you can make."); mixed-case headings; no exclamation points beyond the captured "Become a Cinewright!"; no copy is invented.
- Anti-references:
  - The Generic-2026-SaaS silhouette: oversized sans hero, solid-plus-outlined button pair, sticky top nav (guardrailed because "bolder" is its most common trigger).
  - Film-cliché decoration: grain overlays, clapperboard and film-strip icons, lens flares, letterboxed black bars used as ornament.
  - The streaming-service poster wall, and luxury-travel brochure stock photography.
  - Dark mode as a reflex: the slate ground is the brand's own captured home field, not a style choice.

## Evidence on Hand

- Pages and sidecars: `stardust/current/pages/{index,documentary-launching-pad,india-up-close,dancing-in-the-streets,newsletter}.json` and `.html`.
- Screenshots: `stardust/current/assets/screenshots/`. Logo and favicon: `stardust/current/assets/logo.png` (1024x515), `favicon.jpg`.
- Hero photographs (public URLs only, never downloaded): `slider01-1-1.jpg`, `slider0202.jpg`, `kevin-beck-QcymFCzRYLI-unsplash-scaled.jpg`, `Taxi-wobilisque-scaled.jpg` under `https://cinewright.com/wp-content/uploads/`. Home tile photographs (1000px sources: `supportive-caring-1024x1024-1.jpg`, `3.jpg`, `seakayak-regular.jpg`), five workshop carousel thumbnails at 400x210, and the Maine Media co-brand mark `Maine-Media-2022.jpg`.
- Real proof on home: three written student testimonials (David Jester, Gaetan Pelletier, Sharon Hughes), three Vimeo testimonial videos (two carry the on-screen names Seth Young and Gabriella Loubriel), stats "+30 Workshop", "+200 Students", "+6 Countries" under "Tom's workshops since 2002". Real facts on detail pages: Launching Pad "Max: 8 students", "One Hour Zoom Class per week", "One Hour Individual tutorial per week"; India Up Close "17 days and 14 nights", "Limit: 12 participants", and an itinerary through Rajasthan.
- Absent from the capture (do not fabricate): dates or prices for any 2026 workshop, an enrolment flow or contact form, the Calendar, Inquiries, About and Productions pages, per-workshop pages for 4 Week Doc School, Mexico and Buenos Aires, the countdown's target event, a monochrome logo, captions or transcripts for the Vimeo videos.

## Product Principles

1. Lead with the photograph. Every promise sits next to a real image from a real workshop. (Moves the expressive axis from restrained to committed; the captured photography is the strongest asset on the site.)
2. Answer the first-timer before selling. Say what a newcomer will make, with whom and where, before any call to action. (Audience: new visitors deciding.)
3. Facts before adjectives. Dates, group size and format come from the page that owns them; where a fact was not captured the design shows an honest gap. (Tone: credible even when warmer.)
4. One shell, one voice. A visitor should never feel they changed sites between the home page and a workshop page. (Distinctiveness: familiar to distinctive; fixes the two-template split.)
5. Move only to reveal. Motion shows the next photograph or the next fact; it never decorates or delays the text. (Motion: arrival register, restrained to hero and gallery reveals.)

## Accessibility & Inclusion

- WCAG AA contrast on every text and background pair; text over photography only over a scrim.
- All motion has a static equivalent under `prefers-reduced-motion`; the slideshow shows its first photograph and nothing auto-advances.
- Informative images carry meaningful alt text (13 of 44 recorded images were empty in the capture).
- Meaning is never carried by colour alone; the orange is not the only cue for links or states.
