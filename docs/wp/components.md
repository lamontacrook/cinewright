# Component naming standard (WordPress theme)

The nine Task 3 prototypes (`stardust/prototypes/{spain,what-is-a-cinewright-2,backwindow,category-buenos-aires,dancing-in-the-streets,calendar,contact,newsletter,registration-doc-school}-proposed.html`) were written in parallel by four agents and use different names for the same components. This file is authoritative for class names, markup structure and `data-section` values in the theme. Where a prototype differs, this file wins. Line ranges below are approximate starting points; all files are in `stardust/prototypes/` and abbreviated without `-proposed.html`.

## Rules

1. One `.page-head` with modifiers `--media` and `--type` and inner `.page-head__in`. `.workshop-head`, `.film-hero` text block and `__text` are retired (film hero stays as `.page-head--split`).
2. The summary is `p.summary`. Not `.page-lead`, `.page-head__lede`, `.hero__lede`.
3. Closing band: `section.closing[data-section="closing-cta"]` with `.closing__in`, an optional `p.closing__lede` (the `lede` argument of `cw_closing()`, omitted when empty) and `.closing__actions`. Not `.page-cta`, not `.actions`.
4. Past label: `p.label-past`, in the page head and on cards. Templates derive it from the dates; never hard-code it.
5. `.entry-content` base CSS from what-is, plus `min-width:0` (contact) and 44px link targets (dancing `padding-block:7px`).
6. Body wrapper: `section[data-section="body"] > .wrap > div.entry-content`.
7. `dl.facts > div > dt + dd`; compact variant `.facts--compact` (cards).
8. Video facade nesting from dancing; play icon `.video-facade__play`.
9. `.screen-reader-text` only; never `.sr-only`.
10. `data-placeholder-type` is one of `date | place | price | capacity | copy | other`.
11. Reduced motion: shell form (`animation-duration:0.01ms !important; animation-iteration-count:1 !important; transition-duration:0.01ms !important; scroll-behavior:auto !important`).
12. Internal links are root-relative (`/contact/`, `/calendar/`).
13. Placeholder eyebrow uses the body font stack. The shell's `ui-monospace` stack and its `#ff7142` hover colour are not ported (use `--color-safelight` or a token).
14. Nav current page: `.site-header nav a[aria-current="page"]` styled like hover (`calendar:129`).

## Components

| Component | `data-section` | Port CSS from | Merge / notes |
|---|---|---|---|
| Tokens, header, nav, footer, `.btn`, `.text-link`, `.wrap`, skip link | `header`, `footer` | any (identical); `calendar:111-130` | Add nav `aria-current` rule. Spain's `.btn{min-height:44px}` is needed. |
| Page head | `page-head` | `calendar:133-150` (media), `contact:200-208` (type) | Photo variant: `--media` + `__media`, `__scrim`. Type variant: `--type`. Keep the h1 `::before` rule from contact. |
| Workshop head | `page-head` | `spain:187-202` | Rebuild as `--media`; keep `p.label-past`, `p.summary`, `dl.facts`. |
| Film hero | `film-hero` | `backwindow:327-333` | `.page-head--split` with `figure.page-head__poster`. |
| Body | `body` | `what-is:196-250` | See rule 5, 6. |
| Facts | `facts` | `spain:195-202` | Compact: `calendar:195` as `.facts--compact`. |
| Past label | `past-label` | `calendar:141` (`.label`) | Rename to `.label-past`. |
| Placeholder | n/a | `calendar:146-149` | Rule 13. |
| Video facade | `video` | `backwindow:252-256`, `dancing:201-205` | Rename `.video__play` to `.video-facade__play`. |
| Workshop card | `workshop-card` | `calendar:190-200` | `li` in `ul.workshop-list`. |
| Link card grid | `more-workshops` | `what-is:259-280` | `.cards > .card`. |
| Post card | `post-list` | `category-buenos-aires:189-209` | `--no-thumb` modifier. |
| Pagination | `pagination` | `category-buenos-aires` (`.pagination`) | `nav`. |
| Section nav | `section-nav` | `what-is:175-181` | See optional regions. |
| Closing band | `closing-cta` | `contact:188-194` | Past offers: "See the calendar" + "Contact" (`spain:384-394`); live: "Text Me" + "Contact". Contact link is `a.text-link` (spain's `btn--secondary` is retired). |
| Form | `inquiry-form` etc. | `contact:225-297` | `.form-card` native, `.plugin-form` for plugin markup. |
| Quote | n/a | D `.entry-content .wp-block-quote` (`contact:258-278`) | Merge with what-is blockquote. |
| Empty state | `empty-state` | `category-buenos-aires` (`.empty`) | `data-optional`. |

### Markup skeletons

```html
<section data-section="page-head" class="page-head page-head--media" aria-labelledby="t">
  <div class="page-head__media" aria-hidden="true"><img src="" alt="" width="" height=""></div>
  <div class="page-head__scrim" aria-hidden="true"></div>
  <div class="wrap page-head__in">
    <h1 id="t"></h1>
    <p class="label-past" data-section="past-label" data-optional>Past workshop</p>
    <p class="summary"></p>
    <dl class="facts" data-section="facts"><div><dt>Dates</dt><dd></dd></div></dl>
  </div>
</section>
<section data-section="body" class="body"><div class="wrap"><div class="entry-content"></div></div></section>
<section data-section="closing-cta" class="closing" aria-labelledby="c">
  <div class="wrap closing__in"><h2 id="c"></h2><p class="closing__lede"></p><!-- optional -->
    <div class="closing__actions"><a class="btn btn--lg" href="sms:++12022463321">Text Me</a><a class="text-link" href="/contact/">Contact</a></div></div>
</section>
<figure class="wp-block-embed is-type-video"><div class="wp-block-embed__wrapper">
  <a class="video-facade" href="https://www.youtube.com/watch?v=ID" data-youtube="ID"><img src="" alt="" width="" height=""><span class="video-facade__play" aria-hidden="true"></span></a>
</div></figure>
<!-- Vimeo: a.vimeo-facade[data-vimeo] -->
<span class="ph" data-placeholder="true" data-placeholder-type="date" data-placeholder-source="..."><span class="ph__eyebrow">PLACEHOLDER</span></span>
```

## Optional regions specified only in shape files

For these the shape file is the source. Render them as ordinary block content inside `.entry-content` unless noted.

- Workshop (`spain-shape.md`): `instructor` (line 31, `section.region-card` group), `itinerary` (32), `policies` (33, `details` blocks), `video` (34, facade), `testimonials` (35, `blockquote > p + cite`). Region-card CSS is in `spain:~230`.
- Production (`backwindow-shape.md`): testimonials (line 45), laurels (47), film list (48).
- Content (`what-is-a-cinewright-2-shape.md`): `section-nav` (line 33, outside `.entry-content`), `lead-image` (34, featured image in the page head), `film-request` (38, form block), `more-workshops` (40, outside `.entry-content`, uses `.cards`).

## Do not port

- Contact `form-states` section (`contact:428`, `data-prototype-only`).
- `action="#"` form placeholders (what-is film-request); wire a real handler.
- Hotlinked `https://cinewright.com/wp-content/...` image URLs; use media-library attachments.
- `i.ytimg.com` posters without a captured file (backwindow, dancing); use the facade with the attachment poster when available.
- Countdowns and counters on non-home pages.
- Static `Past workshop` text on cards and heads (derive from dates).
- Registration "style sample" controls.

## Wording flags for the owner

- backwindow festival fact is a recomposition of the captured sentence about the 4,000 submissions.
- backwindow "~ Tom Donohue, Producer, ..." joins captured lines with commas.
- calendar: "May 19th - June 3, 2023" (capture: "June 3rd"); "Sea Kayaking, The Maine Island Trail" (capture has no comma).
- calendar cards with no captured year are labelled past by inference (Nov 7 - Dec 9; Nov 7 - Sep 9; September 14th - 21st).
- contact: Workshop select and its five options, honeypot instead of reCAPTCHA, and heading "Testimonials from our students" are not captured.
- Template wording: "Text me with a question about the workshops.", "Back to Buenos Aires Archives", "See the calendar", "Watch the video", "Nothing posted here yet.", "No workshops are listed yet.", form error and "Message sent." copy.
- Captured typos kept verbatim: "Beginer", "curriculmn", "costal", "our the children".
- spain hero image dimensions (1920x1080) are assumed.

## Wording flags added with the shared components (Task 6b)

Template wording not in the capture. "In a prototype" means the string appears in `stardust/prototypes/`.

| Wording | Where | In a prototype |
|---|---|---|
| "Continue reading" (post card link) | `template-parts/post-card.php` | yes (`category-buenos-aires`) |
| "Previous", "Next" (pagination) | `template-parts/pagination.php` | yes (`category-buenos-aires`) |
| "Pagination" (nav label) | `template-parts/pagination.php` | no (the prototype says "Posts pages") |
| "Page " (screen-reader prefix on page numbers) | `template-parts/pagination.php` | yes (`category-buenos-aires`) |
| "Search" (search page heading; the query is the summary) | `cw_current_title()` | no |
| "Posts" (aria-label of the post list) | `index.php` | yes (`category-buenos-aires`) |
| "Watch the video" (video link without a title) | `cw_video_facade()` | yes (`backwindow`) |
| "Watch the video" (generated alt text of a linked video image that had none, in saved page content) | `tools/build-content.mjs` `imageBlock()` | no, generated, not captured; owner to review (`backwindow`, `buenos-aires`, `rearwindowseries`) |
| "Past workshop" (head and card label) | `cw_page_head()`, workshop card | yes (all) |
| "Nothing posted here yet." (empty state default) | `template-parts/empty-state.php` | yes (`category-buenos-aires`) |
| "Page not found", "That page does not exist or has moved.", "Go to the home page" | `404.php` | no |

## Wording flags added with the remaining templates (Task 9)

| Wording | Where | In a prototype |
|---|---|---|
| "Upcoming", "Past" (calendar block headings) | `templates/calendar.php` | yes (`calendar`) |
| "No workshops are listed yet." (empty Upcoming block) | `templates/calendar.php` | yes (`calendar`) |
| "Previous", "Next" (links to neighbouring posts) | `single.php` | yes (`category-buenos-aires`) |
| "Post navigation" (nav label) | `single.php` | no |
| "Search" (label of the search field and its button) | `searchform.php` | no |
| "Nothing matched your search.", "Try a different word." (search with no results; replaces the "Nothing posted here yet." default there) | `template-parts/post-list.php` | no |
| "Send me an inquiry" form error notice for a client over the failure limit: the generic "Your message was not sent." family (`invalid`, `expired`, `rate`, `mail` messages) | `inc/contact.php` | no |
| "Page not found", "That page does not exist or has moved.", "Go to the home page", "See the calendar" (the 404 links home and to the calendar) | `404.php` | no |
| "Newsletter sign-up is not set up yet. Choose a provider, then replace this shortcode." (shown only to people who can edit pages) | `inc/content.php` | no (the shape file leaves the sign-up unsourced) |
| "Protected: " (title prefix of a locked page) | WordPress core, via `the_title` | no |

## Wording flags added with the contact form (Task 10)

Field labels "Name", "Email", "Message" and the button "Send" are captured (`stardust/current/pages/contact.json`). The intro sentence is captured and lives in the page content. Everything below is template wording, none of it captured.

| Wording | Where | In a prototype |
|---|---|---|
| "Send me an inquiry" (form heading) | `templates/contact.php` | yes (`contact`) |
| "(required)", "(optional)", "Workshop", "Not sure yet", "Leave this field empty" (honeypot label) | `templates/contact.php` | yes (`contact`) |
| "Message sent.", "Thank you for your interest." | `templates/contact.php` | no (the prototype's sent state has its own copy) |
| "Your message was not sent.", "Your message could not be sent." | `inc/contact.php` | no |
| "This form has expired. Send your message again." (cached page, stale nonce) | `inc/contact.php` | no |
| "Too many messages were sent from this connection. Try again later." (5 per hour) | `inc/contact.php` | no |
| "Enter your name.", "Use 100 characters or fewer for your name.", "Enter a valid email address.", "Enter a message.", "Use 5,000 characters or fewer for your message.", "Choose a workshop from the list, or leave it blank." | `inc/contact.php` | no |
| "Website inquiry from %s" (mail subject) | `inc/contact.php` | no |
| "Contact form recipient" and its help text (Customizer, admin only) | `inc/contact.php` | no |
| The workshop options are the upcoming workshop titles from `cw_get_workshops()`, not the five names in the prototype | `inc/contact.php` | no |
