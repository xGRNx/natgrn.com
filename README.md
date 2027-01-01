# natgrn.com

Personal site for **xGRNx** — https://natgrn.com

Plain HTML, CSS and a little JavaScript (for the EN/TH and light/dark switches, and the status page). No framework, no build step, no tracking, no third-party requests from the visitor's browser.

## Structure

```
natgrn.com/
├── wrangler.jsonc          # Cloudflare Workers config
├── worker/
│   └── index.js            # Answers /api/status only; everything else is served from public/
├── public/
│   ├── index.html          # Home
│   ├── projects/
│   │   ├── index.html      # Project list (Main / Other)
│   │   ├── sec-itaudit-form/index.html
│   │   ├── sec-rla-form/index.html
│   │   ├── standards-audit-helper/index.html
│   │   └── cloud-status-watch/index.html
│   ├── status/index.html   # Cloud status page
│   ├── status.js           # Draws the status page from /api/status
│   ├── theme.js            # Loaded in <head>: applies saved theme/language before first paint
│   ├── main.js             # EN/TH and light/dark toggle buttons
│   ├── style.css           # Dark band + working-paper sheet, light/dark via CSS variables
│   ├── favicon.svg         # xGRNx logo on a dark tile
│   ├── img/                # Logo (SVG, PNG), link preview (og-image.png), project icons (app-*.svg), app screenshots (*.webp)
│   ├── fonts/              # IBM Plex subsets (WOFF2) and their licence (OFL.txt)
│   ├── robots.txt          # Lets search engines in and points to the sitemap
│   ├── sitemap.xml         # Pages and their images, for search engines
│   ├── 404.html
│   └── _headers            # Security headers (CSP etc.)
├── README.md
├── TRADEMARKS.md           # Terms for the xGRNx name, logo and icons
└── LICENSE                 # MIT, code only
```

## Editing

- **Text (both languages):** each page holds English and Thai side by side in the HTML, marked `lang="en"` and `lang="th"`. CSS shows one language based on `<html data-lang>`; there is no translation list in JavaScript.
- **Page title in Thai:** set `data-title-th` (and `data-title-en`) on the `<html>` tag.
- **Add a project card:** copy one `<li class="card">` in `public/projects/index.html`. For the status, use `<span class="stamp">` (Active), `stamp stamp-beta` or `stamp stamp-planned`.
- **Ref numbers:** every project keeps its number for good, and a retired number is never reused. P-01 sec-itaudit-form, P-02 cloud-status-watch, P-03 sec-rla-form, P-04 y70-nexus-ticker, P-05 standards-audit-helper. The next one is P-06.
- **Project icon:** `public/img/app-<project>.svg`. The G and the green x stay the same; only the symbol inside changes.
- **Add a project page:** copy one folder under `public/projects/`, rename it, and edit its content.
- **New version of a project:** update these places.
  1. Home page card (only if the project is featured there): version and the date on the stamp
  2. Card on `/projects/`: version and the date on the stamp
  3. Project page: the date on the stamp, Rev and Date in the bar at the top of the sheet, and the Latest update section. Update Features too if something new was added
  4. Screenshots in `public/img/` if the app looks different. Use the blank form or made-up data only
- **New version of this site:** update `Rev` in the footer of all 8 pages, Rev and Date in the bar on the home page and `/projects/` (Rev only on the 404 page), and `lastmod` in `sitemap.xml` for the pages that changed.
- **New page:** give it its own `canonical` and `og:` tags, and add it to `sitemap.xml`.
- **Screenshots:** the home page uses `itaudit-controls.webp` and `itaudit-finding.webp`; the project pages use `itaudit-controls.webp`, `rla-start.webp` and `standards-annex.webp`. All are 1600 × 1000 px.
- **No inline script or style:** the CSP in `_headers` blocks them. Put scripts and styles in their own files. The `application/ld+json` block on the home page is data for search engines, not code; the browser never runs it.

## Status page

`/status/` shows the data that [cloud-status-watch](https://github.com/xGRNx/cloud-status-watch) writes to `state/status.json`.

- The browser asks `/api/status` on this site. The Worker reads that one fixed file from GitHub, caches it for 2 minutes and sends it on. It takes no input and stores nothing, and GitHub never sees the visitor.
- Files in `public/` do not run the Worker. `/api/*` and unknown addresses do, and they count towards the Workers request limit.
- `_headers` does not apply to answers made by the Worker, so `worker/index.js` sets its own headers.
- If a source has not been read for too long, the page turns grey and says so. It never shows old data as "no incidents".
- The page accepts `schema` 1 only. If cloud-status-watch raises that number, update `public/status.js` first.
- Microsoft's "investigation suspended" items are listed separately and are not counted as open.
- Items marked `long_running` (no update for more than 7 days) are listed as "Ongoing" with an amber light, apart from new incidents.
- Each service has its own label colour (`.chip-*` in `style.css`). Red, green and amber are kept for status, and the indicator lights differ in shape as well as colour.

## Deploy

Connected to Cloudflare Workers through GitHub: every commit to `main` deploys automatically.

## Roadmap

- v1.0 — Landing page: hero, about, projects, links, EN/TH switch
- v2.0 — Projects section with per-project pages, light/dark theme, audit-document redesign
- v3.0 — New look (dark band with a working-paper sheet), xGRNx logo and project icons, Ref numbers, self-hosted fonts
- v3.1 — Logo described for search engines (alt text, PNG, structured data, sitemap) and link preview image
- v3.2 — standards-audit-helper (P-05) card and page, new About text
- v3.3 — Cloud status page (`/status/`) with data from cloud-status-watch, served through the site's own Worker
- v3.3.1 — Status page laid out again: the answer first, open incidents and history on the left, services with indicator lights on the right
- v3.3.2 — Status page: AWS incidents stay open until AWS closes them, long-running incidents listed as ongoing (needs cloud-status-watch v0.4.1)

## License

- **Code:** MIT (see [LICENSE](LICENSE))
- **xGRNx name, logo and project icons:** © 2026 xGRNx, all rights reserved. Not covered by MIT. See [TRADEMARKS.md](TRADEMARKS.md). If you fork this repository, please use your own name and logo.
- **Fonts in `public/fonts/`:** IBM Plex, SIL Open Font License 1.1 (see `OFL.txt` there)
