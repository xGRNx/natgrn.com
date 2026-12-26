# natgrn.com

Personal site for **xGRNx** — https://natgrn.com

Plain HTML, CSS and a little JavaScript (for the EN/TH and light/dark switches). No framework, no build step, no tracking, no third-party requests.

## Structure

```
natgrn.com/
├── wrangler.jsonc          # Cloudflare Workers config (static assets only)
├── public/
│   ├── index.html          # Home
│   ├── projects/
│   │   ├── index.html      # Project list (Main / Other)
│   │   ├── sec-itaudit-form/index.html
│   │   ├── sec-rla-form/index.html
│   │   ├── standards-audit-helper/index.html
│   │   └── cloud-status-watch/index.html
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
- **New version of this site:** update `Rev` in the footer of all 7 pages, Rev and Date in the bar on the home page and `/projects/` (Rev only on the 404 page), and `lastmod` in `sitemap.xml` for the pages that changed.
- **New page:** give it its own `canonical` and `og:` tags, and add it to `sitemap.xml`.
- **Screenshots:** the home page uses `itaudit-controls.webp` and `itaudit-finding.webp`; the project pages use `itaudit-controls.webp`, `rla-start.webp` and `standards-annex.webp`. All are 1600 × 1000 px.
- **No inline script or style:** the CSP in `_headers` blocks them. Put scripts and styles in their own files. The `application/ld+json` block on the home page is data for search engines, not code; the browser never runs it.

## Deploy

Connected to Cloudflare Workers through GitHub: every commit to `main` deploys automatically.

## Roadmap

- v1.0 — Landing page: hero, about, projects, links, EN/TH switch
- v2.0 — Projects section with per-project pages, light/dark theme, audit-document redesign
- v3.0 — New look (dark band with a working-paper sheet), xGRNx logo and project icons, Ref numbers, self-hosted fonts
- v3.1 — Logo described for search engines (alt text, PNG, structured data, sitemap) and link preview image
- v3.2 — standards-audit-helper (P-05) card and page, new About text
- Idea — Status page for cloud-status-watch

## License

- **Code:** MIT (see [LICENSE](LICENSE))
- **xGRNx name, logo and project icons:** © 2026 xGRNx, all rights reserved. Not covered by MIT. See [TRADEMARKS.md](TRADEMARKS.md). If you fork this repository, please use your own name and logo.
- **Fonts in `public/fonts/`:** IBM Plex, SIL Open Font License 1.1 (see `OFL.txt` there)
