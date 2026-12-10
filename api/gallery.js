// واجهة المعرض: تجمع كل مسارات /api/posts و/api/auth و/api/archive (تُوجَّه عبر vercel.json)
import crypto from 'node:crypto';
import { send, query, readJson, origin, bearer, callScript } from './_lib/http.js';
import * as S from './_lib/gallery-store.js';

const NOT_FOUND = { error: 'المشروع غير موجود' };

export default async function handler(req, res) {
  const q = query(req);
  const r = q.r || '';
  const id = q.id ? decodeURIComponent(q.id) : '';
  const org = origin(req);
  try {
    // ---- المصادقة ----
    if (r === 'auth-verify' && req.method === 'POST') {
      const { codeHash, code } = await readJson(req);
      if (!S.verifyCode(codeHash, code)) return send(res, 403, { ok: false, error: 'رمز التحقق غير صحيح' });
      return send(res, 200, { ok: true, token: S.signToken() });
    }
    if (r === 'auth-session') return send(res, 200, { authenticated: Boolean(S.parseToken(bearer(req))) });

    // ---- قائمة المشاريع / نشر مشروع ----
    if (r === 'posts') {
      if (req.method === 'GET') {
        const { posts } = await S.listPosts();
        return send(res, 200, { posts: posts.map((p) => S.normalizePost(p, org)) });
      }
      if (req.method === 'POST') return publish(req, res, org);
    }

    if (r === 'post') {
      if (req.method === 'GET') {
        const { posts } = await S.listPosts();
        const p = posts.find((x) => x.id === id);
        return p ? send(res, 200, { post: S.normalizePost(p, org) }) : send(res, 404, NOT_FOUND);
      }
      if (req.method === 'DELETE') {
        if (!S.parseToken(bearer(req))) return send(res, 401, { error: 'رمز التحقق مطلوب' });
        const { posts } = await S.listPosts({ fresh: true });
        if (!posts.some((p) => p.id === id)) return send(res, 404, NOT_FOUND);
        await callScript(S.ARCHIVE_URL, { method: 'POST', body: { action: 'delete', postId: id } });
        S.dropCache(id);
        return send(res, 200, { ok: true });
      }
    }

    if (r === 'view' && req.method === 'POST') {
      const { posts } = await S.listPosts();
      const cur = posts.find((p) => p.id === id);
      if (!cur) return send(res, 404, NOT_FOUND);
      const views = Number(cur.views || 0) + 1;
      S.patchCache(id, (p) => ({ ...p, views }));
      if (S.configured()) {
        // نتحقق من النتيجة قبل إنهاء الدالة (Vercel يوقف العمل بعد الرد)
        await callScript(S.ARCHIVE_URL, { method: 'POST', body: { action: 'view', postId: id, views, viewDelta: 1 } }).catch(() => {});
      }
      return send(res, 200, { post: S.normalizePost({ ...cur, views }, org) });
    }

    if (r === 'react' && req.method === 'POST') {
      const body = await readJson(req);
      const likeDelta = Number.isFinite(Number(body.likeDelta)) ? Number(body.likeDelta) : 0;
      const dislikeDelta = Number.isFinite(Number(body.dislikeDelta)) ? Number(body.dislikeDelta) : 0;
      const { posts } = await S.listPosts();
      const cur = posts.find((p) => p.id === id);
      if (!cur) return send(res, 404, NOT_FOUND);
      const likes = Math.max(0, Number(cur.likes || 0) + likeDelta);
      const dislikes = Math.max(0, Number(cur.dislikes || 0) + dislikeDelta);
      S.patchCache(id, (p) => ({ ...p, likes, dislikes }));
      await callScript(S.ARCHIVE_URL, { method: 'POST', body: { action: 'react', postId: id, likes, dislikes, likeDelta, dislikeDelta } }).catch(() => {});
      return send(res, 200, { post: S.normalizePost({ ...cur, likes, dislikes }, org) });
    }

    // ---- حالة الأرشيف ومزامنته (للمالك) ----
    if (r === 'archive-status') {
      if (!S.parseToken(bearer(req))) return send(res, 401, { error: 'رمز التحقق مطلوب' });
      if (!S.configured()) return send(res, 200, { ready: true, remoteConnected: false, lastSyncedAt: S.lastSyncedAt() });
      try {
        const u = new URL(S.ARCHIVE_URL); u.searchParams.set('action', 'ping');
        const j = await callScript(u.toString());
        return send(res, 200, { ready: true, remoteConnected: Boolean(j.ok), lastSyncedAt: S.lastSyncedAt(), rows: j.rows });
      } catch {
        return send(res, 200, { ready: true, remoteConnected: false, lastSyncedAt: S.lastSyncedAt() });
      }
    }
    if (r === 'archive-sync' && req.method === 'POST') {
      if (!S.parseToken(bearer(req))) return send(res, 401, { error: 'رمز التحقق مطلوب' });
      if (!S.configured()) return send(res, 200, { ok: true, count: 0, posts: [] });
      try {
        const { posts } = await S.listPosts({ fresh: true });
        const out = posts.map((p) => S.normalizePost(p, org));
        return send(res, 200, { ok: true, count: out.length, posts: out });
      } catch {
        return send(res, 502, { ok: false, error: 'تعذر تحديث الأرشيف السحابي' });
      }
    }

    return send(res, 404, { error: 'المسار غير موجود' });
  } catch (err) {
    return send(res, 500, { error: err instanceof Error ? err.message : 'خطأ في الخادم' });
  }
}

async function publish(req, res, org) {
  const body = await readJson(req);
  const token = S.parseToken(bearer(req));
  if (!S.verifyCode(body.verificationCodeHash, body.verificationCode) && !token) {
    return send(res, 403, { error: 'رمز التحقق مطلوب أو غير صحيح لتأكيد النشر' });
  }
  const title = String(body.title || '').trim();
  const projectType = String(body.projectType || 'general').trim();
  const school = String(body.school || '').trim();
  const summary = String(body.summary || '').trim();
  const city = String(body.city || '').trim();
  const details = String(body.details || '').trim();
  const publicationDate = String(body.publicationDate || new Date().toISOString().slice(0, 10));
  if (!title || !school || !summary || !city || !details) return send(res, 400, { error: 'يرجى إكمال جميع الحقول المطلوبة' });
  if (!S.configured()) {
    return send(res, 503, { error: 'الأرشيف السحابي غير مُهيّأ: أضف GOOGLE_APPS_SCRIPT_URL في إعدادات Vercel' });
  }
  if (token) S.consume(token.nonce);

  const id = String(body.id || '').trim() || `TPG-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const students = (Array.isArray(body.students) ? body.students : []).map((s, i) => ({
    id: s.id || `st-${Date.now()}-${i}`, name: String(s.name || '').trim(), description: String(s.description || '').trim(), photoUrl: String(s.photoUrl || ''),
  }));
  const supervisors = (Array.isArray(body.supervisors) ? body.supervisors : []).map((s, i) => ({
    id: s.id || `sup-${Date.now()}-${i}`, name: String(s.name || '').trim(), specialization: String(s.specialization || '').trim(), photoUrl: String(s.photoUrl || ''),
  }));
  const projectImages = (Array.isArray(body.projectImages) ? body.projectImages : []).filter(Boolean).slice(0, 2);

  const post = {
    id, title, projectType, school, summary, publicationDate, city, students, supervisors, details, projectImages,
    likes: 0, dislikes: 0, views: 0, postUrl: `${org}/gallery/post/${encodeURIComponent(id)}`, createdAt: new Date().toISOString(),
  };
  let remote;
  try {
    remote = await callScript(S.ARCHIVE_URL, { method: 'POST', body: { action: 'publish', post }, timeoutMs: 55000 });
  } catch {
    return send(res, 502, { error: 'تعذر الاتصال بالأرشيف السحابي، حاول مرة أخرى' });
  }
  if (!remote.ok || !remote.post) return send(res, 502, { error: remote.error || 'رفض الأرشيف السحابي النشر' });

  const saved = S.normalizePost({ ...post, ...remote.post }, org);
  S.pushCache(saved);
  return send(res, 201, { post: saved, archived: true });
}
