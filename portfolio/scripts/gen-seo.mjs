// Writes robots.txt and sitemap.xml for the right site URL (runs before every build).
import { writeFileSync } from 'node:fs';

const FALLBACK = 'https://minhtrong67.github.io/my-portfolio/';
const raw = process.env.VITE_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : FALLBACK);
const site = raw.replace(/\/*$/, '/');
const out = (f) => new URL(`../public/${f}`, import.meta.url);

writeFileSync(out('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`);
writeFileSync(out('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
</urlset>
`);
console.log(`SEO files generated for ${site}`);
