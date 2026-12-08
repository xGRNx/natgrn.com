# natgrn.com

Personal landing page for **Nat Green (xGRNx)** — https://natgrn.com

Plain HTML, CSS and a little JavaScript (for the EN/TH switch). No framework, no build step, no tracking, no third-party requests.

## Structure

```
natgrn.com/
├── wrangler.jsonc      # Cloudflare Workers config (static assets only)
├── public/
│   ├── index.html      # The page (English text is the default)
│   ├── main.js         # EN/TH language switch (Thai text lives here)
│   ├── style.css       # Dark minimal theme
│   ├── favicon.svg
│   ├── 404.html
│   └── _headers        # Security headers (CSP etc.)
├── README.md
└── LICENSE
```

## Editing

- **English text:** edit `public/index.html`.
- **Thai text:** edit the `TH` list in `public/main.js`. Each Thai entry matches an element in `index.html` with the same `data-i18n` key.
- **Add a project:** copy one `<li>` card in the Projects section of `index.html`. If it needs a Thai description, give its `<p>` a new `data-i18n` key and add the same key to `TH` in `main.js`.

## Deploy

Connected to Cloudflare Workers through GitHub: every commit to `main` deploys automatically.

## Roadmap

- v1.0 — Landing page: hero, about, projects, links, EN/TH switch
- Next — Subdomains for projects (e.g. a status page for cloud-status-watch)

## License

MIT
