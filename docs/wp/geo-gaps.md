# What the site cannot yet tell AI search, and what you can do about it

This list is for the site owner. It names every fact that a search result or an AI assistant (such as ChatGPT, Claude or Perplexity) would want to quote about Cinewright, and that the new theme cannot state because nobody has entered it yet. The theme never makes these facts up. Where a fact is missing, the page shows a dashed grey "placeholder" box that search engines are told to skip, and the structured data (the machine-readable summary in each page) leaves the fact out.

Nothing in this file has been filled in. Every value is yours to supply.

**Two modes for descriptions and titles.** With no SEO plugin active, the theme writes the search description, page title, canonical address and social tags, and the rows below that mention a search description (A7, B1, C4) apply. This is the mode every local check measured. With Yoast or another SEO plugin active, the theme stands those tags down: you write the descriptions and titles in the plugin, and those rows then point at the plugin's own boxes. The theme still prints the event and video structured data, `/llms.txt` and the crawler rules in both modes. Which mode the live site uses is your decision; the runbook suggests deactivating Yoast on staging for the first check.

How to read it. Each row is one gap: what is missing, why a search result or an AI assistant wants it, and where you enter it. The test `tests/wp/geo.spec.mjs` checks the pages against these gaps; when you fix one, the test tells you to remove the matching entry from its list of known gaps.

Contents:

1. Workshop facts (section A)
2. Whole-site facts (section B)
3. Problems in the page content (section C)
4. What the theme already says without any of this (section D)

## A. Workshop facts

All 12 workshop pages are currently marked **Past** and none has any fact entered. That means the calendar shows no upcoming workshop, and no page tells an AI assistant when or where a workshop runs or what it costs.

The 12 workshop pages: `4-week-film-school-on-line`, `argentina`, `artist-way`, `buenos-aires`, `ciff`, `crafting-documentary-story`, `documentary-launching-pad`, `india-up-close`, `kayaking`, `mexico-maine-media-1`, `sea-kayaking-mmw`, `spain`. For each one that you will run again, and for every new workshop, fill in the fields below.

Where to enter: in the WordPress admin go to **Pages**, open the workshop page and scroll to the **Workshop details** box (below the editor). The page template must be **Workshop** (the right-hand panel, under Template).

| # | What is missing | Why an AI assistant or search result wants it | Where to enter it |
|---|---|---|---|
| A1 | **Start date and end date** of each workshop. Empty on all 12 pages. | "When is the next workshop?" is the first question a new visitor asks. Dates also let Google show the workshop as an event. With no date the page cannot be called upcoming. | Workshop details box: **Start date**, **End date** |
| A2 | **Status upcoming or past.** All 12 are set to Past, so there is no upcoming workshop anywhere. | An assistant should not recommend a workshop that has already run. The theme moves a workshop to "Past workshops" by itself once its end date has passed. | Workshop details box: **Status** |
| A3 | **Place** (city, venue or "online") of each workshop. Empty on all 12. | "Where does it take place?" is the second question. It becomes the event location in the structured data. | Workshop details box: **Place** |
| A4 | **Postal address of the place.** The theme has no field for it. | Google only shows its event result when the location has a street address, so without one the workshop can be read by AI assistants but not shown as a Google event. | There is no field yet. Ask the developer to add one. |
| A5 | **Price and currency.** Empty on all 12. The currency is a list you choose from; it starts empty and the theme never picks one for you. | People compare cost before they sign up. A price also lets search show an offer, but only with a currency chosen: a price with no currency shows as entered and is left out of the structured data and `/llms.txt`. | Workshop details box: **Price (digits only)**, **Currency** (choose from the list) |
| A6 | **Group size** (maximum number of students). Empty on all 12. | Small groups are part of the pitch, and assistants answer "how many people?" from this. | Workshop details box: **Group size (maximum)** |
| A7 | **One-sentence summary** of each workshop. Empty on all 12. | It is the sentence an assistant quotes first. It also becomes the description inside the structured data and in `/llms.txt`. With no SEO plugin active it is also the search description. With Yoast or another SEO plugin active, the search description comes from the plugin, so write it in the plugin's own box as well. | Workshop details box: **Summary (one sentence)**. With an SEO plugin active, also the plugin's description box on the page. |
| A8 | **How to enrol.** There is no enrolment field per workshop. The page ends with the site-wide call to action (see B3), and the registration form on `registration-doc-school` needs the Forminator plugin, which the theme does not include. | A new visitor, and an assistant answering "how do I sign up?", needs one clear route. | Site-wide link: Appearance > Customize > Call to action. A per-workshop sign-up link goes in the page text. Registration form: install and set up Forminator, then see the runbook. |

Past facts already in the page text, for your information only. The captured text of some pages states old dates or numbers in a paragraph: `spain` (2023), `4-week-film-school-on-line` (2020, 2021), `argentina` and `buenos-aires` (2021), `kayaking` and `sea-kayaking-mmw` (2021), `mexico-maine-media-1` (2020, 2021), `india-up-close` (2018), `documentary-launching-pad` (2021, including "Max: 8 students" and a weekly Zoom class). These are your words from past offers. Nothing copied them into the fields above; enter a value only if it is still true. See C7.

## B. Facts about the whole site

| # | What is missing | Why an AI assistant or search result wants it | Where to enter it |
|---|---|---|---|
| B1 | **Tagline.** With no SEO plugin active, pages with no text of their own (`cinewright`, `newsletter`) use the tagline as their search description. WordPress's stock "Just another WordPress site" is ignored, so with no tagline those pages have no description. With Yoast or another SEO plugin active the tagline is not used that way: those pages need a description written in the plugin. | The description is the sentence shown under the page title in search results. | Settings > General > **Tagline**. With an SEO plugin active, the plugin's description box on each page. |
| B2 | **Where contact form messages go.** If you leave the field empty, messages go to the site's admin email address. | Visitors who ask a question through the form must reach a person you read. (No AI assistant reads this, but a form nobody receives loses the enquiry.) | Appearance > Customize > Call to action > **Contact form recipient** |
| B3 | **A call to action that works on a computer.** The first link is a text-message link (`sms:`), which does nothing on most desktop browsers. The second link (Contact) is the one computers show. Decide whether you want a booking or enrolment link here. | An assistant that sends a visitor to Cinewright wants one working next step. | Appearance > Customize > Call to action: **First label**, **First link**, **Second label**, **Second link** |
| B4 | **Postal address or the area you serve.** The theme has no field for either. | Organisations with an address or service area are easier for assistants to place ("workshops in Maine", "workshops in Buenos Aires"). The same address also feeds A4. | There is no field yet. Ask the developer to add one. |
| B5 | **Whether Tom Donohue founded Cinewright, and in what year.** Left off the structured data until you confirm. The home page says "Tom's workshops since 2002"; the theme does not treat that as the founding year without your word. | "Who runs Cinewright and since when?" is a basic trust question. A wrong founder or year spreads quickly through AI answers, so the theme states nothing until you do. | Appearance > Customize > Organisation: tick **This person founded the organisation**; fill **Founding year (leave empty if unknown)** |
| B6 | **A source for Tom Donohue's biography.** The only link is a faculty page on another site (mainemedia.edu). Cinewright's own pages carry no biography page. | Assistants quote a person's background from the page the site points to. | Appearance > Customize > Organisation > **Their page**. A biography page on this site would be a new page in Pages. |
| B7 | **Newsletter provider.** The `newsletter` page holds only the text `[newsletter]` and no plugin supplies it. The importer refuses a shortcode, so this page is hand work. | A page with no content cannot answer anything. A sign-up form needs a provider. | Choose a newsletter plugin that provides a form, then put its shortcode on the Newsletter page (Pages > Newsletter). |
| B8 | **The event the countdown counted down to.** Six pages had a countdown on the live site; it was dropped because its target date is past or unknown (`backwindow`, `calendar`, `embrace`, `production-splash-page`, `productions`, `rearwindowseries`). | A date with no event name is not a fact. If the countdown pointed at a festival or screening, that event is worth stating in words. | The theme has no countdown. Write the event and date into the page text if it is still current. |
| B9 | **Video upload dates** on the video testimonials. The theme prints video information for the home page only for a video that has a date, so no video is described until you enter one. It must be the real upload or recording date of that video. | A video result needs an upload date. | Testimonials > the testimonial > **Video date** box |

## C. Problems in the page content

These come from the words and images as captured from the live site. The theme does not change your words, so the check test lists each one as a known problem until you fix it.

| # | What is wrong | Why it matters | Where to fix it |
|---|---|---|---|
| C1 | **31 images have no alt text** on 16 pages (list below). | Assistants and screen readers describe an image from its alt text. An image with none is invisible to them. Decorative images (a line, a frame) should stay empty on purpose. | Pages > the page > click the image > **Alt text** |
| C2 | **Links worded "here" or "LEARN MORE":** `4-week-film-school-on-line` ("here", the scholarships link), `kayaking` ("LEARN MORE", Tom's faculty page), `calendar` (11 buttons worded "LEARN MORE", five to the Maine Media site and six to Cinewright pages). | A link's words tell an assistant what is at the other end. "Here" says nothing. | Pages > the page > click the link > edit the link text |
| C3 | **Alt text the theme generated, for you to check:** "Watch the video" on a linked image in `backwindow`, `buenos-aires` and `rearwindowseries` (each links to the same YouTube video). | The images had no alt text and no link wording, so the theme gave them this neutral wording rather than leave a link with no name. It is the theme's wording, not yours. | Pages > the page > click the image > **Alt text** |
| C4 | **Pages with no text of their own:** `cinewright` (a video only) and `newsletter` (only the shortcode). With no SEO plugin active they use the site tagline as their description; with Yoast or another SEO plugin active they have no description until you write one in the plugin. | Nothing on the page says what it is. | Pages > the page > **Excerpt** box (turn it on under Screen Options if you do not see it). With an SEO plugin active, the plugin's description box. |
| C5 | **Three video testimonials named only by a web address** (`https://vimeo.com/699437002`, `https://vimeo.com/699376626`, `https://vimeo.com/699378058`). They have no quote and no name. | The title is what an assistant reads as the video's name. | Testimonials > the testimonial > **Title** and **Attribution** |
| C6 | **No testimonial pairs a quote with a video** (three quotes have no video; three videos have no quote). | A named person saying something is the strongest proof an assistant can quote. | Testimonials > edit the entry: **Attribution** and **Vimeo video id** |
| C7 | **Past offers still present as if current:** `india-up-close` (2018) and `documentary-launching-pad` (2021). The 2021 page also says "Max: 8 students" and a weekly Zoom class. Other pages carry past dates too (see the note at the end of section A). | An assistant reading an old date or price with no word "past" may present it as today's offer. | Archive the page (Pages > the page > Status > Draft), or set **Status** to Past in Workshop details and add a note to the text. |
| C8 | **Pages that repeat each other:** `kayaking` and `sea-kayaking-mmw`; `argentina` and `buenos-aires` (the same text, so they share one search description); `backwindow` and `rearwindowseries`; `productions` repeats the old home page text. | Two addresses saying the same thing split the weight, and an assistant may quote the older one. | Choose one of each pair, move the other to Draft, and tell the developer to add a redirect if the old address is still shared. |
| C9 | **Three images are loaded from another website** (mainemedia.edu): one each on `4-week-film-school-on-line`, `kayaking` and `mexico-maine-media-1`. | If that site moves or removes them, they disappear from your pages. Visitors' browsers also contact a third party. | Upload the image to Media Library and replace it in the page. |
| C10 | **Links to addresses that do not exist:** `backwindow` links to `/whorkshops/`; `ciff` to `/who-we-are/`; `cinewright` to `/workshop/` (the old home page address); `india-up-close` to `/inquiries/`; `productions` to `/what-is-a-cinewright`, `/who-we-are/` and `/why-an-expedition/`. The pages that exist are `/who-we-are-4/` and `/what-is-a-cinewright-2/`. | A dead link sends a visitor, and any assistant following it, to an error page. | Pages > the page > click the link > choose an existing page |
| C11 | **No link points to a page that was not carried over.** The two password-protected pages (`videos-2`, `4-week-doc-school-private`) and the pages marked "skip" are linked from nowhere. | (Listed for completeness: the check looked for this and found none.) | Nothing to do. If you later link to them, they will not exist on the new site until you create them. |
| C12 | **49 headings on 13 pages stand where a paragraph should be**: `calendar` (27), `embrace` (4), `backwindow` (3), `productions` (3), `rearwindowseries` (3), `production-splash-page` (2), and one each on `artist-way`, `buenos-aires`, `kayaking`, `registration-doc-school`, `spain`, `who-we-are-4`, `why-a-workshop`. Each is followed directly by another heading, an image or a button. | A heading with nothing under it makes a section look empty, and an assistant may skip the real text. | Pages > the page > change the heading to a paragraph (or add the sentence that belongs under it) |
| C13 | **Buttons that had no link were dropped:** "Watch Trailer", "Watch Faculty Talk", "Watch Excerpt" and "Book Tickets" on `backwindow` and `rearwindowseries`; "Watch Trailer" on `who-we-are-4` and `why-a-workshop`; "Watch Faculty Talk" on `buenos-aires`. | Each was a call to watch or book; without it the page has no next step. | Pages > the page > add the button and its link |
| C14 | **Forms from the old site that cannot be carried over:** a "Link pelicula Julian" form on `what-is-a-cinewright-2`, `who-we-are-4` and `why-a-workshop`; the registration form on `registration-doc-school`; the contact form on `contact` is replaced by the theme's own. | Visitors expect to be able to act on these pages. | Decide whether each form is still needed; the runbook says how. |
| C15 | **Original photos are missing.** Workshop thumbnails exist only at 400 by 210 pixels, and the theme could not be tested with your real photographs. | Large, sharp photographs are what an assistant shows beside an answer, and what social sites show when the page is shared. | Appearance > Customize > Front page (hero and panel photos) and Pages > Featured image |
| C16 | **A raw HTML page:** `ciff` was pasted in with its own styling and converted as well as possible. It also holds a staff email address as written. | A page that was pasted rather than written may read oddly. | Pages > `ciff` |

### The 31 images with no alt text (C1)

| Page | Images |
|---|---|
| `4-week-film-school-on-line` (1) | `Alexis_Mpaka_Floyd-7.jpg` (on mainemedia.edu) |
| `argentina` (1) | `willian-justen-de-vasconcellos-609977-unsplash-1024x686.jpg` |
| `backwindow` (2) | `DSC03806-1024x683.jpg`, `3-1.jpg` |
| `buenos-aires` (3) | `willian-justen-de-vasconcellos-609977-unsplash-1024x686.jpg`, `DSC03806-1024x683.jpg`, `3-1.jpg` |
| `documentary-launching-pad` (1) | `Group-complete-copy-1024x576.jpeg` |
| `embrace` (2) | `Honorable-Mention-Cannes-Shorts-2023-2-1-1024x680.png`, `OFFICIAL-SELECTION-Short.-Sweet.-Film-Fest.-2023-1-1024x680.png` |
| `india-up-close` (1) | `India-Up-Close-768x512-1.jpg` |
| `kayaking` (3) | `LowRez_Maine_Island_Lodge_021-1024x682.jpg`, `Center-for-Environmental-Filmmaking-2-color-logo.jpeg` (on mainemedia.edu), `IMG_8614-1024x769.jpeg` |
| `mexico-maine-media-1` (1) | `Oaxaca_Donohue-2020_hotel.png` (on mainemedia.edu) |
| `production-splash-page` (7) | `Winner-Santa-Barbara-International-Fine-Arts-Film-Festival-2023-2-1024x680.png`, `Best-Documentary-Short-Berkeley-Springs-Film-Festival-WV-2023-2-1024x680.png`, `Best-Documentary-Short-International-Fine-Arts-Film-Festival-2023-1024x680.png`, `Semi-Finalist-Rio-de-Janeiro-World-Film-Festival-2023-2-1024x680.png`, `Honorable-Mention-Cannes-Shorts-2023-1024x680.png`, `Finalist-Europa-Film-Festival-2023-3-1024x680.png`, `Juan-Thumbnail-1024x576.jpg` |
| `rearwindowseries` (2) | `DSC03806-1024x683.jpg`, `3-1.jpg` |
| `sea-kayaking-mmw` (1) | `LowRez_Maine_Island_Lodge_021-1024x682.jpg` |
| `spain` (3) | `desola-lanre-ologun-xvcdAmbXcOI-unsplash-1024x683.jpg`, `petr-sevcovic-9UgScDEotEs-unsplash-2-e1664381245796-571x600.jpg`, `URV_google_2016.jpg` |
| `what-is-a-cinewright-2` (1) | `death-in-living-color-thumbnail-1024x576.jpg` |
| `who-we-are-4` (1) | `reza-thumbnail-1024x576.jpg` |
| `why-a-workshop` (1) | `mendy-thumbnail-1024x576.jpg` |

## D. What the theme already tells AI engines without any of this

Nothing here needs you to do anything. It is working now and is checked by the tests.

- **A plain, readable page.** All text is in the page itself, with no script needed to see it (the test compares the page with scripts off and on). Each page has one main heading and no skipped heading levels. Headings, lists, tables and image descriptions use standard markup.
- **A summary file for AI assistants** at `/llms.txt`: the site name and standfirst, every published page with its one-line description, each workshop with whatever dates, place, price and group size have been entered, and the contact details that exist. Pages hidden from search and password-protected pages are left out. Every address in it uses the same host and ends in a slash, as do the canonical address and the structured data of each page.
- **Permission for the AI crawlers** in `/robots.txt`: GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended and CCBot are all allowed, with one sitemap line pointing at the site's own sitemap.
- **Structured data on every page** (JSON-LD; with an SEO plugin active the theme prints only the event and video parts and leaves the rest to the plugin): the organisation (name, logo, Instagram and Facebook), the person who leads the workshops, the website, the page, and a breadcrumb trail. A workshop gets an event description only when you have entered its facts, and never an empty or invented value. The founder and founding year appear only after you confirm them (B5).
- **Meta tags once, and only once.** With no SEO plugin active (the mode the local checks measured) the theme prints the title, search description, canonical address and social sharing tags. The description comes from your excerpt, then the workshop summary, then the page's own opening words. A page with nothing to say uses the site tagline, never made-up text. With an SEO plugin active (Yoast, Rank Math, All in One SEO or SEOPress) the theme stands down those tags so there are no duplicates, and the plugin prints them from the descriptions you write in it. In both modes the theme prints the event and video structured data, `/llms.txt` and the crawler rules.
- **Placeholders that never reach search.** The dashed "placeholder" boxes for missing dates, place, price and group size are marked so that search snippets skip them, and they are left out of `/llms.txt` and the structured data.
- **Video that loads only when asked.** Vimeo and YouTube load after a click, so a first visit makes no third-party request.
- **Pages that should stay private stay private.** Password-protected pages show no description, no facts and no image; the contact form's result pages are marked not to be indexed.
