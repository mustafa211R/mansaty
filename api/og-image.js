// صورة المعاينة (Facebook/Telegram/WhatsApp) لمشروع في المعرض
import { send, query, origin } from './_lib/http.js';
import { listPosts, normalizePost } from './_lib/gallery-store.js';

export default async function handler(req, res) {
  const { id } = query(req);
  const clean = decodeURIComponent(id || '').replace(/\.jpe?g$/i, '');
  const org = origin(req);
  let url = '';
  try {
    const { posts } = await listPosts();
    const p = posts.find((x) => x.id === clean);
    if (p) {
      const n = normalizePost(p, org);
      url = n.projectImages[0] || n.students.find((s) => s.photoUrl)?.photoUrl || n.supervisors.find((s) => s.photoUrl)?.photoUrl || '';
    }
  } catch {}
  if (/^https?:\/\//i.test(url)) {
    try {
      const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TalibGalleryBot/1.0)' }, signal: AbortSignal.timeout(6000) });
      const ct = r.headers.get('content-type') || '';
      if (r.ok && ct.startsWith('image/')) {
        return send(res, 200, Buffer.from(await r.arrayBuffer()), { 'Content-Type': ct, 'Cache-Control': 'public, s-maxage=86400' });
      }
    } catch {}
  }
  return send(res, 302, '', { Location: '/gallery/assets/aistudio/logo_28bb74ab.jfif', 'Cache-Control': 'public, s-maxage=3600' });
}
