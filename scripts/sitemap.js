// Writes sitemap.xml: each page's address, and the day its file last changed in Git (today if it
// has changes not yet committed). Run it after changing a page: bun scripts/sitemap.js
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const SITE = 'https://sin4.ch';
// Each page's file, and its address
const PAGES = [
  ['index.html', '/'],
  ['projects.html', '/projects'],
  ['opensource.html', '/opensource'],
  ['writing.html', '/writing'],
  ['speaking.html', '/speaking'],
  ['gallery.html', '/gallery'],
  ['experience.html', '/experience'],
];

const git = (...args) => Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString().trim();
const today = new Date().toISOString().slice(0, 10);
const changed = (file) => {
  if (git('status', '--porcelain', '--', file)) return today;
  return git('log', '-1', '--format=%cs', '--', file) || today;
};

const urls = PAGES.map(([file, path]) => `  <url>
    <loc>${SITE}${path}</loc>
    <lastmod>${changed(file)}</lastmod>
  </url>`);
await Bun.write(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`);
console.log(PAGES.map(([file]) => `${file}: ${changed(file)}`).join('\n'));
