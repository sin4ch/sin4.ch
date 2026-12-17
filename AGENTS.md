The site is plain HTML, CSS and JavaScript, with no build step. Edit the files by hand.

- Pages: `index.html` (Home), `projects.html`, `opensource.html`, `writing.html`, `speaking.html`, `gallery.html` and `experience.html`. Each is served without `.html`, at `/projects` and so on; `/projects/` is sent on to `/projects`. Links between pages use these addresses.
- Styles: `css/base.css` is shared by every page and holds the design tokens; each page adds its own file. Scripts: `js/tokens.js` reads the tokens, `js/site.js` runs on every page, and the others belong to one or a few pages.
- Lists: each entry is an `<li>` in its page's HTML. The filter (`js/filter.js`) reads data on the `<li>`: `data-stars` and `data-forks` on Projects, `data-tag` on Writing, and `data-role` and `data-favourite` (the order of favourites) on Speaking & Hosting. The star and fork counts are typed by hand: keep the numbers shown and the data in step.
- Gallery: each photo is in `gallery/`, named after its contents, so a changed photo gets a new name and is never served stale (see `_headers`). Each needs its width-to-height ratio (`--ratio`) and its size in `gallery.html`.
- Link previews: each page has its own 1200 by 630 image in `assets/og/`.
- When a page is added or renamed, update its head tags (title, description, canonical link and link previews), the menu on every page, `sitemap.xml` and, for a renamed one, `_redirects`.
- `_redirects` holds the short links (`/x`, `/linkedin` and so on) and old addresses. `email.html` serves `/email`. `404.html` fixes capital letters in an address, or else sends the visitor home.

Every push to `master` deploys the site to Cloudflare Workers through Workers Builds (Cloudflare's Git connection to this repo), which runs `wrangler deploy` with `wrangler.jsonc`. `.assetsignore` lists files that must not be published, and `_headers` sets caching. The site is served only at sin4.ch: www.sin4.ch sends visitors on to it (a redirect rule in Cloudflare), and the Worker's workers.dev and preview addresses are off.
