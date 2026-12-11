# Staging runbook: put the new Cinewright theme on a test copy of the site

This is for the site owner. You do not need to be a developer. You will put the new theme on a **staging copy** of cinewright.com (a private test copy), check it, and only then decide whether to make it the real site. Nothing here changes the live site until step 12.

The theme is the file `cinewright.zip`. It is built from this repository with `npm run package` and lands in `dist/cinewright.zip` (about 0.4 MB).

## Before you start

- **Never put hosting or WordPress passwords in this repository, in a chat, or in an email.** Log in yourself in the Bluehost portal and the WordPress admin. If a developer helps you, they should ask you to type the password in yourself or give them their own login.
- **Elementor has to be switched off for the new pages to show.** A page built with Elementor keeps showing its Elementor version until Elementor is deactivated (step 7). Keep all the plugins **installed** until you have signed off. Deactivating is reversible; deleting is not.
- Set aside an hour for the first pass. The checks in steps 9 to 11 are the slow part.
- Some screen names below may differ slightly on your Bluehost account or WordPress version. If one does not match, look for the closest name.

## What the new theme can and cannot do today

- It was tested on a local copy of the site. Of the 42 pages measured locally (the real pages plus test pages such as a 404, search results and a locked page), **32 scored 100 in all four Lighthouse categories** (Performance, Accessibility, Best practices, SEO) and **10 scored 100 in three** and missed only one named SEO check. The full table and the reasons are in [`docs/wp/lighthouse-results.md`](lighthouse-results.md). The ten are: pages hidden from search on purpose (the 404 page, search results, the contact "sent" and "error" views), a password-locked page, and two pages whose captured link wording reads "here" and "LEARN MORE".
- **That is a local result, not a result for the live site.** The local test used stand-in photos and no real hosting. Do not tell anyone the live site scores 100. The real scores come from step 10.
- Workshop dates, places and prices were never captured, so the theme does not invent them. They show as dashed placeholders until you fill them in (step 5).

## The twelve steps

### 1. Take a full backup

1. Log in to the Bluehost portal.
2. Take a backup of the **files and the database** of cinewright.com.
3. Wait until the portal says the backup is finished. **Expect:** a backup listed with today's date. Do not go on without it.

### 2. Create a staging copy

1. In the portal go to **Websites > Manage > Staging**.
2. Create a staging site.
3. **Expect:** a second address for the test copy, with its own WordPress admin. Do the rest of the steps on this copy, not on the live site.

### 3. Install and activate the theme on staging

1. Log in to the staging WordPress admin.
2. Go to **Appearance > Themes > Add Theme > Upload Theme**.
3. Choose `cinewright.zip`, click **Install Now**, then click **Activate**.
4. **Expect:** a "New theme activated" message. The site will look wrong or unstyled for a moment if Elementor is still on; that is fixed in step 7.

### 4. Bring in the page content

1. Go to **Appearance > Cinewright setup**.
2. Read the table. It shows what would happen to each page before anything is written.
   - **5 pages are marked ready.** Tick them and click **Import selected**. These are the four workshop pages `4-week-film-school-on-line`, `artist-way`, `crafting-documentary-story`, `mexico-maine-media-1`, and the post `dancing-in-the-streets`. The importer only changes the pages you tick. A page that does not exist yet is created as a draft, never published.
   - **When a page already exists, it is updated.** The old content is kept as a revision, so you can undo: open the page, open the **Revisions** panel and restore the earlier one. (If your site has revisions turned off, the old content is saved in a custom field called `_cw_import_backup` instead.) There is no one-click undo button.
   - **21 pages are marked needs review.** The importer does not touch them. The setup screen lists each one with the reason (for example "Elementor form" or "slider converted to static quotes"). You do these by hand: open the page, check the text, and pick the right template in the page settings. Workshop pages use the template **Workshop**. The **Contact** page needs the template **Contact** picked by hand: that is what shows the new contact form.
   - **15 pages are skipped** on purpose (for example old Elementor header and footer templates, tag and category pages, and a private test page). They are listed on the same setup screen with the reason. The full list is also in `wp-theme/cinewright/content/manifest.json` (status `skip`).
3. Scroll down to **Testimonials** and click **Import testimonials**. They are created as **drafts**. Open each under **Testimonials**, check it, and publish the ones you want. A testimonial with the same title as an existing one is left alone.
4. **Expect:** a green result list. Pages built with Elementor say that Elementor must be deactivated for the new content to show.

### 5. Fill in the Customizer and the workshop details

**Appearance > Customize**:

- **Front page**: the hero photos and the panel photos, plus the headline and the text if you want to change them. The home page's own page content is not printed on the front page; this section and **Testimonials** make the front page.
- **Call to action**: the first and second button (label and link). The first button's default is the captured "Text Me" link; a text-message link does nothing on most desktop browsers, so decide where it should go (a form, an email or a booking link). In the same section, set **Contact form recipient**: the address that gets the messages from the contact form. If you leave it empty, the site admin email is used.
- **Organisation**: the name, the person who leads the workshops, the social links, and a **founding year**. **Leave the founding year empty and leave "This person founded the organisation" unticked unless it is true.** The theme only states a founder or a founding year if you tick and fill these in.

**Each workshop page** (Pages > open the workshop > scroll to the **Workshop details** box): dates, place, price (digits only, with a currency code such as USD), group size, and the status (upcoming or past). The page template must be **Workshop**.

- An empty field shows a dashed placeholder on the page and is **left out of the structured data** that search engines and AI tools read. This is on purpose: it is better to show nothing than something wrong.
- **Video testimonials:** the theme only tells search engines about a video if it has an upload date (stored as `_cw_video_date`). **There is no screen for this date yet.** WordPress hides fields starting with an underscore from the Custom Fields panel, and testimonials do not offer that panel. Until a developer adds a field, video testimonials show on the page but are not described to search engines. This is listed in the "What we still need" section at the end.

### 6. Reading settings, tagline, menus and permalinks

1. **Settings > General**: fill in the **Tagline**. Pages with no text of their own use the tagline as their search description. (WordPress's stock "Just another WordPress site" is ignored.)
2. **Settings > Reading**: choose **A static page** and pick your Home page as the **Homepage**.
3. **Appearance > Menus**: build or pick a menu and assign it to **Primary navigation**. Assign another to **Footer navigation**. If you assign nothing, the theme shows a built-in fallback menu.
4. **Settings > Permalinks**: click **Save Changes** once, without changing anything. This makes sure `/llms.txt` and the other addresses work. **Expect:** "Permalink structure updated."

### 7. Deactivate Elementor (keep it installed)

**Plugins > Installed Plugins.** Deactivate these (list from `docs/wp/inventory.json`):

- Elementor
- Elementor Pro
- Header Footer Elementor
- Image Hover Effects Addon for Elementor
- Happy Elementor Addons
- Essential Addons for Elementor (Lite)

**Do not delete them.** Leave them installed until you have signed off, so you can switch them back on.

Leave these active:

- **Forminator**: the registration page keeps its Forminator form. Its look may need adjusting on staging, and it is expected to score under 100 in Lighthouse because the plugin brings its own scripts. Measure it in step 10 and note the score.
- **Yoast SEO**: the live site already has it. When an SEO plugin is active, the theme **stands down its own title, description, canonical and social tags** and keeps only the event and video structured data. You do not need to do anything.

The other plugins (OceanWP's companion plugin, Slide Anything) are not used by the new theme. Leave them alone until sign-off and ask a developer before removing them.

Also check the web folder of the site in the Bluehost **File Manager** for a real file called `robots.txt`. **A physical `robots.txt` file overrides the theme's rules**, so the AI-crawler rules would not show. If there is one, ask a developer whether to remove it.

### 8. Turn on caching, check PHP, and set up the contact form

1. In the Bluehost portal, turn on page caching for the staging site.
2. **Exclude from the page cache** any address that has `?sent`, `?error`, `?cw_cap` or `?cw_form` in it. These are the "message sent" and "something went wrong" views of the contact form. If they get cached, a visitor can see someone else's result.
3. Confirm **PHP 8.0 or later** (the theme needs 8.0). In the portal this is under the site's PHP settings.
4. **Contact form mail:** install an SMTP plugin (for example WP Mail SMTP), connect it to a real mailbox yourself, and use its **send a test email** button. Without it, hosting often drops the mail the form sends. Then send one real message through the contact form and confirm it arrives at the recipient you set in step 5.
5. **If every visitor seems to share one address** (this can happen behind Bluehost's proxy or Cloudflare), the form's abuse limit counts everyone as one person and will lock real people out. Tell a developer: "The contact form needs the filter `cw_contact_client_id` to return the visitor's real address." Do not try to fix it yourself.
6. **Newsletter:** the Newsletter page needs a sign-up form from your email provider (a form or a shortcode). Until then, visitors see nothing in that spot and only logged-in editors see the note "Newsletter sign-up is not set up yet."

### 9. Check that the site works

1. Open every address listed in `docs/wp/inventory.json` (41 pages and posts) on the staging site. Each should load, with no blank page and no error. Pages in the needs-review list may still need your hand edits (step 4).
2. Send one contact form message (see step 8) and check that it arrives.
3. Open these three and check that each shows text, not an error page:
   - `/llms.txt`
   - `/robots.txt`
   - `/wp-sitemap.xml`
4. **Images:**
   - The local scores used stand-in photos. On staging, **convert large PNG photos to JPEG or WebP** before uploading (one 408 KB PNG as the main photo measured 4.3 seconds to load locally).
   - Upload **original-size photos** wherever the live site only has 400x210 thumbnails, or they will look soft when enlarged.
   - Three images are linked straight from `mainemedia.edu` (on `4-week-film-school-on-line`, `kayaking` and `mexico-maine-media-1`). Upload copies to the Media Library and swap them in, so the site does not depend on another website.

### 10. Run PageSpeed Insights

1. Go to <https://pagespeed.web.dev/>.
2. Test three staging addresses: the **home page**, **one workshop page**, and the **registration page**. (If the staging address is private or behind a password, PageSpeed cannot reach it; ask a developer or run it once the address is public.)
3. Write down the four scores (Performance, Accessibility, Best practices, SEO) for each.
4. **Expect** Performance, Accessibility and Best practices to be at or near 100 for the home and workshop pages. If Performance is under 100 and the report flags **"Reduce initial server response time"**, that is a **hosting** matter, not the theme: note the exact response time it reports and pass it on. Local tests could not measure it.
5. The registration page is expected to score lower because of the Forminator plugin. Record its numbers as the measured baseline.

### 11. Check the structured data

1. Open Google's Rich Results Test: <https://search.google.com/test/rich-results>. Test **one workshop address** that has its details filled in.
2. Open the Schema.org validator: <https://validator.schema.org/>. Test the same address.
3. **Expect:** valid structured data with no errors. Google's event rich result needs a **postal address** that the theme does not hold, so a message like "not eligible for event rich result" is **expected** until an address is supplied. It is not a fault.

### 12. Sign off, then go live (or roll back)

- **Only push staging to the live site after you have signed off** steps 1 to 11.
- **To roll back at any point:** on the site, reactivate the old theme `oceanwp-child` (**Appearance > Themes**) and reactivate the Elementor plugins (**Plugins**). If something is worse than that, restore the backup from step 1 in the Bluehost portal.

## What we still need from you

These do not stop you running the steps above, but the site is incomplete without them. The list of structured-data gaps that AI search tools will see is in [`docs/wp/geo-gaps.md`](geo-gaps.md).

1. Dates, places and prices for each workshop (and a group size).
2. Where the first call-to-action button should lead (a text-message link does nothing on most desktops).
3. Whether the past offers on `india-up-close` (2018) and `documentary-launching-pad` (2021) should be archived or marked as past. "Max 8 students" and the Zoom class line come from the 2021 page and may be out of date.
4. The address that should receive contact form messages.
5. Original-size workshop photos.
6. A postal address for events, if you want Google's event rich results.
7. Whether the founder and founding year may be stated (the Customizer checkbox and field in step 5).
8. A developer, once, to add a field for the video upload date and to check the contact form's visitor address behind Bluehost.
9. The festival countdown's target event. Without it the countdown is left out.
