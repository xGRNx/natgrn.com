# natgrn.com

Personal site for **Nat · xGRNx** — https://natgrn.com

Plain HTML, CSS and a little JavaScript (for the EN/TH and light/dark switches). No framework, no build step, no tracking, no third-party requests.

## Structure

```
natgrn.com/
├── wrangler.jsonc          # Cloudflare Workers config (static assets only)
├── public/
│   ├── index.html          # Home
│   ├── projects/
│   │   ├── index.html      # Project list (Main / Planned / Other)
│   │   ├── sec-itaudit-form/index.html
│   │   ├── sec-rla-form/index.html
│   │   └── cloud-status-watch/index.html
│   ├── theme.js            # Loaded in <head>: applies saved theme/language before first paint
│   ├── main.js             # EN/TH and light/dark toggle buttons
│   ├── style.css           # Audit-document style, light/dark via CSS variables
│   ├── favicon.svg
│   ├── 404.html
│   └── _headers            # Security headers (CSP etc.)
├── README.md
└── LICENSE
```

## Editing

- **Text (both languages):** each page holds English and Thai side by side in the HTML, marked `lang="en"` and `lang="th"`. CSS shows one language based on `<html data-lang>`; there is no translation list in JavaScript.
- **Page title in Thai:** set `data-title-th` (and `data-title-en`) on the `<html>` tag.
- **Add a project card:** copy one `<li class="card">` in `public/projects/index.html`. Use `badge-active`, `badge-beta` or `badge-planned` for the status label.
- **Add a project page:** copy one folder under `public/projects/`, rename it, and edit its content.
- **New version of a project:** update the version on the card on the home page (if the project is featured there), the card on `/projects/`, and the project page — Version and Last updated in the key-facts table, and the Latest update section. Update Features too if something new was added.
- **No inline script or style:** the CSP in `_headers` blocks them. Put scripts and styles in their own files.

## Deploy

Connected to Cloudflare Workers through GitHub: every commit to `main` deploys automatically.

## Roadmap

- v1.0 — Landing page: hero, about, projects, links, EN/TH switch
- v2.0 — Projects section with per-project pages, light/dark theme, audit-document redesign
- Next — Project page for iso27001-internal-audit when development starts
- Idea — Status page for cloud-status-watch

## License

MIT
