=== Cinewright ===
Requires at least: 6.5
Requires PHP: 8.0
Stable tag: 1.0.0
License: Proprietary
License URI: https://cinewright.com/

A standalone WordPress theme for Cinewright documentary travel workshops.

== Description ==

Cinewright is a classic theme built for one site: https://cinewright.com/. It is not a child theme and it does not need a page builder. It has a cinematic front page, a workshop page template with dates, place, price and group size, a contact page template with a built-in form, and testimonials with a facade for Vimeo videos (no video loads until a visitor clicks).

The theme prints its own structured data (JSON-LD), a /llms.txt file and crawler rules for robots.txt. It works in one of two modes. With no SEO plugin active, the theme writes the page title, search description, canonical address and Open Graph tags itself (this is the mode all local Lighthouse and AI-search checks measured). With an SEO plugin such as Yoast SEO or Rank Math active, the theme stands those tags down, the plugin prints them, and you write descriptions in the plugin. In both modes the theme still prints the event and video structured data, /llms.txt and the crawler rules. A site that discourages search engines (Settings > Reading) gets no /llms.txt and no crawler rules; that is expected on a staging copy.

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

* Pages marked ready are ticked for you. Only the pages you tick are changed. Pages that do not exist yet are created as drafts, never published. A page that exists keeps its status.
* When a page is updated, its previous content is kept as a revision (or in a custom field when revisions are off), so you can restore it from the page history.
* Pages marked needs review are listed with their issues in plain words and are not ticked. You can tick the ones you want. A page whose text keeps a plugin shortcode (the registration form and the newsletter page) is refused, with the reason shown, and is left for you to do by hand.
* Pages marked skipped are listed as not carried over, with the reason.
* Testimonials from the old front page can be created as drafts. Publish them after you have checked them.
* Workshop dates, places, prices, currencies and group sizes are never written by the importer.
* Elementor data is never deleted and no plugin is deactivated.

== Fonts ==

Montserrat (weights 600 and 800) is bundled as woff2 files in assets/fonts/. Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat). Licensed under the SIL Open Font License, Version 1.1; the licence text is in assets/fonts/OFL.txt.

== Changelog ==

= 1.0.0 =
* First release: front page, workshop and contact templates, testimonials, contact form, content importer, structured data, /llms.txt and robots.txt rules.
