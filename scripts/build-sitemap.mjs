// يولّد sitemap.xml من كل صفحات HTML القابلة للفهرسة + مسارات التطبيقات المدمجة.
// الاستخدام: node scripts/build-sitemap.mjs   (شغّله بعد إضافة أي صفحة جديدة)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = 'https://m-mns.vercel.app';
const SKIP_DIRS = new Set(['.git', 'node_modules', 'apps', 'api', 'scripts', 'css', 'package', 'github', 'webfonts', 'fonts', 'icons', 'lab', 'arena', 'gallery']);
// صفحات تتطلب معاملات أو هي جزء من مسار شهادة/اختبار خاص، أو ملفات تحقق
const EXCLUDE = [/^google[a-z0-9]+\.html$/i, /^offline\.html$/, /(^|\/)certificate(s|_view)?\.html$/, /(^|\/)reader\.html$/, /(^|\/)watch\.html$/, /^messing\/teachers\/files\//];

// الصفحات المدمجة (تطبيقات React بمسار واحد لكل تطبيق)
const APPS = [
  { loc: '/lab/', changefreq: 'monthly', priority: '0.9' },
  { loc: '/arena/', changefreq: 'weekly', priority: '0.9' },
  { loc: '/gallery/', changefreq: 'weekly', priority: '0.9' },
];

const PRIORITY = { 'index.html': ['1.0', 'weekly'], 'dashbord.html': ['0.9', 'weekly'], 'about.html': ['0.7', 'yearly'], 'physics.html': ['0.7', 'monthly'] };

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(path.join(dir, e.name)); }
    else if (e.name.endsWith('.html')) yield path.join(dir, e.name);
  }
}
function lastmod(file) {
  try {
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { cwd: ROOT, encoding: 'utf-8' }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  } catch {}
  return fs.statSync(file).mtime.toISOString().slice(0, 10);
}

const today = new Date().toISOString().slice(0, 10);
const entries = [];
for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (EXCLUDE.some((r) => r.test(rel))) continue;
  const html = fs.readFileSync(file, 'utf-8');
  if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) continue;
  const [priority, changefreq] = PRIORITY[rel] || (rel.endsWith('list.html') || rel.endsWith('home.html') ? ['0.8', 'weekly'] : ['0.6', 'monthly']);
  entries.push({ loc: rel === 'index.html' ? '/' : `/${rel}`, lastmod: lastmod(file), changefreq, priority });
}
for (const a of APPS) entries.push({ ...a, lastmod: today });

entries.sort((a, b) => Number(b.priority) - Number(a.priority) || a.loc.localeCompare(b.loc));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url>\n    <loc>${BASE}${e.loc.replace(/&/g, '&amp;')}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);

fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /api/
Disallow: /course/certificates.html
Disallow: /course/certificate.html
Disallow: /course/certificate_view.html
Disallow: /offline.html

Sitemap: ${BASE}/sitemap.xml
Sitemap: ${BASE}/sitemap-gallery.xml
`);
console.log(`sitemap.xml: ${entries.length} رابط (+ مشاريع المعرض ديناميكياً في /sitemap-gallery.xml)`);
