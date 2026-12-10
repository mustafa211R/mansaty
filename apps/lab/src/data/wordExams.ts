export interface WordPageSettings {
  orientation: 'portrait' | 'landscape';
  margin: 'normal' | 'narrow' | 'moderate' | 'wide';
  size: 'A4' | 'A5' | 'Letter';
  columns: 1 | 2 | 3;
  name: string;
}

export interface WordExamCriterion {
  t: string;
  pts: number;
  hint: string;
  check: (editor: HTMLElement, settings: WordPageSettings) => boolean;
}

export interface WordExamTask {
  id: string;
  title: string;
  goal: string;
  start: string;
  crit: WordExamCriterion[];
}

export interface WordExam {
  id: string;
  icon: string;
  title: string;
  desc: string;
  tasks: WordExamTask[];
}

export interface WordExamConfig {
  name: string;
  timer: boolean;
  scope: 'task' | 'exam';
  taskMin: number;
  examMin: number;
  live: boolean;
}

export type WordProgressMap = Record<
  string,
  Record<string, { best: number; last: number; date: number }>
>;

export interface WordHistoryItem {
  type: 'task' | 'exam';
  name: string;
  exam: string;
  task: string;
  score: number;
  date: number;
  used: number;
}

export const WORD_SIZES: Record<'A4' | 'A5' | 'Letter', [number, number]> = {
  A4: [794, 1123],
  A5: [559, 794],
  Letter: [816, 1056],
};

export const WORD_MARGINS: Record<'normal' | 'narrow' | 'moderate' | 'wide', string> = {
  normal: '96px',
  narrow: '48px',
  moderate: '96px 72px',
  wide: '96px 192px',
};

export const WORD_MARGIN_NAMES: Record<'normal' | 'narrow' | 'moderate' | 'wide', string> = {
  normal: 'عادي',
  narrow: 'ضيق',
  moderate: 'متوسط',
  wide: 'عريض',
};

export const WORD_FONTS = [
  'IBM Plex Sans Arabic',
  'Segoe UI',
  'Arial',
  'Tahoma',
  'Calibri',
  'Times New Roman',
  'Traditional Arabic',
  'Simplified Arabic',
  'Verdana',
  'Georgia',
  'Courier New',
  'Impact',
];

export const WORD_FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];

export const WORD_LINE_SPACINGS = ['1.0', '1.15', '1.5', '2.0', '2.5', '3.0'];

export const WORD_SYMBOLS = [
  '©', '®', '™', '€', '£', '¥', '§', '¶', '°', '±',
  '×', '÷', '≈', '≠', '≤', '≥', '∞', '√', '∑', 'π',
  'Ω', 'α', 'β', 'γ', 'δ', 'µ', '←', '→', '↑', '↓',
  '↔', '✓', '✗', '★', '☆', '♥', '☺', '✉', '☎', '«',
  '»', '؟', '،', '؛', '½', '¼', '¾', '²', '³', '‰',
];

export const WORD_COLORS: string[] = (() => {
  const hsl2hex = (h: number, s: number, l: number) => {
    const ss = s / 100;
    const ll = l / 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = ss * Math.min(ll, 1 - ll);
    const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const x = (v: number) => Math.round(255 * v).toString(16).padStart(2, '0');
    return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
  };
  const arr = [
    '#000000', '#434343', '#666666', '#888888', '#aaaaaa',
    '#cccccc', '#dddddd', '#eeeeee', '#f6f6f6', '#ffffff',
  ];
  [85, 70, 55, 40, 25].forEach((l) =>
    [0, 30, 50, 90, 150, 180, 210, 240, 270, 320].forEach((h) => arr.push(hsl2hex(h, 78, l))),
  );
  return arr;
})();

export const SAMPLE_WORD_IMG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#2b579a'/><stop offset='1' stop-color='#6fa8dc'/></linearGradient></defs><rect width='320' height='200' fill='url(#g)'/><circle cx='240' cy='60' r='28' fill='#ffd966'/><path d='M0 200 L110 90 L190 160 L240 120 L320 200Z' fill='#1e3f73' opacity='.85'/></svg>",
  );

export function sanitizeWordHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc
    .querySelectorAll('script,iframe,object,embed,link,meta,style,base,form')
    .forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (/^on/i.test(attr.name) || /^\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
}

const isBlack = (c: string) =>
  /^(black|#000(000)?|rgb\(\s*0,\s*0,\s*0\s*\)|rgb\(\s*17,\s*24,\s*39\s*\))$/i.test(c.trim());

const allElements = (root: HTMLElement): HTMLElement[] => [
  root,
  ...Array.from(root.querySelectorAll<HTMLElement>('*')),
];

const hasFormat = (root: HTMLElement, sel: string, styleRe: RegExp) =>
  Boolean(
    root.querySelector(sel) ||
      allElements(root).some((el) => styleRe.test(el.getAttribute('style') || '')),
  );

const SYM_RE = /[©®™€£¥§°±×÷≈≠≤≥∞√∑πΩ←→↑↓↔★✓✗♥☺]/;

export const WordCheck = {
  words: (editor: HTMLElement) =>
    (editor.innerText || '').trim().split(/\s+/).filter(Boolean).length,
  bold: (editor: HTMLElement) =>
    hasFormat(editor, 'b,strong', /font-weight:\s*(bold|[6-9]00)/i),
  italic: (editor: HTMLElement) => hasFormat(editor, 'i,em', /font-style:\s*italic/i),
  underline: (editor: HTMLElement) => hasFormat(editor, 'u', /underline/i),
  strike: (editor: HTMLElement) => hasFormat(editor, 's,strike,del', /line-through/i),
  color: (editor: HTMLElement) =>
    allElements(editor).some((el) => Boolean(el.style?.color) && !isBlack(el.style.color)) ||
    Boolean(editor.querySelector('font[color]')),
  family: (editor: HTMLElement) =>
    hasFormat(editor, 'font[face]', /font-family/i),
  sizeAtLeast: (editor: HTMLElement, pt: number) =>
    Array.from(editor.querySelectorAll<HTMLElement>('[style*="font-size"], font[size]')).some(
      (el) => {
        const raw = el.style.fontSize;
        if (/pt$/i.test(raw)) return parseFloat(raw) >= pt;
        if (/px$/i.test(raw)) return parseFloat(raw) * 0.75 >= pt - 0.5;
        if (el.tagName === 'FONT') return true;
        return parseFloat(getComputedStyle(el).fontSize) * 0.75 >= pt - 0.5;
      },
    ),
  align: (el: Element | null | undefined, target: 'left' | 'center' | 'right' | 'justify') => {
    if (!el || !(el instanceof HTMLElement)) return false;
    if (el.style.textAlign === target || el.getAttribute('align') === target) return true;
    return getComputedStyle(el).textAlign === target;
  },
  bg: (editor: HTMLElement) =>
    allElements(editor).some(
      (el) =>
        el !== editor &&
        Boolean(el.style?.backgroundColor) &&
        !/^(transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\))$/i.test(el.style.backgroundColor),
    ),
  table: (editor: HTMLElement, rows: number, cols: number) => {
    const t = editor.querySelector('table');
    if (!t || t.rows.length < rows) return false;
    return Math.max(...Array.from(t.rows).map((r) => r.cells.length)) >= cols;
  },
  indent: (editor: HTMLElement) =>
    Boolean(editor.querySelector('blockquote')) ||
    Array.from(editor.querySelectorAll<HTMLElement>('p,li,blockquote,h1,h2,h3,h4,h5,h6')).some(
      (el) => {
        const cs = getComputedStyle(el);
        return (
          parseFloat(cs.paddingInlineStart) > 8 ||
          parseFloat(cs.paddingInlineEnd) > 8 ||
          parseFloat(cs.paddingRight) > 8 ||
          parseFloat(cs.paddingLeft) > 8 ||
          parseFloat(cs.marginRight) > 8 ||
          parseFloat(cs.marginLeft) > 8 ||
          parseFloat(cs.textIndent) > 8
        );
      },
    ),
};

const P2 =
  'أصبح الحاسوب جزءاً أساسياً من حياتنا اليومية، فهو يُستخدم في المدارس والجامعات والمستشفيات والمصانع والمصارف. ويساعد الإنسان على إنجاز أعماله بسرعة ودقة عاليتين، كما يوفر له الوقت والجهد في كتابة الوثائق وحفظ المعلومات والتواصل مع الآخرين.';
const P3 =
  'ومن أبرز برامج الحاسوب المستخدمة في المكاتب برنامج معالج النصوص Word الذي يتيح كتابة المستندات وتنسيقها وطباعتها بسهولة. ويحتاج كل مستخدم إلى تعلم مهارات التنسيق الأساسية ليخرج مستنداته بشكل منظم وجذاب.';

export const BLANK_WORD_HTML = '<p><br></p>';

export const WORD_EXAMS: WordExam[] = [
  {
    id: 'text',
    icon: '🔤',
    title: 'تنسيق النص',
    desc: 'الخط، الأحجام، الألوان والتمييز',
    tasks: [
      {
        id: 't1',
        title: 'الخط الأساسي',
        goal: 'اكتب فقرة عن مدرستك (15 كلمة فأكثر) ثم نسّق كلماتها بالغامق والمائل والتسطير واللون ونوع الخط.',
        start: BLANK_WORD_HTML,
        crit: [
          {
            t: 'كتابة فقرة لا تقل عن 15 كلمة',
            pts: 20,
            hint: 'انقر داخل الصفحة واكتب أي موضوع تريده.',
            check: (ed) => WordCheck.words(ed) >= 15,
          },
          {
            t: 'جعل كلمة بخط غامق (Bold)',
            pts: 15,
            hint: 'حدد كلمة ← الصفحة الرئيسية ← زر B (أو Ctrl+B).',
            check: (ed) => WordCheck.bold(ed),
          },
          {
            t: 'جعل كلمة بخط مائل (Italic)',
            pts: 15,
            hint: 'حدد كلمة ← زر I (أو Ctrl+I).',
            check: (ed) => WordCheck.italic(ed),
          },
          {
            t: 'وضع خط تحت كلمة (تسطير)',
            pts: 15,
            hint: 'حدد كلمة ← زر U (أو Ctrl+U).',
            check: (ed) => WordCheck.underline(ed),
          },
          {
            t: 'تغيير لون جزء من النص (غير الأسود)',
            pts: 20,
            hint: 'حدد نصاً ← زر لون الخط (A الملوّنة) ← اختر لوناً.',
            check: (ed) => WordCheck.color(ed),
          },
          {
            t: 'تغيير نوع الخط لجزء من النص',
            pts: 15,
            hint: 'حدد نصاً ← من قائمة نوع الخط اختر خطاً مختلفاً.',
            check: (ed) => WordCheck.family(ed),
          },
        ],
      },
      {
        id: 't2',
        title: 'الحجم والتمييز',
        goal: 'نسّق الجملة الجاهزة: كبّر حجم الخط، ميّز كلمة بلون، اشطب كلمة، واجعل رمزاً نصاً مرتفعاً.',
        start:
          '<p>تعلّم الحاسوب مهارة مهمة لكل طالب في العصر الحديث، وبرنامج Word من أسهل البرامج وأكثرها استخداماً في إعداد الواجبات والتقارير. مثال على النص المرتفع: م2</p>',
        crit: [
          {
            t: 'تكبير حجم الخط إلى 18 أو أكثر لكلمة أو جملة',
            pts: 30,
            hint: 'حدد نصاً ← قائمة حجم الخط ← اختر 18 فأكثر (أو زر تكبير الخط).',
            check: (ed) => WordCheck.sizeAtLeast(ed, 18),
          },
          {
            t: 'تمييز نص بلون (Highlight)',
            pts: 25,
            hint: 'حدد كلمة ← زر تمييز النص ← اختر لوناً.',
            check: (ed) => WordCheck.bg(ed),
          },
          {
            t: 'جعل كلمة يتوسطها خط (شطب)',
            pts: 20,
            hint: 'حدد كلمة ← زر يتوسطه خط في مجموعة الخط.',
            check: (ed) => WordCheck.strike(ed),
          },
          {
            t: 'جعل الرقم 2 في «م2» نصاً مرتفعاً',
            pts: 25,
            hint: 'حدد الرقم 2 فقط ← زر x² (نص مرتفع).',
            check: (ed) =>
              Boolean(ed.querySelector('sup')) ||
              allElements(ed).some((e) =>
                /vertical-align\s*:\s*super/i.test(e.getAttribute('style') || ''),
              ),
          },
        ],
      },
    ],
  },
  {
    id: 'para',
    icon: '📝',
    title: 'الفقرات والقوائم',
    desc: 'العناوين، المحاذاة، القوائم، التباعد',
    tasks: [
      {
        id: 't1',
        title: 'العنوان والمحاذاة',
        goal: 'نسّق المستند الجاهز: اجعل السطر الأول عنواناً رئيسياً في الوسط، واضبط الفقرتين التاليتين.',
        start: `<p>الحاسوب في حياتنا</p><p>${P2}</p><p>${P3}</p>`,
        crit: [
          {
            t: 'جعل السطر الأول بنمط «عنوان 1»',
            pts: 25,
            hint: 'ضع المؤشر في السطر الأول ← مجموعة الأنماط ← عنوان 1.',
            check: (ed) => {
              const f = ed.children[0];
              return Boolean(f) && f.tagName === 'H1' && (f.textContent || '').includes('الحاسوب');
            },
          },
          {
            t: 'توسيط العنوان',
            pts: 25,
            hint: 'ضع المؤشر في العنوان ← زر التوسيط.',
            check: (ed) => WordCheck.align(ed.children[0], 'center'),
          },
          {
            t: 'ضبط الفقرة الثانية (Justify)',
            pts: 25,
            hint: 'ضع المؤشر في الفقرة الثانية ← زر الضبط في صف المحاذاة.',
            check: (ed) => WordCheck.align(ed.children[1], 'justify'),
          },
          {
            t: 'محاذاة الفقرة الثالثة لليسار',
            pts: 25,
            hint: 'ضع المؤشر في الفقرة الثالثة ← زر المحاذاة لليسار.',
            check: (ed) => WordCheck.align(ed.children[2], 'left'),
          },
        ],
      },
      {
        id: 't2',
        title: 'القوائم والتباعد',
        goal: 'حوّل الأسطر إلى قوائم مناسبة، ثم غيّر تباعد الأسطر وأضف مسافة بادئة.',
        start:
          '<p>مكوّنات الحاسوب:</p><p>المعالج</p><p>الذاكرة</p><p>الشاشة</p><p>خطوات تشغيل الحاسوب:</p><p>ضغط زر التشغيل</p><p>انتظار تحميل النظام</p><p>فتح البرنامج</p>',
        crit: [
          {
            t: 'تحويل (المعالج، الذاكرة، الشاشة) إلى قائمة نقطية',
            pts: 30,
            hint: 'حدد الأسطر الثلاثة ← زر التعداد النقطي.',
            check: (ed) =>
              Array.from(ed.querySelectorAll('ul')).some(
                (u) => u.querySelectorAll('li').length >= 3 && (u.textContent || '').includes('المعالج'),
              ),
          },
          {
            t: 'تحويل خطوات التشغيل إلى قائمة مرقمة',
            pts: 30,
            hint: 'حدد الأسطر الثلاثة الأخيرة ← زر التعداد الرقمي.',
            check: (ed) =>
              Array.from(ed.querySelectorAll('ol')).some(
                (o) =>
                  o.querySelectorAll('li').length >= 3 &&
                  (o.textContent || '').includes('التشغيل'),
              ),
          },
          {
            t: 'تغيير تباعد الأسطر لفقرة (مثلاً 2.0)',
            pts: 20,
            hint: 'ضع المؤشر في فقرة ← زر «تباعد الأسطر» ← اختر قيمة.',
            check: (ed) => ed.querySelectorAll('[style*="line-height"]').length > 0,
          },
          {
            t: 'إضافة مسافة بادئة لفقرة أو سطر',
            pts: 20,
            hint: 'ضع المؤشر في سطر ← زر زيادة المسافة البادئة.',
            check: (ed) => WordCheck.indent(ed),
          },
        ],
      },
    ],
  },
  {
    id: 'insert',
    icon: '▦',
    title: 'الجداول والصور والروابط',
    desc: 'إدراج العناصر وتنسيقها',
    tasks: [
      {
        id: 't1',
        title: 'الجدول',
        goal: 'أدرج جدولاً واملأه ثم ظلّل جزءاً منه.',
        start: BLANK_WORD_HTML,
        crit: [
          {
            t: 'إدراج جدول لا يقل عن 3 صفوف و3 أعمدة',
            pts: 40,
            hint: 'تبويب إدراج ← جدول ← اختر 3×3 أو أكثر.',
            check: (ed) => WordCheck.table(ed, 3, 3),
          },
          {
            t: 'كتابة نص في 4 خلايا على الأقل',
            pts: 30,
            hint: 'انقر داخل خلية واكتب، ثم انتقل لخلية أخرى.',
            check: (ed) =>
              Array.from(ed.querySelectorAll('td,th')).filter((c) => (c.textContent || '').trim())
                .length >= 4,
          },
          {
            t: 'تظليل خلية أو صف بلون',
            pts: 30,
            hint: 'ضع المؤشر في خلية ← تبويب «تصميم الجدول» ← تظليل الخلية.',
            check: (ed) =>
              Array.from(ed.querySelectorAll<HTMLElement>('td,th')).some(
                (c) =>
                  Boolean(c.style.backgroundColor) &&
                  !/transparent/i.test(c.style.backgroundColor),
              ),
          },
        ],
      },
      {
        id: 't2',
        title: 'الصور والروابط',
        goal: 'أدرج صورة وغيّر حجمها ثم أدرج رابطاً تشعبياً.',
        start: BLANK_WORD_HTML,
        crit: [
          {
            t: 'إدراج صورة',
            pts: 40,
            hint: 'تبويب إدراج ← صورة ← «صورة تجريبية».',
            check: (ed) => Boolean(ed.querySelector('img')),
          },
          {
            t: 'تغيير حجم الصورة',
            pts: 30,
            hint: 'انقر على الصورة ← تبويب «تنسيق الصورة» ← تكبير أو تصغير.',
            check: (ed) => {
              const img = ed.querySelector('img');
              return Boolean(img && img.style.width && img.style.width !== '300px');
            },
          },
          {
            t: 'إدراج رابط تشعبي',
            pts: 30,
            hint: 'تبويب إدراج ← رابط ← اكتب النص والعنوان.',
            check: (ed) => Boolean(ed.querySelector('a[href]')),
          },
        ],
      },
    ],
  },
  {
    id: 'layout',
    icon: '📄',
    title: 'تخطيط الصفحة',
    desc: 'الاتجاه، الهوامش، الأعمدة، الفواصل',
    tasks: [
      {
        id: 't1',
        title: 'إعداد الصفحة',
        goal: 'غيّر إعدادات الصفحة: الاتجاه والهوامش والأعمدة.',
        start: BLANK_WORD_HTML,
        crit: [
          {
            t: 'تغيير اتجاه الصفحة إلى أفقي',
            pts: 35,
            hint: 'تبويب تخطيط الصفحة ← الاتجاه ← أفقي.',
            check: (_ed, s) => s.orientation === 'landscape',
          },
          {
            t: 'جعل الهوامش «ضيقة»',
            pts: 35,
            hint: 'تبويب تخطيط الصفحة ← الهوامش ← ضيق.',
            check: (_ed, s) => s.margin === 'narrow',
          },
          {
            t: 'تقسيم الصفحة إلى عمودين',
            pts: 30,
            hint: 'تبويب تخطيط الصفحة ← أعمدة ← عمودان.',
            check: (_ed, s) => s.columns >= 2,
          },
        ],
      },
      {
        id: 't2',
        title: 'الفواصل والرموز',
        goal: 'أدرج فاصل صفحة وخطاً أفقياً ورمزاً خاصاً.',
        start: '<p>اكتب هنا ثم أدرج العناصر المطلوبة.</p>',
        crit: [
          {
            t: 'إدراج فاصل صفحة',
            pts: 40,
            hint: 'تبويب إدراج ← فاصل صفحة.',
            check: (ed) => Boolean(ed.querySelector('.word-page-break, .page-break')),
          },
          {
            t: 'إدراج خط أفقي',
            pts: 30,
            hint: 'تبويب إدراج ← خط أفقي.',
            check: (ed) => Boolean(ed.querySelector('hr')),
          },
          {
            t: 'إدراج رمز خاص (مثل © أو ★)',
            pts: 30,
            hint: 'تبويب إدراج ← رمز ← اختر رمزاً.',
            check: (ed) => SYM_RE.test(ed.innerText || ''),
          },
        ],
      },
    ],
  },
];
