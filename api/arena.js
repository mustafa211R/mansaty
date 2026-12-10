// واجهة ميدان الذكاء: /api/players/* و/api/leaderboard و/api/client-geo (تُوجَّه عبر vercel.json)
// مصدر البيانات: Google Sheets عبر Apps Script (متغير GOOGLE_SCRIPT_URL). لا تخزين محلي على Vercel.
import { send, query, readJson, callScript, isScriptUrl } from './_lib/http.js';

const ENV_SCRIPT = isScriptUrl(process.env.GOOGLE_SCRIPT_URL);

const COUNTRY = { IQ: 'العراق', SA: 'المملكة العربية السعودية', AE: 'الإمارات العربية المتحدة', EG: 'مصر', JO: 'الأردن', KW: 'الكويت', QA: 'قطر', BH: 'البحرين', OM: 'عُمان', LB: 'لبنان', SY: 'سوريا', PS: 'فلسطين', MA: 'المغرب', DZ: 'الجزائر', TN: 'تونس', LY: 'ليبيا', SD: 'السودان', YE: 'اليمن', TR: 'تركيا', DE: 'ألمانيا', GB: 'المملكة المتحدة', FR: 'فرنسا', US: 'الولايات المتحدة', CA: 'كندا', NL: 'هولندا', BE: 'بلجيكا' };
const TZ = { 'Asia/Baghdad': ['العراق', 'بغداد'], 'Asia/Riyadh': ['المملكة العربية السعودية', 'الرياض'], 'Asia/Dubai': ['الإمارات العربية المتحدة', 'دبي'], 'Africa/Cairo': ['مصر', 'القاهرة'], 'Asia/Amman': ['الأردن', 'عمّان'], 'Asia/Kuwait': ['الكويت', 'العاصمة'], 'Asia/Qatar': ['قطر', 'الدوحة'], 'Asia/Beirut': ['لبنان', 'بيروت'], 'Asia/Damascus': ['سوريا', 'دمشق'], 'Europe/Berlin': ['ألمانيا', 'برلين'], 'Europe/London': ['المملكة المتحدة', 'لندن'] };

const num = (v, min = 0, max = Infinity) => Math.min(max, Math.max(min, Number(v) || 0));

function normalize(raw) {
  return {
    uniqueId: String(raw.uniqueId || raw.id || '').toUpperCase(),
    name: String(raw.name || 'طالب'),
    age: Math.max(6, Math.min(100, Number(raw.age) || 12)),
    role: raw.role === 'teacher' ? 'teacher' : 'student',
    specialization: typeof raw.specialization === 'string' ? raw.specialization : '',
    ip: typeof raw.ip === 'string' ? raw.ip : '',
    country: typeof raw.country === 'string' && raw.country ? raw.country : 'غير محدد',
    region: typeof raw.region === 'string' && raw.region ? raw.region : 'المنطقة العامة',
    points: num(raw.points), bestScore: num(raw.bestScore), totalScore: num(raw.totalScore),
    progress: num(raw.progress, 0, 100), gamesPlayed: num(raw.gamesPlayed), gamesWon: num(raw.gamesWon),
    correctAnswers: num(raw.correctAnswers), questionsAnswered: num(raw.questionsAnswered),
    answeredQuestionIds: (Array.isArray(raw.answeredQuestionIds) ? raw.answeredQuestionIds : []).map(Number).filter(Number.isFinite),
    createdAt: String(raw.createdAt || new Date().toISOString()),
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}
const strip = ({ ip, ...rest }) => rest;

function clientIp(req) {
  const f = req.headers['x-forwarded-for'];
  const ip = (typeof f === 'string' && f ? f.split(',')[0] : req.headers['x-real-ip'] || req.socket?.remoteAddress || '').toString().trim();
  return ip.replace(/^::ffff:/, '');
}
function decodeHdr(v) { try { return decodeURIComponent(String(v || '')); } catch { return String(v || ''); } }

async function geo(req, tz) {
  const ip = clientIp(req);
  const cc = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  if (cc && cc !== 'XX' && cc !== 'ZZ') {
    const region = decodeHdr(req.headers['x-vercel-ip-city']) || decodeHdr(req.headers['x-vercel-ip-country-region']) || 'المنطقة الرئيسية';
    return { ip, country: COUNTRY[cc] || cc, region };
  }
  const t = TZ[tz];
  return t ? { ip, country: t[0], region: t[1] } : { ip, country: 'العراق', region: 'بغداد' };
}

async function remoteList(url) {
  if (!url) return [];
  try {
    const sep = url.includes('?') ? '&' : '?';
    const j = await callScript(`${url}${sep}action=leaderboard`);
    return (Array.isArray(j.players) ? j.players : []).filter((x) => x && typeof x === 'object').map(normalize).filter((p) => p.uniqueId && p.name);
  } catch { return []; }
}
async function forward(url, payload) {
  if (!url) return false;
  try { const j = await callScript(url, { method: 'POST', body: payload }); return j.ok !== false; } catch { return false; }
}

export default async function handler(req, res) {
  const q = query(req);
  const r = q.r || '';
  try {
    if (r === 'geo') {
      const g = await geo(req, q.tz);
      return send(res, 200, { country: g.country, region: g.region, timestamp: new Date().toISOString() });
    }

    if (r === 'register' && req.method === 'POST') {
      const b = await readJson(req);
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      const age = Number(b.age);
      const role = b.role === 'teacher' ? 'teacher' : 'student';
      const spec = role === 'teacher' && typeof b.specialization === 'string' ? b.specialization.trim() : '';
      if (name.length < 2 || name.length > 60) return send(res, 400, { error: 'يرجى إدخال اسم صحيح (من حرفين إلى 60 حرفاً).' });
      if (!Number.isFinite(age) || age < 6 || age > 100) return send(res, 400, { error: 'الحد الأدنى لعمر المشارك هو 6 سنوات.' });
      if (role === 'teacher' && !spec) return send(res, 400, { error: 'يرجى اختيار التخصص الدراسي للأستاذ.' });

      const target = isScriptUrl(b.scriptUrl) || ENV_SCRIPT;
      const existing = new Set((await remoteList(target)).map((p) => p.uniqueId));
      let uniqueId = '';
      for (let i = 0; i < 80 && !uniqueId; i++) {
        const c = `TLB-${Math.floor(100000 + Math.random() * 900000)}`;
        if (!existing.has(c)) uniqueId = c;
      }
      if (!uniqueId) uniqueId = `TLB-${Date.now().toString().slice(-6)}`;

      const g = await geo(req, typeof b.tz === 'string' ? b.tz : undefined);
      const now = new Date().toISOString();
      const player = normalize({ uniqueId, name, age: Math.floor(age), role, specialization: spec, ip: g.ip, country: g.country, region: g.region, createdAt: now, updatedAt: now });
      const syncedToSheet = await forward(target, { action: 'upsertPlayer', ...player });
      return send(res, 200, { player: strip(player), syncedToSheet });
    }

    if (r === 'sync' && req.method === 'POST') {
      const b = await readJson(req);
      const id = typeof b.uniqueId === 'string' ? b.uniqueId.trim().toUpperCase() : '';
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      if (!id || !name) return send(res, 400, { error: 'بيانات اللاعب غير مكتملة.' });
      const g = await geo(req, typeof b.tz === 'string' ? b.tz : undefined);
      const now = new Date().toISOString();
      const role = b.role === 'teacher' ? 'teacher' : 'student';
      const updated = normalize({
        ...b, uniqueId: id, name, role,
        specialization: role === 'teacher' && typeof b.specialization === 'string' ? b.specialization : '',
        ip: g.ip,
        country: b.country && b.country !== 'غير محدد' ? b.country : g.country,
        region: b.region && b.region !== 'المنطقة العامة' ? b.region : g.region,
        createdAt: b.createdAt || now, updatedAt: now,
      });
      const target = isScriptUrl(b.scriptUrl) || ENV_SCRIPT;
      const syncedToSheet = await forward(target, { action: 'upsertPlayer', ...updated });
      return send(res, 200, { player: strip(updated), syncedToSheet });
    }

    if (r === 'player') {
      const id = decodeURIComponent(q.id || '').trim().toUpperCase();
      if (!id) return send(res, 400, { error: 'المعرّف مطلوب.' });
      const target = isScriptUrl(q.scriptUrl) || ENV_SCRIPT;
      const found = (await remoteList(target)).find((p) => p.uniqueId === id);
      return found ? send(res, 200, { player: strip(found) }) : send(res, 404, { error: 'لم يتم العثور على حساب بهذا المعرّف الفريد.' });
    }

    if (r === 'leaderboard') {
      const target = isScriptUrl(q.scriptUrl) || ENV_SCRIPT;
      const list = await remoteList(target);
      list.sort((a, b) => b.bestScore - a.bestScore || b.totalScore - a.totalScore || b.correctAnswers - a.correctAnswers || new Date(a.createdAt) - new Date(b.createdAt));
      return send(res, 200, { leaderboard: list.map(strip), source: list.length ? 'google_sheet_and_local' : 'local' });
    }
    return send(res, 404, { error: 'المسار غير موجود' });
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : 'خطأ في الخادم' });
  }
}
