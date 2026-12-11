=== Cinewright ===
Requires at least: 6.5
Requires PHP: 8.0
Stable tag: 1.0.0
License: Proprietary
License URI: https://cinewright.com/

A standalone WordPress theme for Cinewright documentary travel workshops.

== Description ==

Cinewright is a classic theme built for one site: https://cinewright.com/. It is not a child theme and it does not need a page builder. It has a cinematic front page, a workshop page template with dates, place, price and group size, a contact page template with a built-in form, and testimonials with a facade for Vimeo videos (no video loads until a visitor clicks).

The theme prints its own structured data (JSON-LD), a /llms.txt file and crawler rules for robots.txt. When an SEO plugin such as Yoast SEO or Rank Math is active, the theme stands down its own title, description, canonical and Open Graph tags and keeps only the event and video structured data.

Workshop dates, places, prices and group sizes are never filled in by the theme. Empty fields show a dashed placeholder and are left out of the structured data until you enter real values.

== Installation ==

1. Take a full backup of the site, files and database.
2. In the WordPress admin go to Appearance > Themes > Add Theme > Upload Theme.
3. Choose cinewright.zip, click Install Now, then click Activate.
4. Go to Appearance > Cinewright setup to bring in the page content (see below).
5. Go to Appearance > Customize to set the hero photos, the call to action and the organisation details.

Deactivate Elementor and its add-ons before you check the imported pages: pages built with Elementor keep showing the Elementor version until you do. Keep the plugins installed until you have signed off the new site.

== What the importer does ==

Appearance > Cinewright setup lists the pages shipped with the theme and what would happen to each one before anything is written.

* Pages marked ready can be imported. Only the pages you tick are changed. Pages that do not exist yet are created as drafts, never published.
* When a page is updated, its previous content is kept as a revision (or in a custom field when revisions are off), so you can restore it from the page history.
* Pages marked needs review are not imported. The screen lists what needs a person to look at each one.
* Pages marked skipped are not imported.
* Testimonials from the old front page can be created as drafts. Publish them after you have checked them.
* Workshop dates, places, prices and group sizes are never written by the importer.
* Elementor data is never deleted and no plugin is deactivated.

== Fonts ==

Montserrat (weights 600 and 800) is bundled as woff2 files in assets/fonts/. Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat). Licensed under the SIL Open Font License, Version 1.1; the licence text is in assets/fonts/OFL.txt.

== Changelog ==

= 1.0.0 =
* First release: front page, workshop and contact templates, testimonials, contact form, content importer, structured data, /llms.txt and robots.txt rules.
