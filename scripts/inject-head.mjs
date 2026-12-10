// يحقن أيقونة الموقع + manifest + تسجيل Service Worker في <head> كل صفحة HTML (idempotent).
// الاستخدام: node scripts/inject-head.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'apps', 'api', 'scripts', 'css', 'package', 'github', 'webfonts', 'fonts', 'icons']);
const SKIP_FILES = /^google[a-z0-9]+\.html$/i; // ملف التحقق من ملكية Google يجب أن يبقى كما هو

const BLOCK = `<!-- MNS-PWA:START -->
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  %THEME%<meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="طالب">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}</script>
  <!-- MNS-PWA:END -->`;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(path.join(dir, e.name)); }
    else if (e.name.endsWith('.html') && !SKIP_FILES.test(e.name)) yield path.join(dir, e.name);
  }
}

let changed = 0, total = 0;
const problems = [];
for (const file of walk(ROOT)) {
  total++;
  let html = fs.readFileSync(file, 'utf-8');
  const rel = path.relative(ROOT, file);
  if (!/<\/head>/i.test(html)) { problems.push(`${rel}: لا يوجد </head>`); continue; }

  // إزالة الحقن السابق وأي أيقونات قديمة (نسبية قد تنكسر في المجلدات الفرعية)
  html = html.replace(/\s*<!-- MNS-PWA:START -->[\s\S]*?<!-- MNS-PWA:END -->/g, '');
  html = html.replace(/[ \t]*<link\b[^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>\s*\n?/gi, '');
  html = html.replace(/[ \t]*<link\b[^>]*\bhref=["'][^"']*["'][^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>\s*\n?/gi, '');

  const hasTheme = /<meta[^>]+name=["']theme-color["']/i.test(html);
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  let block = BLOCK.replace('%THEME%', hasTheme ? '' : '<meta name="theme-color" content="#0b1f3a">\n  ');
  if (!hasViewport) block = block.replace('<!-- MNS-PWA:START -->', '<!-- MNS-PWA:START -->\n  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');

  const out = html.replace(/<\/head>/i, () => `  ${block}\n</head>`);
  if (out !== fs.readFileSync(file, 'utf-8')) { fs.writeFileSync(file, out); changed++; }
}
console.log(`inject-head: ${changed}/${total} صفحة حُدّثت`);
if (problems.length) console.log('تنبيهات:\n' + problems.join('\n'));
