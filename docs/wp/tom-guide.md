# Running and editing cinewright.com with Claude

A guide for Tom, on a Mac. Part 1 is done once, with a helper. Part 2 is the everyday routine.

## How it fits together

- **The real site** stays on Bluehost, as WordPress with the Cinewright theme. Visitors only ever see this one.
- **Your own copy** of the whole site lives on your Mac in a free app called WordPress Studio. It is made from a Bluehost backup, so your content is yours even without Bluehost. Use it to try things out safely; nothing you do there reaches the real site.
- **Claude** (the Claude desktop app, with the Claude in Chrome extension) makes changes for you. You describe what you want in plain words. Claude opens the WordPress editor in your Chrome, makes the change, and asks you before anything goes live.

Why not edit on the Mac copy and then send it to Bluehost? Sending a whole site replaces everything on Bluehost, including contact messages and registrations that came in since your last copy. Editing the real site directly, one page at a time, avoids that. WordPress keeps every earlier version of a page, so any change can be undone.

## Part 1: setup (once, with a helper)

### 1. Install the apps

1. Claude desktop app: download from claude.ai/download, open it, sign in with Tom's Claude account.
2. Google Chrome, if it is not already installed.
3. Claude in Chrome: install the extension from the Chrome Web Store, sign in with the same Claude account, and connect it to the desktop app when asked.
4. WordPress Studio: download from developer.wordpress.com/studio and open it.

### 2. Make Tom's own copy of the site

WordPress Studio is a free Mac app (developer.wordpress.com/studio) that runs a whole WordPress site on the Mac, with no hosting. A Bluehost backup does not import into it as it is, so this step takes two downloads and one repackaging.

1. **Download the files.** In Bluehost, download a backup of the site's files. It arrives as one large archive (for example `cinewrig_66736.tar.gz`, about 800 MB). The WordPress site is inside it at `homedir/public_html`.
   - This archive does **not** hold the current database. It may contain old `wpdb.sql.gz` files left on the server (from 2020); ignore them.
2. **Download the database.** In Bluehost, open phpMyAdmin, select the database named in `public_html/wp-config.php` as `DB_NAME` (today `cinewrig_WPRU7`, with tables starting `YrD_`), choose **Export > Quick > SQL** and click **Go**. You get one `.sql` file (about 17 MB).
   - Only export. Do not run anything or change any table. Claude in Chrome can do this step if Tom signs in to Bluehost himself first.
3. **Repackage the two into one zip** that Studio accepts. Studio wants two folders at the top level of the zip:
   ```
   sql/<the database file>.sql
   wp-content/            (from homedir/public_html/wp-content in the files archive)
   ```
   Leave out `wp-config.php` (it holds the live database password and Studio does not need it), `wp-content/mu-plugins` (Bluehost's own cache and sign-in plugins, which only work on Bluehost), and old backup folders such as `wp-content/updraft` and `wp-content/backups-dup-pro`. The result is about 600 MB.
   - Tom can ask Claude to do this: "In my Downloads folder there's a Bluehost backup archive and a database .sql file. Make a zip for WordPress Studio with sql/ holding the .sql file and wp-content/ from homedir/public_html/wp-content. Leave out wp-config.php, wp-content/mu-plugins and any backup-plugin folders. Don't change or delete the originals." (This needs Claude with access to the Mac's files, such as the Code tab in the Claude desktop app.)
4. In Studio, choose **Add site > Import from a backup** and pick the new zip. Studio keeps the `YrD_` table prefix and changes the site address to the local one by itself. The import takes a few minutes.
   - If Studio says "No suitable importer found", the zip's top level is wrong: `sql/` and `wp-content/` must not be inside another folder.
5. Open the copy in the browser from Studio and check the pages are there. Until the Cinewright theme is uploaded it looks like today's site, with Elementor; some plugins may complain about licences or Bluehost connections, which is harmless on the copy.
6. In the copy, go to **Appearance > Themes > Add Theme > Upload Theme**, upload `cinewright.zip` and activate it. Then follow `docs/wp/staging-runbook.md` (the same steps apply to the copy).
7. Name the Studio site "Cinewright (my copy)" so it is never confused with the real one.

Keep the two downloads and the zip somewhere safe (an external drive or cloud folder). It contains passwords for the site, so do not email it or share it.

### 3. Sign Tom in to the real site in Chrome

1. In Chrome, go to `https://cinewright.com/wp-admin/` and sign in. Tick "Remember me".
2. Tom signs in himself. Claude never types or stores the WordPress password.

### 4. Teach Claude the house rules

In the Claude desktop app, create a **Project** called "Cinewright website" and paste this into its instructions:

> I am Tom, and I run cinewright.com, a WordPress site using the Cinewright theme. When I ask for a change:
> - Make it in the WordPress editor in my Chrome, on https://cinewright.com/wp-admin/.
> - Never invent dates, places, prices or group sizes. Use only what I tell you. If something is missing, ask me.
> - Keep my wording. Use plain words and sentence case.
> - Workshop details (dates, place, price, currency, group size, status, summary) go in the "Workshop details" box on the workshop's page, not in the page text.
> - Save as a draft or use Preview first. Show me the preview and wait for me to say "publish" before you click Publish or Update.
> - Do not install, update or remove plugins or themes, and do not change settings or users.
> - Do not delete anything. If something should go, set it to Draft and tell me.
> - Tell me when you are done, what you changed, and on which page.

## Part 2: everyday changes

1. Open the Claude desktop app and open the **Cinewright website** project.
2. Start a new chat and say what you want, as you would to an assistant. For example:
   - "Add the Spain workshop for 2027: June 30 to July 27, Tarragona University, $4,800 USD, max 8 students, status upcoming."
   - "Change the homepage headline to 'Join me in Maine for CIFF.'"
   - "Add this quote from Maria Lopez to the testimonials: ..."
   - "Replace the photo on the Buenos Aires page with this one." (drag the photo into the chat)
3. Claude works in Chrome. You can watch it. It may ask to use cinewright.com the first time; say yes.
4. Claude shows you a preview. Check it.
5. If it looks right, say **"publish"**. If not, say what to change.

### Where things live in WordPress

| What | Where |
|---|---|
| Workshop dates, place, price, group size, upcoming or past | The workshop's page, "Workshop details" box |
| Homepage headline, panels, stats, closing line | Appearance > Customize > Front page |
| "Text Me" button label and link | Appearance > Customize > Call to action |
| Testimonials and video links | Testimonials, in the left menu |
| Menus | Appearance > Menus |
| Photos | Media |

### Undoing a change

Say "undo the last change to the Spain page". Claude opens the page's **Revisions** and restores the earlier version. You can also do it yourself: open the page in WordPress, find **Revisions** in the right-hand panel, pick the earlier version, and click **Restore**.

### Trying something out first

For bigger changes (a new page layout, a lot of text), try it in your copy first: open "Cinewright (my copy)" from Studio and ask Claude to make the change there. When you like it, ask Claude to make the same change on the real site.

### Refreshing your copy

Every few months, or before a big change, download the files and the database again, repackage them and import the new zip (Part 1, step 2). Importing replaces the copy on your Mac; the real site is not touched.

## What Claude should not do, and who to call

- Plugin, theme or WordPress updates; hosting, domain or email changes; anything about payments or Forminator forms: ask the helper.
- If the site shows an error, or looks broken after a change: say "undo the last change", then call the helper.
- Claude must never be given passwords, card numbers or the backup file. If it asks for one, say no.

## Optional, for the helper: Claude without the browser

Claude can also edit WordPress directly, without Chrome, through the official WordPress MCP Adapter plugin and an Application Password (Users > Profile > Application Passwords), configured in the Claude desktop app. This is faster but needs Node.js on the Mac and a config file holding the Application Password, and which editing actions are available depends on the adapter version. Set it up only after checking the adapter's current README, and give it its own Application Password so it can be revoked on its own.
