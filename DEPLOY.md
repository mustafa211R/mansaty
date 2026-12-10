# دمج المختبر وميدان الذكاء والمعرض في منصة طالب

## الروابط بعد النشر
| القسم | الرابط |
|---|---|
| المختبر | `/lab/` |
| ميدان الذكاء | `/arena/` |
| المعرض | `/gallery/` (وكل مشروع: `/gallery/post/<ID>`) |
| خريطة الموقع | `/sitemap.xml` + `/sitemap-gallery.xml` (مشاريع المعرض تلقائياً) |

## 1) متغيرات البيئة في Vercel (Project → Settings → Environment Variables)
| المتغير | الاستخدام |
|---|---|
| `GOOGLE_APPS_SCRIPT_URL` | رابط Web App الخاص بالمعرض (`apps/gallery/code.gs`) — **مطلوب** لعرض/نشر المشاريع |
| `GOOGLE_SCRIPT_URL` | رابط Web App الخاص بميدان الذكاء (`apps/arena/google-apps-script/Code.gs`) — **مطلوب** لحفظ اللاعبين ولوحة المتصدرين |
| `OWNER_SESSION_SECRET` | (موصى به) نص عشوائي طويل لتوقيع جلسة مالك المعرض |
| `OWNER_CODE_SHA256` | (اختياري) SHA-256 لرمز المالك الجديد بدل القيمة القديمة |

بعد الإضافة اعمل Redeploy.

## 2) تحديث سكربتي Google Apps Script (مهم)
انسخ الملفين المحدَّثين فوق القديمين ثم Deploy → Manage deployments → Edit → New version:
- المعرض: `apps/gallery/code.gs` (تحديث الإعجابات والمشاهدات صار ذرّياً بقفل، ومتوافق مع القديم)
- الميدان: `apps/arena/google-apps-script/Code.gs` (عمود جديد `answeredQuestionIds` يُضاف تلقائياً للجدول القديم)

## 3) إعادة بناء التطبيقات بعد أي تعديل في المصدر
```
cd apps && npm install && npm run build   # يكتب إلى lab/ arena/ gallery/
cd .. && npm run site                      # أيقونات + sitemap
```
المخرجات المبنية مرفوعة في المستودع، فلا يحتاج Vercel لأي أمر بناء.

## 4) sitemap
`node scripts/build-sitemap.mjs` يعيد توليد `sitemap.xml` من كل صفحات HTML (يستثني صفحات الشهادات والصفحات ذات noindex والصفحات المعتمدة على معاملات).

## ملاحظات
- المختبر لا يرسل بيانات إلى API؛ تقدّم الطالب يُحفظ في المتصفح (localStorage) كما كان.
- الملفات القديمة غير المستخدمة (نماذج HTML التجريبية) نُقلت إلى `apps/*/archive/`.
- خادم Express القديم استُبدل بدوال `api/gallery.js` و`api/arena.js`؛ لا يوجد تخزين محلي على Vercel، فمصدر البيانات هو Google Sheets.
