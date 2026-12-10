// خريطة موقع ديناميكية لمشاريع المعرض
import { send, origin } from './_lib/http.js';
import { listPosts } from './_lib/gallery-store.js';

export default async function handler(req, res) {
  const org = origin(req);
  let posts = [];
  try { posts = (await listPosts()).posts; } catch {}
  const urls = posts.map((p) => {
    const d = String(p.publicationDate || p.createdAt || '').slice(0, 10);
    return `  <url><loc>${org}/gallery/post/${encodeURIComponent(p.id)}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(d) ? `<lastmod>${d}</lastmod>` : ''}<changefreq>monthly</changefreq><priority>0.6</priority></url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return send(res, 200, xml, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' });
}
