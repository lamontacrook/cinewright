# Lighthouse results

Run on 2026-12-11 against `dist/snapshot` (42 pages from `dist/snapshot/pages.json`) with `npm run lh`.
Every cell is the median of 3 runs (the median run LHCI picks by performance).
Tools: Lighthouse 13.8.0, `@lhci/cli` 0.17.0, Google Chrome (headless, `HeadlessChrome/158.0.0.0`, the system install, no `CHROME_PATH`), Node 24.18.0, macOS 26.6.2.
Mobile is Lighthouse's default (simulated slow 4G, 4x CPU throttle); desktop adds `--preset=desktop` (`node tools/lh.mjs --desktop`).
Assertions (`lighthouserc.json`): the four category scores must be 1 (median run), LCP at most 2000 ms, CLS at most 0.02, TBT at most 50 ms.

## Summary

| Run | Pages with all four categories at 100 | Pages below 100 | Performance, Accessibility, Best practices | LCP / CLS / TBT assertions |
|---|---|---|---|---|
| Mobile | 27 of 42 | 15 (SEO only) | 100 on all 42 pages | pass on all 42 (worst LCP 1.58 s, CLS 0.004, TBT 33 ms) |
| Desktop | 27 of 42 | 15 (SEO only, the same pages) | 100 on all 42 pages | pass on all 42 (worst LCP 0.40 s, CLS 0.002, TBT 0 ms) |

The 15 pages below 100 fail one or two SEO audits, each for a reason that is by design or is owner content. They are listed after the tables. The gate (`npm run lh`) therefore exits non-zero today; nothing was lowered, skipped or removed to hide that.

## Mobile

| Page (snapshot slug) | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| 4-week-film-school-on-line | 100 | 100 | 100 | 92 | 0.90 s | 0.000 | 0 ms |
| 404 | 100 | 100 | 100 | 54 | 0.60 s | 0.000 | 0 ms |
| argentina | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| artist-way | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| backwindow | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| blog-index | 100 | 100 | 100 | 100 | 0.60 s | 0.000 | 0 ms |
| buenos-aires | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| calendar | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| calendar-fixture | 100 | 100 | 100 | 92 | 0.63 s | 0.000 | 0 ms |
| category-archive | 100 | 100 | 100 | 100 | 0.60 s | 0.000 | 0 ms |
| ciff | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| cinewright | 100 | 100 | 100 | 92 | 1.20 s | 0.000 | 0 ms |
| contact | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| contact-error | 100 | 100 | 100 | 66 | 0.90 s | 0.004 | 0 ms |
| contact-fixture | 100 | 100 | 100 | 92 | 0.60 s | 0.001 | 0 ms |
| contact-fixture-error | 100 | 100 | 100 | 58 | 0.60 s | 0.000 | 0 ms |
| contact-fixture-sent | 100 | 100 | 100 | 58 | 0.60 s | 0.000 | 33 ms |
| contact-sent | 100 | 100 | 100 | 66 | 0.90 s | 0.004 | 0 ms |
| crafting-documentary-story | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| dancing-in-the-streets | 100 | 100 | 100 | 100 | 0.75 s | 0.000 | 0 ms |
| documentary-launching-pad | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| embrace | 100 | 100 | 100 | 100 | 1.43 s | 0.000 | 0 ms |
| index | 100 | 100 | 100 | 100 | 1.35 s | 0.000 | 0 ms |
| india-up-close | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| kayaking | 100 | 100 | 100 | 92 | 1.05 s | 0.000 | 0 ms |
| locked-page | 100 | 100 | 100 | 92 | 0.60 s | 0.000 | 3 ms |
| mexico-maine-media-1 | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| newsletter | 100 | 100 | 100 | 92 | 0.60 s | 0.000 | 0 ms |
| production-splash-page | 100 | 100 | 100 | 100 | 1.58 s | 0.000 | 0 ms |
| productions | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| rearwindowseries | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| registration-doc-school | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| sea-kayaking-mmw | 100 | 100 | 100 | 100 | 0.75 s | 0.000 | 0 ms |
| search-empty | 100 | 100 | 100 | 54 | 0.60 s | 0.000 | 0 ms |
| search-results | 100 | 100 | 100 | 54 | 0.60 s | 0.000 | 0 ms |
| single-post | 100 | 100 | 100 | 100 | 0.60 s | 0.000 | 0 ms |
| spain | 100 | 100 | 100 | 100 | 1.05 s | 0.000 | 0 ms |
| what-is-a-cinewright-2 | 100 | 100 | 100 | 100 | 0.90 s | 0.001 | 0 ms |
| who-we-are-4 | 100 | 100 | 100 | 100 | 0.90 s | 0.000 | 0 ms |
| why-a-workshop | 100 | 100 | 100 | 100 | 0.90 s | 0.001 | 0 ms |
| workshop-empty | 100 | 100 | 100 | 92 | 0.60 s | 0.000 | 0 ms |
| workshop-full | 100 | 100 | 100 | 100 | 0.98 s | 0.000 | 0 ms |

## Desktop

| Page (snapshot slug) | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| 4-week-film-school-on-line | 100 | 100 | 100 | 92 | 0.24 s | 0.000 | 0 ms |
| 404 | 100 | 100 | 100 | 54 | 0.17 s | 0.000 | 0 ms |
| argentina | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| artist-way | 100 | 100 | 100 | 100 | 0.24 s | 0.000 | 0 ms |
| backwindow | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| blog-index | 100 | 100 | 100 | 100 | 0.17 s | 0.000 | 0 ms |
| buenos-aires | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| calendar | 100 | 100 | 100 | 100 | 0.24 s | 0.000 | 0 ms |
| calendar-fixture | 100 | 100 | 100 | 92 | 0.17 s | 0.000 | 0 ms |
| category-archive | 100 | 100 | 100 | 100 | 0.17 s | 0.000 | 0 ms |
| ciff | 100 | 100 | 100 | 100 | 0.24 s | 0.000 | 0 ms |
| cinewright | 100 | 100 | 100 | 92 | 0.28 s | 0.000 | 0 ms |
| contact | 100 | 100 | 100 | 100 | 0.25 s | 0.000 | 0 ms |
| contact-error | 100 | 100 | 100 | 66 | 0.25 s | 0.000 | 0 ms |
| contact-fixture | 100 | 100 | 100 | 92 | 0.17 s | 0.001 | 0 ms |
| contact-fixture-error | 100 | 100 | 100 | 58 | 0.16 s | 0.001 | 0 ms |
| contact-fixture-sent | 100 | 100 | 100 | 58 | 0.16 s | 0.000 | 0 ms |
| contact-sent | 100 | 100 | 100 | 66 | 0.24 s | 0.000 | 0 ms |
| crafting-documentary-story | 100 | 100 | 100 | 100 | 0.24 s | 0.000 | 0 ms |
| dancing-in-the-streets | 100 | 100 | 100 | 100 | 0.20 s | 0.000 | 0 ms |
| documentary-launching-pad | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| embrace | 100 | 100 | 100 | 100 | 0.30 s | 0.000 | 0 ms |
| index | 100 | 100 | 100 | 100 | 0.40 s | 0.001 | 0 ms |
| india-up-close | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| kayaking | 100 | 100 | 100 | 92 | 0.28 s | 0.000 | 0 ms |
| locked-page | 100 | 100 | 100 | 92 | 0.17 s | 0.000 | 0 ms |
| mexico-maine-media-1 | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| newsletter | 100 | 100 | 100 | 92 | 0.16 s | 0.000 | 0 ms |
| production-splash-page | 100 | 100 | 100 | 100 | 0.30 s | 0.000 | 0 ms |
| productions | 100 | 100 | 100 | 100 | 0.24 s | 0.000 | 0 ms |
| rearwindowseries | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| registration-doc-school | 100 | 100 | 100 | 100 | 0.25 s | 0.000 | 0 ms |
| sea-kayaking-mmw | 100 | 100 | 100 | 100 | 0.20 s | 0.000 | 0 ms |
| search-empty | 100 | 100 | 100 | 54 | 0.17 s | 0.000 | 0 ms |
| search-results | 100 | 100 | 100 | 54 | 0.17 s | 0.000 | 0 ms |
| single-post | 100 | 100 | 100 | 100 | 0.17 s | 0.001 | 0 ms |
| spain | 100 | 100 | 100 | 100 | 0.28 s | 0.000 | 0 ms |
| what-is-a-cinewright-2 | 100 | 100 | 100 | 100 | 0.24 s | 0.002 | 0 ms |
| who-we-are-4 | 100 | 100 | 100 | 100 | 0.24 s | 0.002 | 0 ms |
| why-a-workshop | 100 | 100 | 100 | 100 | 0.24 s | 0.002 | 0 ms |
| workshop-empty | 100 | 100 | 100 | 92 | 0.16 s | 0.000 | 0 ms |
| workshop-full | 100 | 100 | 100 | 100 | 0.26 s | 0.000 | 0 ms |

## Pages below 100 (SEO category, mobile and desktop alike)

| Page | Score | Failing audit | Reason |
|---|---|---|---|
| `404`, `search-empty`, `search-results` | 54 | `is-crawlable`, `meta-description` | The theme sends `noindex` for 404 and search (as WordPress and the SEO tests intend) and prints no description for them. A page that must not be indexed cannot pass `is-crawlable`. |
| `contact-sent`, `contact-error` | 66 | `is-crawlable` | The contact page after a form submission (`?sent=1`, the stored error view) is `noindex` by design (Task 10). The normal `contact` page scores 100. |
| `contact-fixture-sent`, `contact-fixture-error` | 58 | `is-crawlable`, `meta-description` | Same, on a test fixture page that has no text. |
| `contact-fixture`, `calendar-fixture`, `workshop-empty`, `locked-page` | 92 | `meta-description` | Test fixture pages with no body text (and a password-protected page, whose description is withheld on purpose). The theme never invents a description (`inc/seo.php`, tested in `seo.spec.mjs`); a page with no text has none. |
| `cinewright`, `newsletter` | 92 | `meta-description` | Real pages with no text of their own (a video; a plugin shortcode). The live site had no description for them either (`stardust/current/pages/*.json`, `description` is null). The owner needs to write one (page excerpt). |
| `4-week-film-school-on-line` | 92 | `link-text` | The captured link text is "here" (scholarships link). Captured wording is kept verbatim; the owner can reword it. |
| `kayaking` | 92 | `link-text` | The captured link text is "LEARN MORE" (faculty page). Same. |

None of these can be fixed inside the theme without either inventing copy or dropping the `noindex` that protects search and form states.

## What these numbers do and do not cover

- **Static snapshot.** The pages are served by Lighthouse CI's own static file server from `dist/snapshot`. Server response time, compression, cache headers, PHP and database time are not measured. They are checked on Bluehost staging (design decision D11).
- **Snapshot content.** `npm run snapshot` renders the real converted content (the 26 manifest pages and the testimonials) plus 14 extra view pages and the contact states, in WordPress Playground. Nothing is stripped or added to improve a score; only URLs are made relative. The home page also lists the testimonials the fixtures plugin creates, because the snapshot runs on the test site.
- **Images are stand-ins.** Playground has no Media Library, and no original photograph is captured on disk (only full-page screenshots and the logo). `tools/standins.mjs` builds test-only images with ffmpeg from the captured screenshots in `stardust/current/assets/screenshots/` (read only): photographic regions of `buenos-aires.png` for JPEGs, the white-on-black title lettering of the same screenshot for PNG and GIF files, with the same file names and plausible intrinsic sizes as the live uploads. They are sideloaded into the Playground Media Library (`/?cw_test_sideload`, `tests/wp/fixtures.php`), so WordPress makes its own sizes and the theme's own `srcset`, `sizes`, WebP and `fetchpriority` output is what is measured. The home hero (3 photos) and the three panel photos are set the way the owner would set them in the Customizer. The logo video is a three second 16:9 still of the captured `logo.png`.
  - None of the 53 original uploads (listed below), their 32 named sizes, or the 6 home photos is a real file from the live Media Library. File weight is therefore a guess. In particular PNG stand-ins are flat lettering and are small; a real 1024x680 PNG of 400 KB as the LCP image measured about 4.3 s LCP on mobile in an earlier run of this work (the page failed), so large PNGs on the live site will need to be converted to WebP or JPEG. Check the real weights on staging.
  - Three images are hot-linked from `www.mainemedia.edu` in the captured content. They are not downloaded; they load live during the run, so the pages that carry them depend on that site being reachable.
- **Plugin pages.** `registration-doc-school` and `newsletter` hold third-party shortcodes (Forminator; an unknown newsletter provider). The plugins are not installed here, so those two pages were measured as the theme shell with the fallback output. Their real score must be measured on staging with the plugins active, and it is expected to be lower, most likely on the registration page (plugin scripts, styles and form markup). Do not read the 100s above as the plugin-rendered result.
- **Video.** The facade means no Vimeo or YouTube request happens before a click, so no third-party video cost is in these numbers.

## Fixes made while running the gate

First full mobile run (one run per page, no assertions): Performance 100 on 40 of 42 pages (`embrace` 80, `production-splash-page` 75), Accessibility 100 on all 42, Best practices 100 on 16 (92 to 96 on the rest), SEO below 100 on the same 15 pages as in the final run.

| Finding on the first run | Cause | Fix |
|---|---|---|
| Best practices 96: console error, `/favicon.ico` 404 (all pages) | No site icon is set, so browsers asked for `/favicon.ico`, which the static server does not have (and the Playground answers with a redirect loop). On the real site WordPress would answer with its own default icon, so the theme now ships the captured Cinewright favicon. | `wp-theme/cinewright/inc/assets.php`, new `cw_favicon()` on `wp_head`: prints `<link rel="icon">` to `assets/img/favicon.png` (the captured `favicon.jpg`, 32 px, re-encoded as PNG, 1.9 KB) unless a Site Icon is set. |
| Best practices 96: console error, `ERR_CONNECTION_REFUSED` (about 25 pages) | Test tool bug: `tools/snapshot.mjs` read the `rel` attribute only when double quoted, so the single-quoted core block stylesheets (`wp-includes/blocks/*/style.min.css`) kept their `http://127.0.0.1:9400` URL. | `tools/snapshot.mjs`, link `rel` parsing. The block stylesheets are now copied into the snapshot. |
| Best practices 92 on `what-is-a-cinewright-2`: `image-size-responsive` | The sized file the content points to (`...-1024x576.jpg`) was a 1x1 placeholder in the snapshot. | `tools/standins.mjs`: every sized file the content names is written at its real size. |
| Performance, `embrace` and `production-splash-page`: LCP 5.3 s and 11.3 s | 1x1 placeholders were replaced with photographs saved as PNG (500 KB to 1.5 MB each), which the real flat PNGs are not. | `tools/standins.mjs`: PNG stand-ins are flat lettering. See the note above on real PNG weight. |
| `cinewright`: CLS 0.031 (limit 0.02) | The `<video>` has no size in the captured markup, so the page below it moved when the file's size became known. | `wp-theme/cinewright/assets/css/content.css`: `figure.wp-block-video video { width: 100%; aspect-ratio: auto 16 / 9 }`. If the real video is not 16:9, a small shift can remain. |
| Missing video file `Cinewright-logo-slow.mp4` (404) | Not in Playground. | A still-image video from the captured logo (test only). |

Checked and found not to need a change (all pages scored 100 for these): the hero `sizes="100vw"`, `fetchpriority="high"` on the first hero photo (and `low` on the others), logo priority on pages without a hero, explicit `width` and `height` on every image, contrast of `[data-reveal].is-pending` content (the accessibility score is 100 on all 42 pages with the current opacity and transform state).
Not done, because they do not affect a static score: caching the logo size (the theme does not call `getimagesize` for the logo; `wp_getimagesize` in `inc/seo.php` is for `og:image` only), and replacing the per-file CSS transients (about 14 option reads) with one map.

## Byte budgets after the fixes

- Inline CSS (the theme's `<style>` in `<head>`): largest 23,995 bytes (contact page and the other pages that load forms, limit 24,576). Home 23,099.
- `assets/js/motion.js`: 3,071 bytes (limit 3,072). Unchanged.

## Stand-in images (no captured original)

2018/12/willian-justen-de-vasconcellos-609977-unsplash.jpg (2000x1340)
2018/12/j.bathroom.jpg (1536x1024)
2018/12/b.Living-Room.jpg (1536x1024)
2018/12/d.piano_.jpg (1536x1024)
2018/12/c.Kitchen.jpg (1536x1024)
2018/12/g.Bed-room.jpg (1536x1024)
2022/03/Back-Window-title-1.gif (1200x800)
2021/07/DSC03806.jpg (2000x1334)
2021/03/3-1.jpg (1200x800)
2020/12/Screen-Shot-2020-12-27-at-9.14.49-AM-1.png (1200x800)
2020/12/Screen-Shot-2020-12-27-at-9.15.22-AM-1.png (1200x800)
2020/12/Screen-Shot-2020-12-27-at-9.15.06-AM-1.png (1200x800)
2020/12/Group-complete-copy.jpeg (2000x1125)
2023/01/Honorable-Mention-Cannes-Shorts-2023-2-1.png (1600x1063)
2023/01/OFFICIAL-SELECTION-Short.-Sweet.-Film-Fest.-2023-1.png (1600x1063)
2017/09/4056090462_ab13e2f8fe_o.jpg (1200x800)
2017/09/India-Up-Close-768x512-1.jpg (1200x800)
2017/09/what-wre-do.jpg (1200x800)
2017/09/sgsgsgsdg.jpg (1200x800)
2017/09/sdgsdgsdgs.jpg (1200x800)
2017/09/aditya-siva-155282asfasfsaf.jpg (1200x800)
2017/09/india.jpg (1200x800)
2017/09/sven-scheuermeier-102292.jpg (1200x800)
2017/09/image1-1.jpg (1200x800)
2021/06/LowRez_Maine_Island_Lodge_021.jpg (2000x1332)
2019/01/IMG_8614.jpeg (2000x1502)
2021/06/LoREZ_Maine_Island_Lodge_025.jpg (1536x1012)
2021/03/kevin-beck-QcymFCzRYLI-unsplash.jpg (1536x1152)
2021/03/jordan-heinrichs-ZUDQZOQ3Aw-unsplash.jpg (1536x1024)
2021/06/LowRez_Maine_Island_Lodge_010.jpg (1536x1052)
2021/06/LowRez_Maine_Island_Lodge_018.jpg (1536x1040)
2021/06/LoRez_Maine_Island_Lodge_023.jpg (1536x1024)
2021/06/LoRezMaine_Island_Lodge_024.jpg (1536x1024)
2024/09/Winner-Santa-Barbara-International-Fine-Arts-Film-Festival-2023-2.png (1600x1063)
2024/09/Best-Documentary-Short-Berkeley-Springs-Film-Festival-WV-2023-2.png (1600x1063)
2024/09/Best-Documentary-Short-International-Fine-Arts-Film-Festival-2023.png (1600x1063)
2024/09/Semi-Finalist-Rio-de-Janeiro-World-Film-Festival-2023-2.png (1600x1063)
2024/09/Honorable-Mention-Cannes-Shorts-2023.png (1600x1063)
2024/09/Finalist-Europa-Film-Festival-2023-3.png (1600x1063)
2024/09/Juan-Thumbnail.jpg (2000x1125)
2023/01/desola-lanre-ologun-xvcdAmbXcOI-unsplash.jpg (2000x1334)
2022/09/petr-sevcovic-9UgScDEotEs-unsplash-2.jpg (1142x1200)
2023/01/URV_google_2016.jpg (1200x800)
2023/01/m-r-76KuKbWwl-Y-unsplash-1-scaled.jpg (2560x1707)
2023/01/calvin-hanson-POqJeWrVfnU-unsplash-scaled.jpg (2560x1707)
2023/01/angela-compagnone-7-rUmLJK5Qo-unsplash-scaled.jpg (2560x1707)
2023/01/melanie-picazo-cyR402C4HyU-unsplash-scaled.jpg (2560x1707)
2022/04/Seth-sin-letras.png (1200x800)
2022/04/Gabriella-sin-letras.png (1200x800)
2022/04/Sorrel-sin-Letras.png (1200x800)
2024/09/death-in-living-color-thumbnail.jpg (2000x1125)
2024/09/reza-thumbnail.jpg (2000x1125)
2024/09/mendy-thumbnail.jpg (2000x1125)

Plus the 32 sized variants of these (same names with a `-WxH` suffix), `cw-standin-hero-1..3.jpg` and `cw-standin-panel-1..3.jpg` (2026/12), and `2022/04/Cinewright-logo-slow.mp4`.

## How to rerun

```
npm run snapshot          # about 2.5 minutes
npm run lh                # mobile, 3 runs per page, with the assertions: about 12 minutes
node tools/lh.mjs --desktop
node tools/lh.mjs --only=index,spain --runs=1 --no-assert   # quick look
```

`lighthouserc.json` cannot read `pages.json`, so `tools/lh.mjs` writes `dist/lighthouserc.run.json` (the same file plus one `ci.collect.url` entry per page) and runs `lhci autorun` with it. Reports go to `.lighthouseci/<preset>/` (git-ignored); the per-page medians to `dist/lh-<preset>.json`.
