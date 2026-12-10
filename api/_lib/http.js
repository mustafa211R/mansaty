// أدوات مشتركة لدوال Vercel
export function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    res.end(body);
  } else {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  }
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

export function origin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'm-mns.vercel.app').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return `${proto}://${host}`;
}

export function bearer(req) {
  const h = req.headers.authorization;
  return h && h.startsWith('Bearer ') ? h.slice(7) : undefined;
}

// استدعاء Google Apps Script (يتبع تحويل 302 الخاص بـ Apps Script)
export async function callScript(url, { method = 'GET', body, timeoutMs = 20000 } = {}) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    headers: method === 'POST' ? { 'Content-Type': 'text/plain;charset=utf-8' } : undefined,
    body: method === 'POST' ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`script ${res.status}`);
  return res.json();
}

export function isScriptUrl(u) {
  try {
    const x = new URL(String(u || '').trim());
    return x.protocol === 'https:' && x.hostname === 'script.google.com' ? x.toString() : null;
  } catch {
    return null;
  }
}
