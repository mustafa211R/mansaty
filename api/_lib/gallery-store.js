import crypto from 'node:crypto';
import { callScript, isScriptUrl } from './http.js';

// رابط Google Apps Script الخاص بالمعرض (متغير بيئة في Vercel)
export const ARCHIVE_URL = isScriptUrl(process.env.GOOGLE_APPS_SCRIPT_URL);
export const configured = () => Boolean(ARCHIVE_URL);

// SHA-256 لرمز المالك. يمكن تغييره بمتغير OWNER_CODE_SHA256.
const OWNER_CODE_SHA256 = (process.env.OWNER_CODE_SHA256 ||
  'cd2b0bf6d6904d5f0dc99de6622072355e3d5a578c99e53c4dd4af41ec03de46').toLowerCase();

// مفتاح توقيع جلسة المالك: متغير OWNER_SESSION_SECRET، وإلا يُشتق من رابط السكربت (سري)
const SESSION_SECRET =
  process.env.OWNER_SESSION_SECRET ||
  crypto.createHash('sha256').update(`${OWNER_CODE_SHA256}:${ARCHIVE_URL || 'no-archive'}:talib-gallery-session`).digest('hex');

const consumed = new Set();

export function verifyCode(codeHash, code) {
  let cand = '';
  if (typeof codeHash === 'string' && /^[a-f0-9]{64}$/i.test(codeHash.trim())) cand = codeHash.trim().toLowerCase();
  else if (typeof code === 'string') {
    const t = code.trim();
    cand = /^[a-f0-9]{64}$/i.test(t) ? t.toLowerCase() : crypto.createHash('sha256').update(t).digest('hex');
  }
  if (!cand) return false;
  const a = Buffer.from(cand), b = Buffer.from(OWNER_CODE_SHA256);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signToken() {
  const payload = Buffer.from(JSON.stringify({ role: 'owner', nonce: crypto.randomBytes(8).toString('hex'), exp: Date.now() + 2 * 3600 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function parseToken(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const exp = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sb = Buffer.from(sig), eb = Buffer.from(exp);
  if (sb.length !== eb.length || !crypto.timingSafeEqual(sb, eb)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (p.role === 'owner' && typeof p.exp === 'number' && p.exp > Date.now() && !consumed.has(p.nonce)) return { nonce: p.nonce };
  } catch {}
  return null;
}
export const consume = (nonce) => consumed.add(nonce);

// ---- تنسيق المنشورات ----
export function normalizeImageUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return '';
  const f = url.match(/drive\.google\.com\/file\/d\/([^/?]+)/i);
  if (f) return `https://lh3.googleusercontent.com/d/${f[1]}`;
  const o = url.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([^&]+)/i);
  if (o) return `https://lh3.googleusercontent.com/d/${o[1]}`;
  return url;
}

export function normalizePost(post, origin) {
  const students = Array.isArray(post.students) ? post.students.map((s) => ({ ...s, photoUrl: normalizeImageUrl(s.photoUrl) })) : [];
  const supervisors = Array.isArray(post.supervisors) ? post.supervisors.map((s) => ({ ...s, photoUrl: normalizeImageUrl(s.photoUrl) })) : [];
  let imgs = post.projectImages;
  if (typeof imgs === 'string') { try { imgs = JSON.parse(imgs); } catch { imgs = []; } }
  return {
    ...post,
    projectType: post.projectType || 'general',
    school: post.school || '',
    students, studentsCount: students.length,
    supervisors, supervisorsCount: supervisors.length,
    projectImages: (Array.isArray(imgs) ? imgs : []).map(normalizeImageUrl).filter(Boolean).slice(0, 2),
    views: Number(post.views || 0), likes: Number(post.likes || 0), dislikes: Number(post.dislikes || 0),
    postUrl: `${origin}/gallery/post/${encodeURIComponent(post.id)}`,
  };
}

// ---- ذاكرة مؤقتة قصيرة لتخفيف الضغط على Apps Script ----
let cache = { at: 0, posts: null, syncedAt: undefined };
const TTL = 30_000;

export async function listPosts({ fresh = false } = {}) {
  if (!configured()) return { posts: [], remote: false };
  if (!fresh && cache.posts && Date.now() - cache.at < TTL) return { posts: cache.posts, remote: true };
  try {
    const u = new URL(ARCHIVE_URL); u.searchParams.set('action', 'list');
    const data = await callScript(u.toString());
    if (!data.ok || !Array.isArray(data.posts)) throw new Error('bad list');
    cache = { at: Date.now(), posts: data.posts, syncedAt: new Date().toISOString() };
    return { posts: cache.posts, remote: true };
  } catch (e) {
    if (cache.posts) return { posts: cache.posts, remote: true, stale: true };
    throw e;
  }
}
export const lastSyncedAt = () => cache.syncedAt;
export function patchCache(id, fn) {
  if (!cache.posts) return;
  cache.posts = cache.posts.map((p) => (p.id === id ? fn(p) : p));
}
export function dropCache(id) {
  if (cache.posts) cache.posts = cache.posts.filter((p) => p.id !== id);
}
export function pushCache(post) {
  if (cache.posts) cache.posts = [post, ...cache.posts.filter((p) => p.id !== post.id)];
}
export const bust = () => { cache.at = 0; };
