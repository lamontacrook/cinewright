---
name: "Cinewright"
colors:
  background: "#ffffff"
  text-primary: "#4a4a4a"
  heading: "#333333"
  ink: "#000000"
  primary: "#f25a28"
  surface-dark: "#101830"
  surface-dark-2: "#1f1d3a"
  link: "#1e73be"
typography:
  h1:
    fontFamily: "Montserrat"
    fontSize: "23px"
    fontWeight: 600
    lineHeight: "32.2px"
    letterSpacing: "0.2px"
  h2:
    fontFamily: "Montserrat"
    fontSize: "70px"
    fontWeight: 600
    lineHeight: "98px"
    letterSpacing: "0.6px"
  h3:
    fontFamily: "Montserrat"
    fontSize: "49px"
    fontWeight: 600
    lineHeight: "58.8px"
    letterSpacing: "0.2px"
  body:
    fontFamily: "\"Lucida Sans Unicode\", \"Lucida Grande\", sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "27px"
    letterSpacing: "0.2px"
rounded:
  primary: "19px"
  secondary: "2px"
components:
  button-primary:
    backgroundColor: "#e15e2f"
    textColor: "{colors.background}"
    rounded: "23px"
  button-secondary:
    backgroundColor: "{colors.surface-dark-2}"
    textColor: "{colors.background}"
    rounded: "23px"
---

# Cinewright

<!-- stardust:provenance
  writtenBy:        stardust:extract
  writtenAt:        2026-12-04T14:35:00Z
  readArtifacts:
    - stardust/current/_brand-extraction.json
    - stardust/current/_computed-styles.json
    - stardust/current/pages/*.json
    - stardust/current/pages/*.html
  synthesizedInputs: []
  stardustVersion:  0.55.0
-->

# Design System: Cinewright (current site)

A description of https://cinewright.com/ as captured on 2026-12-04 from five pages. It records what the site is, not what it should become. Front-matter tokens come from the census; where a value rests on one page or a handful of elements, this prose says so.

## Overview

The site is a WordPress build on the OceanWP theme with Elementor, Elementor Pro and several add-on plugins. It carries a documentary travel-workshop business ("Tom's workshops since 2002"), co-branded with Maine Media Workshops + College. The two page templates look like two different sites.

The home page is a full-width Elementor landing page: a white header band, a full-bleed hero (background slideshow of four photographs, white Raleway title with a text shadow), then a dark navy field (#101830) holding image tiles with a white glow, a workshop carousel, an orange italic call-to-action ("Join me in Maine for CIFF."), countdown and stat tiles in #1f1d3a, and a checkerboard of student quotes and Vimeo tiles. Interior pages use the OceanWP template: white background, a centred logo between a four-link nav and a swiper control, a framed banner or plain page title, body copy in grey on white, and a pale-grey footer bar with orange uppercase social links.

Voice is first-person and inviting ("Join me in Maine for CIFF.", "Make the film only you can make.", "Become a Cinewright!") with plain credentials. Section headings are title case, not uppercase (1 of 22 headings is all caps). The single repeated action is a "Chat with Us" pill that opens an SMS link.

Key characteristics:
- Orange (#f25a28) is the brand accent, carried by the logo's "CINE" and used almost only as text colour.
- Dark navy ground on home, white ground everywhere else.
- Five type families across five pages (Raleway, Roboto, Montserrat, Josefin Sans, Calibri, plus Lucida Sans Unicode and arial for body); no shared scale.
- Photography does most of the visual work; hero text sits over images with a shadow.
- No design-token layer: the CSS custom properties are WordPress and plugin defaults.

### Third-party embeds (opaque to extraction)

Three Vimeo players (home, testimonials grid) and one YouTube embed (dancing-in-the-streets, "Je Suis Lacan") appear as supporting content. No page is dominated by an embed, but their content and styling were not captured.

### Capture caveats

- /newsletter/ renders an unrendered "[newsletter]" shortcode and nothing else (a defect on the live site).
- india-up-close is a long policy and itinerary page (about 11,500px tall). Its nine policy headings drive the cross-page heading-family count.
- Counters and the countdown were captured at their initial values (+0, 00) because they animate on scroll.

## Colors

A white and navy field with one hot orange accent and a single link blue.

### Primary
- **Cinewright Orange** (#f25a28): the logo's "CINE", sub-heads on the launching-pad page, footer links on interior pages, the CIFF call-to-action headline on home (shown in #f56d01, a nearby orange). Aggregate usage is text only. Orange fills exist as separate values (#e15e2f on the orange Chat with Us pill, #f56d01 on small chips) and sit outside the eight-colour cap.

### Neutral
- **Page White** (#ffffff): body background on every page, header band, and text on dark sections.
- **Body Grey** (#4a4a4a): body paragraphs (61 text elements).
- **Heading Grey** (#333333): headings on interior pages and the home testimonials heading.
- **Ink** (#000000): nav links (600 weight) and text on the launching-pad and testimonial copy.
- **Footer Grey** (#f2f2f2, not in the front matter): interior #footer-bottom bar.

### Secondary
- **Deep Navy** (#101830): home page ground behind the tiles, carousel, CTA and testimonials (4.3M px of background area).
- **Night Violet** (#1f1d3a): countdown tiles, the navy Chat with Us pill, tile caption area.
- **Link Blue** (#1e73be): in-copy links; hovers to #dd9933 (amber). Nav links hover from black to #ff4900.

### Named Rules
**The Orange-As-Text Rule.** In the capture, #f25a28 never appears as a background; fills use the neighbouring #e15e2f and #f56d01.

## Typography

**Display Font:** Montserrat (cross-page mode; loaded from Google Fonts, display=swap). The home page headings are Raleway; the dancing-in-the-streets page title is Josefin Sans.
**Body Font:** Lucida Sans Unicode, Lucida Grande, sans-serif (OceanWP default). Home and launching-pad copy overrides it with Roboto, Raleway, Calibri or arial.

**Character:** Geometric sans headings with wide tracking on a humanist system-font body. The mix is by page, not by role, so the same level changes family from page to page.

### Hierarchy
- **H1** (600, 23px, 32.2px line): India Up Close title, the only h1 captured.
- **H2** (600, 70px, 98px line, 0.6px tracking): dancing-in-the-streets page title (Josefin Sans); home h2s are Raleway 49-50px at 600-800; policy h2s are Montserrat 20px at 600; launching-pad title is Roboto 41px.
- **H3** (600, 49px, 58.8px line): "Testimonials from our students" (home, Raleway).
- **Body** (400, 15px, 27px line, 0.2px tracking): interior paragraphs. Home subcopy runs 20px/36px in Raleway; launching-pad runs 16px/28.8px in Calibri.
- **Nav** (600, black): Home, Calendar, Inquiries, Productions.

Heading sizes seen: 70, 50, 49, 41, 25, 23, 20, 15px. The ratios between steps (1.40, 1.02, 1.20, 1.64, 1.09, 1.15, 1.33) are not modular. Level representatives are weakly supported: each rests on one to three elements.

## Layout

Home sections are full-bleed Elementor bands: the header band, a 900px hero, a navy field containing 3-up tiles, a 4-up carousel, a centred CTA, a 4-up countdown row, a 2-column testimonial checkerboard about 1140px wide, and a 3-up stat row. Interior pages use a centred content column (entry header 700px wide with 20px side padding) and, on some pages, a framed banner and 2-column text and image rows about 1130px wide. No spacing scale or container cap was measured; census landmarks report zero padding. The header is a three-part band: left nav, centred logo (259x130 at 1440), right co-brand or carousel control.

## Elevation & Depth

Depth is a white glow rather than a dark shadow, which only reads against the navy home field.

### Shadow Vocabulary
- **Tile glow** (`box-shadow: rgb(255, 255, 255) 0px 0px 10px 0px`): home image tiles.
- **Pill glow** (`box-shadow: rgb(255, 255, 255) 0px 2px 12px 0px`): Chat with Us pills.
- **Countdown lift** (`box-shadow: rgba(255, 255, 255, 0.5) 0px 4px 4px 0px`): countdown tiles.

Slides in the launching-pad and india-up-close carousels carry a `linear-gradient(to right, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0))` scrim. Interior pages have no shadows.

## Shapes

Mixed and sparse. Radii seen: 19px (home countdown tiles, 4), 23px (Chat with Us pills, 2), 2px (the scroll-to-top button, 3 pages), 50% (slider dots and small circles, 9). Everything else is square: photo tiles, banners, text callouts, the footer bar. The 50% radius is a pill/circle value and is left out of the front matter (Stitch accepts only px, rem or em).

## Components

### Buttons
- **Shape:** pill, 23px radius.
- **Primary:** orange (#e15e2f) fill, white label, white glow; label "Chat with Us" with a comment-dots icon, opens an SMS link.
- **Secondary:** Night Violet (#1f1d3a) fill with the same label and glow (home hero).
- **Hover:** text colour does not change. Body links shift blue to amber; nav links shift black to orange-red.
- An "Inquiries" button (class sh-button) appears on india-up-close; its computed style was not captured.

### Navigation
- Four plain links (Home, Calendar, Inquiries, Productions), stacked in a left column at 1440px, 600 weight, black. A hidden 30-link sitemap menu sits in the interior header.

### Cards / Containers
- No card surface was measured. Home image tiles are square photos with a white glow and a caption strip below; launching-pad uses peach (rgba 255,167,141,0.42) and pink (rgba 236,55,55,0.11) tinted blocks.

### Carousel
- Swiper image carousel on home (5 slides, 4 visible, captions below, chevrons, dots) and a prev/next + dots control in the interior header.

### Header and footer (system components)
- **Site header** (5 of 5 pages): centred logo, 4-link nav; home adds the Maine Media Workshops + College mark at the right.
- **Site footer** (5 of 5 pages): copyright line at left, Facebook and Instagram at right. Interior pages also show envelope, Facebook, Instagram and WhatsApp icon links above the bar.

### Icons
- Font icons from FontAwesome 5/6, eicons, simple-line-icons and Happy Icons; the captured glyphs are chevrons, align-justify, envelope, comment-dots, play, angle-up and the Facebook, Instagram and WhatsApp brands.

## Do's and Don'ts

Observations about the incumbent system, not instructions.

### Do:
- **Do** note that the accent orange is only ever text in the aggregate, with orange fills on separate values (#e15e2f, #f56d01).
- **Do** note that the home page and interior pages differ in ground colour (navy vs white), header construction and footer construction.
- **Do** note the white-glow shadow vocabulary, which exists only on the navy home field.

### Don't:
- **Don't** treat the five heading families as a deliberate pairing: they split by page template and plugin widget.
- **Don't** read the WordPress preset colours (#007cba, #0693e3, #7a00df and the rest) as brand colours; none is used on the pages captured.
- **Don't** take the 70px h2 as the site's display size; it is one page title (Josefin Sans) and the home h2s are 49-50px.
