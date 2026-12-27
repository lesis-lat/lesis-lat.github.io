<p align="center">
  <p align="center"><b>www.lesis.lat</b></p>
  <p align="center">LESIS - Laboratory of Engineering Studies in Information Security</p>
  <p align="center">
    <a href="/LICENSE.md">
      <img src="https://img.shields.io/badge/license-MIT-blue.svg">
    </a>
     <a href="https://github.com/lesis-lat/lesis-lat.github.io/releases">
      <img src="https://img.shields.io/badge/version-1.0.0-blue.svg">
    </a>
  </p>
</p>

---

###  About LESIS

**LESIS** (Laboratory of Engineering Studies in Information Security) is an applied security research entity focused on:

-  **Vulnerability Research** - Detailed analysis of attack surfaces, architecture testing, reverse engineering and development of customized tools
-  **Research & Development** - Creating unique solutions for complex problems, development of static analysis tools, fuzzing and data mining
-  **Differentiated Approach** - Attacker perspective, research-driven thinking and tailored on-demand solutions

Visit [www.lesis.lat](https://www.lesis.lat) for more information.

---

### About This Repository

This repository contains the source code of the **LESIS official website** (www.lesis.lat), built with:

- **Jekyll** - Static site generator
- **HTML5 & CSS3** - Responsive structure and styling
- **JavaScript** - Interactivity and dynamic features
- **Performance** - Optimizations for Core Web Vitals and PageSpeed

### Running Locally

```bash
# Clone the repository
git clone https://github.com/lesis-lat/lesis-lat.github.io.git
cd lesis-lat.github.io

# Install dependencies (requires Ruby 4.0, Bundler and Node.js 26)
bundle install
npm ci --ignore-scripts

# Build the site into _site/, minified as in production
npm run build

# Serve it at http://127.0.0.1:4173
node tools/serve.ts
```

### Newsletter synchronization

The `/newsletter/` index is generated from `_data/newsletters.json`, while each full edition is generated in `_newsletters/`. To update them locally, create a Kit API v4 key and provide it only through the environment:

```bash
KIT_API_KEY="your-api-key" bundle exec ruby script/sync_newsletters.rb
```

The daily GitHub Actions workflow reads the same value from the `KIT_API_KEY` repository secret, commits the generated data and internal newsletter pages only when they change, and requests a new GitHub Pages build. Never commit the key or add it to Jekyll configuration or data files.

### Languages

The site is published in English at the root, Portuguese (Brazil) under `/pt/` and Spanish (Latin America) under `/es/`, as static pages with `hreflang` links between them. Each page is a complete HTML file per language, so a change has to be made in all three. The strings in `_data/i18n/` are used by the newsletter pages. Blog posts are listed in each language from the blog's feed; newsletter editions are published in English only. When copy changes, update the three files together:

```bash
ruby script/check_i18n.rb   # fails if a key, list item or {placeholder} is missing in a language
```

Strings in `_data/i18n/` are output as HTML, and `{placeholders}` in them are filled by the templates.

### Careers

Each open position is a page with `layout: job`, addressed by a numeric id that is never reused:

1. Pick an id: `shuf -i 1000000-9999999 -n1`.
2. Copy `careers/_example.md` to `careers/<id>.md`, `pt/careers/<id>.md` and `es/careers/<id>.md`, with permalinks `/careers/<id>/`, `/pt/careers/<id>/` and `/es/careers/<id>/`.
3. Fill in the front matter: `job_title`, `team`, `location`, `employment`, `summary` (shown on the listing), `order` (lowest first) and, optionally, `apply_url` for an external form. Without `apply_url`, the apply button writes to `careers_email` from `_config.yml`.

`/careers/` lists every job page in the reader's language. To close a position, set `published: false` or delete its files.

### Data files

- `_data/clients.yml`: organizations LESIS has reported vulnerabilities to, shown under the home hero. Most came through their own bug bounty or disclosure programs, so the band is not a client list. `name` is required; `logo` points to an SVG or transparent PNG (about 200px wide) in `assets/images/clients/`, with `width` and `height` from its viewBox.
- `_data/publications.yml`: the home page shows the first three entries, so reordering the file changes the selection. Fields: `title`, `description`, `topic`, `date`, `url` (the English post on blog.lesis.lat), and `pt`/`es` blocks with the same fields; English is used where they are missing.
- `_data/frontier_sources.yml`: source links for `/mythos/`, `/daybreak/` and `/frontier-models/`, shared by every language.

### Styles, scripts and build

- `src/styles/`: one Sass file per page layout, made of the partials in `src/styles/partials/`.
- `src/scripts/`: TypeScript. `site.ts` runs on every page, `edition.ts` on newsletter editions, `not-found.ts` on the 404 page.
- `tools/`: the build. It compiles Sass and TypeScript into `assets/css/` and `assets/scripts/` (not committed), runs Jekyll, then minifies the HTML, adds a content hash to CSS and JS links, and publishes the notice to AI agents as base64. The notice stays readable in the source.
- The Content Security Policy forbids inline scripts and styles. Use a class instead of `style=""` and a module instead of `<script>`.
- Images outside the first screen need `loading="lazy"`; product videos use `data-poster`.

The site is deployed by `.github/workflows/deploy.yml`, which needs **Settings > Pages > Source** set to **GitHub Actions**.

### Tests

```bash
npm run typecheck
npm test                 # unit tests (Vitest)
npm run test:mutation    # mutation tests (Stryker)
npm run test:e2e         # end-to-end tests (Playwright), after npm run build
```

Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of `npx playwright install chromium`.

---

### Contributing

Your contributions and suggestions are welcome!

- [Contribution Guidelines](./.github/CONTRIBUTING.md)
- [Report a Bug](https://github.com/lesis-lat/lesis-lat.github.io/issues)
- [Security Policy](./SECURITY.md)

---

### License

This work is licensed under [MIT License.](/LICENSE.md)
