// صفحة المعرض مع وسوم OG/Twitter الديناميكية لروابط /gallery/post/:id
import fs from 'node:fs';
import path from 'node:path';
import { send, query, origin } from './_lib/http.js';
import { listPosts, normalizePost } from './_lib/gallery-store.js';

const LABELS = { general: 'مشروع عام', physics: 'مشروع فيزياء', chemistry: 'مشروع كيمياء', biology: 'مشروع أحياء', mathematics: 'مشروع رياضيات', computer: 'مشروع حاسوب وبرمجة', engineering: 'مشروع هندسة وروبوتات', environment: 'مشروع بيئة وطاقة' };
const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function loadHtml() {
  for (const p of [path.join(process.cwd(), 'gallery', 'index.html'), path.join(process.cwd(), '..', 'gallery', 'index.html')]) {
    try { return fs.readFileSync(p, 'utf-8'); } catch {}
  }
  return null;
}

export default async function handler(req, res) {
  const { id } = query(req);
  const org = origin(req);
  let html = loadHtml();
  if (!html) return send(res, 302, '', { Location: '/gallery/' });

  let post = null;
  try {
    const { posts } = await listPosts();
    const p = posts.find((x) => x.id === decodeURIComponent(id || ''));
    if (p) post = normalizePost(p, org);
  } catch {}

  const site = 'معرض منصة طالب | المعرض';
  let title = site, ogTitle = site, type = 'website';
  let desc = 'معرض منصة طالب — منصة عرض وتوثيق مشاريع الطلبة العلمية والهندسية. تطوير الأستاذ مصطفى رحيم فندي.';
  let canonical = `${org}/gallery/`, image = `${org}/gallery/assets/aistudio/logo_28bb74ab.jfif`;
  if (post) {
    const meta = [LABELS[post.projectType] || post.projectType, post.school, post.city].filter(Boolean).join(' · ');
    const names = post.students.map((s) => s.name).filter(Boolean).slice(0, 3).join('، ');
    desc = [post.summary, meta, names ? `الطلبة: ${names}` : ''].filter(Boolean).join(' | ').slice(0, 260);
    title = `${post.title} — ${site}`; ogTitle = post.title; type = 'article';
    canonical = `${org}/gallery/post/${encodeURIComponent(post.id)}`;
    image = `${org}/gallery/og-image/${encodeURIComponent(post.id)}.jpg`;
  }
  const ld = JSON.stringify(post
    ? { '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: desc, image, datePublished: post.publicationDate, author: post.students.map((s) => ({ '@type': 'Person', name: s.name })), publisher: { '@type': 'Organization', name: site }, url: canonical }
    : { '@context': 'https://schema.org', '@type': 'WebApplication', name: site, applicationCategory: 'EducationalApplication', operatingSystem: 'All', description: desc, url: canonical }
  ).replace(/</g, '\\u003c');

  const block = `<!-- SOCIAL_META_START -->
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${esc(canonical)}" />
    <meta property="og:site_name" content="${esc(site)}" />
    <meta property="og:locale" content="ar_AR" />
    <meta property="og:type" content="${type}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:title" content="${esc(ogTitle)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:alt" content="${esc(ogTitle)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(ogTitle)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    <script type="application/ld+json">${ld}</script>
    <!-- SOCIAL_META_END -->`;
  html = /<!-- SOCIAL_META_START -->[\s\S]*?<!-- SOCIAL_META_END -->/.test(html)
    ? html.replace(/<!-- SOCIAL_META_START -->[\s\S]*?<!-- SOCIAL_META_END -->/, () => block)
    : html.replace('</head>', () => `${block}\n</head>`);
  return send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });
}
