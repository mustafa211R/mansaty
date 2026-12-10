export type PpElementType = 'text' | 'shape' | 'img' | 'table';
export type PpShapeKind =
  | 'rect'
  | 'round'
  | 'ellipse'
  | 'tri'
  | 'diamond'
  | 'star'
  | 'arrow'
  | 'line';
export type PpSlideLayout = 'title' | 'content' | 'section' | 'two' | 'only' | 'blank';
export type PpTransition = 'none' | 'fade' | 'push' | 'zoom' | 'wipe';
export type PpAnimation = 'none' | 'appear' | 'fade' | 'fly' | 'zoom';

export interface PpElement {
  id: number;
  t: PpElementType;
  x: number;
  y: number;
  w: number;
  h: number;
  fs: number;
  c: string;
  al: 'right' | 'center' | 'left' | 'justify';
  b: number;
  i: number;
  u: number;
  s?: number;
  ff: string;
  html: string;
  anim: PpAnimation;
  ph?: string;
  kind?: PpShapeKind;
  fill?: string;
  stroke?: string;
  sw?: number;
  src?: string;
  initW?: number;
  initH?: number;
}

export interface PpSlide {
  bg: string;
  trans: PpTransition;
  notes: string;
  els: PpElement[];
}

export interface PpDeck {
  slides: PpSlide[];
  theme: string;
  size: '16:9' | '4:3';
}

export interface PpFlags {
  z?: boolean;
  bg?: boolean;
  played?: boolean;
  sorter?: boolean;
}

export interface PpExamCriterion {
  t: string;
  p: number;
  h: string;
  k: (deck: PpDeck, flags: PpFlags) => boolean;
}

export interface PpExamTask {
  id: string;
  title: string;
  goal: string;
  start: PpSlideLayout[];
  crit: PpExamCriterion[];
}

export interface PpExam {
  id: string;
  icon: string;
  title: string;
  desc: string;
  tasks: PpExamTask[];
}

export interface PpExamConfig {
  name: string;
  min: number;
}

export interface PpHistoryItem {
  name: string;
  exam: string;
  task: string;
  score: number;
  date: number;
}

export const PP_ACCENT = '#c43e1c';
export const PP_STROKE = '#7a2e0e';
export const PP_HEIGHT = 540;

export const PP_PH = {
  t: 'انقر لإضافة عنوان',
  s: 'انقر لإضافة العنوان الفرعي',
  b: 'انقر لإضافة نص',
};

export const PP_FONTS = [
  'IBM Plex Sans Arabic',
  'Segoe UI',
  'Arial',
  'Tahoma',
  'Calibri',
  'Times New Roman',
  'Traditional Arabic',
  'Courier New',
  'Impact',
];

export const PP_FONT_SIZES = [14, 18, 24, 28, 32, 36, 40, 44, 48, 60, 72];

export const PP_COLORS = [
  '#000000', '#ffffff', '#c62828', '#e65100', '#f9a825', '#2e7d32',
  '#00838f', '#1565c0', '#6a1b9a', '#ad1457', '#5d4037', '#546e7a',
  '#fbe5d6', '#e2f0d9', '#dce6f2', '#fff2cc', '#1f3864', '#7f7f7f',
];

export const PP_THEMES: [string, string, string][] = [
  ['Office', '#ffffff', '#222222'],
  ['أزرق داكن', '#1f3864', '#ffffff'],
  ['برتقالي', '#fbe5d6', '#7a2e0e'],
  ['أخضر', '#e2f0d9', '#1e4620'],
  ['رمادي', '#404040', '#f2f2f2'],
  ['أصفر', '#fff2cc', '#5a4300'],
];

export const PP_TRANSITIONS: [string, PpTransition, string][] = [
  ['بدون', 'none', '∅'],
  ['تلاشي', 'fade', '◐'],
  ['دفع', 'push', '⇥'],
  ['تكبير', 'zoom', '⤢'],
  ['مسح', 'wipe', '▥'],
];

export const PP_ANIMATIONS: [string, PpAnimation, string][] = [
  ['بدون', 'none', '∅'],
  ['ظهور', 'appear', '◉'],
  ['تلاشي', 'fade', '◐'],
  ['طيران', 'fly', '➤'],
  ['تكبير', 'zoom', '⤢'],
];

export const PP_LAYOUTS: [string, PpSlideLayout, string][] = [
  ['شريحة عنوان', 'title', '🅣'],
  ['عنوان ومحتوى', 'content', '☰'],
  ['رأس القسم', 'section', '▬'],
  ['محتويان', 'two', '▥'],
  ['عنوان فقط', 'only', '▭'],
  ['فارغة', 'blank', '□'],
];

export const PP_SHAPE_NAMES: Record<PpShapeKind, string> = {
  rect: 'مستطيل',
  round: 'مستطيل مستدير',
  ellipse: 'بيضاوي',
  tri: 'مثلث',
  diamond: 'معيّن',
  star: 'نجمة',
  arrow: 'سهم',
  line: 'خط',
};

export const PP_SAMPLE_IMG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#c43e1c'/><stop offset='1' stop-color='#f4a261'/></linearGradient></defs><rect width='320' height='200' fill='url(#g)'/><circle cx='240' cy='60' r='28' fill='#ffe08a'/><path d='M0 200L110 90L190 160L240 120L320 200Z' fill='#7a2e0e' opacity='.85'/></svg>",
  );

export function mkPpElement(
  nextId: () => number,
  t: PpElementType,
  overrides: Partial<PpElement> = {},
): PpElement {
  return {
    id: nextId(),
    t,
    x: 80,
    y: 80,
    w: 300,
    h: 80,
    fs: 24,
    c: '#222222',
    al: 'right',
    b: 0,
    i: 0,
    u: 0,
    ff: 'IBM Plex Sans Arabic',
    html: '',
    anim: 'none',
    ...overrides,
  };
}

export function createLayoutElements(
  layout: PpSlideLayout,
  slideWidth: number,
  nextId: () => number,
): PpElement[] {
  const m = 60;
  const w = slideWidth - 120;
  const tp = (o: Partial<PpElement>) =>
    mkPpElement(nextId, 'text', { ph: PP_PH.t, html: PP_PH.t, ...o });

  if (layout === 'title') {
    return [
      tp({ x: m, y: 150, w, h: 120, fs: 32, al: 'center' }),
      tp({ x: m + 80, y: 290, w: w - 160, h: 70, fs: 22, al: 'center', ph: PP_PH.s, html: PP_PH.s }),
    ];
  }
  if (layout === 'content') {
    return [
      tp({ x: m, y: 30, w, h: 90, fs: 32 }),
      tp({ x: m, y: 140, w, h: 360, fs: 24, ph: PP_PH.b, html: PP_PH.b }),
    ];
  }
  if (layout === 'section') {
    return [
      tp({ x: m, y: 170, w, h: 110, fs: 36 }),
      tp({ x: m, y: 290, w, h: 60, fs: 20, ph: PP_PH.s, html: PP_PH.s }),
    ];
  }
  if (layout === 'two') {
    const hw = (w - 20) / 2;
    return [
      tp({ x: m, y: 30, w, h: 90, fs: 32 }),
      tp({ x: m, y: 140, w: hw, h: 360, fs: 22, ph: PP_PH.b, html: PP_PH.b }),
      tp({ x: m + hw + 20, y: 140, w: hw, h: 360, fs: 22, ph: PP_PH.b, html: PP_PH.b }),
    ];
  }
  if (layout === 'only') {
    return [tp({ x: m, y: 30, w, h: 90, fs: 32 })];
  }
  return [];
}

export function createPpSlide(
  layout: PpSlideLayout,
  slideWidth: number,
  nextId: () => number,
): PpSlide {
  return {
    bg: '#ffffff',
    trans: 'none',
    notes: '',
    els: createLayoutElements(layout, slideWidth, nextId),
  };
}

export function createPpDeck(layouts: PpSlideLayout[], nextId: () => number): PpDeck {
  return {
    slides: layouts.map((l) => createPpSlide(l, 960, nextId)),
    theme: '',
    size: '16:9',
  };
}

export function buildPpTableHtml(r: number, c: number): string {
  let h =
    '<table style="width:100%;height:100%;border-collapse:collapse;direction:rtl;font-size:20px"><tbody>';
  for (let i = 0; i < r; i++) {
    h += '<tr>';
    for (let j = 0; j < c; j++) {
      h += `<td style="border:1px solid #555;padding:6px;${
        i === 0 ? `background:${PP_ACCENT};color:#fff;` : ''
      }"><br></td>`;
    }
    h += '</tr>';
  }
  return `${h}</tbody></table>`;
}

export const PP_TEMPLATES: {
  title: string;
  icon: string;
  bg: string;
  fg: string;
  coverTitle: string;
  coverSub: string;
  sections: [string, string[]][];
}[] = [
  {
    title: 'عرض عن المدرسة',
    icon: '🏫',
    bg: '#1f3864',
    fg: '#ffffff',
    coverTitle: 'مدرستنا',
    coverSub: 'تقديم: اسم الطالب',
    sections: [
      ['من نحن', ['مدرسة عريقة', 'معلمون أكفاء', 'بيئة تعليمية آمنة']],
      ['أنشطتنا', ['الرياضة', 'الفن', 'العلوم والحاسوب']],
    ],
  },
  {
    title: 'تقرير مدرسي',
    icon: '📘',
    bg: '#fbe5d6',
    fg: '#7a2e0e',
    coverTitle: 'عنوان التقرير',
    coverSub: 'إعداد: اسم الطالب',
    sections: [
      ['المقدمة', ['فكرة الموضوع', 'أهميته']],
      ['النتائج', ['النتيجة الأولى', 'النتيجة الثانية']],
    ],
  },
  {
    title: 'سيرتي الذاتية',
    icon: '👤',
    bg: '#e2f0d9',
    fg: '#1e4620',
    coverTitle: 'اسمي',
    coverSub: 'طالب مجتهد',
    sections: [
      ['هواياتي', ['القراءة', 'الرسم', 'البرمجة']],
      ['أهدافي', ['التفوق الدراسي', 'تعلم مهارات جديدة']],
    ],
  },
];

export function createTemplateDeck(idx: number, nextId: () => number): PpDeck {
  const tpl = PP_TEMPLATES[idx];
  const W = 960;
  const deck: PpDeck = { slides: [], theme: '', size: '16:9' };
  const fx = (sl: PpSlide) => {
    sl.bg = tpl.bg;
    sl.els.forEach((e) => {
      e.c = tpl.fg;
      e.b = 1;
      delete e.ph;
    });
    sl.els.unshift(
      mkPpElement(nextId, 'shape', {
        kind: 'rect',
        x: 0,
        y: 0,
        w: W,
        h: 14,
        fill: PP_ACCENT,
        stroke: PP_ACCENT,
        sw: 0,
        c: '#ffffff',
        al: 'center',
      }),
    );
    return sl;
  };

  const s0 = createPpSlide('title', W, nextId);
  s0.els[0].html = tpl.coverTitle;
  s0.els[1].html = tpl.coverSub;
  s0.els[1].b = 0;
  deck.slides.push(fx(s0));

  tpl.sections.forEach(([h, list]) => {
    const sl = createPpSlide('content', W, nextId);
    sl.els[0].html = h;
    sl.els[1].html = `<ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    fx(sl);
    sl.els[2].b = 0;
    deck.slides.push(sl);
  });

  const end = createPpSlide('title', W, nextId);
  end.els[0].html = 'شكراً لكم';
  end.els[1].html = '';
  deck.slides.push(fx(end));

  return deck;
}

// Evaluation Helpers
const allEls = (d: PpDeck) => d.slides.flatMap((s) => s.els);
const txtEls = (d: PpDeck) =>
  allEls(d).filter((e) => e.t === 'text' || (e.t === 'shape' && Boolean(e.html)));
export const plainPpText = (h: string) => h.replace(/<[^>]*>/g, '').trim();
const chg = (e: PpElement | undefined) => {
  if (!e || e.t !== 'text' || !e.ph) return false;
  const p = plainPpText(e.html);
  return Boolean(p) && p !== e.ph;
};
const isB = (e: PpElement) =>
  Boolean(e.b) || /<b[ >]|<strong|font-weight:\s*(bold|700)/i.test(e.html);
const isI = (e: PpElement) =>
  Boolean(e.i) || /<i[ >]|<em|font-style:\s*italic/i.test(e.html);
const isC = (e: PpElement) =>
  e.c !== (e.t === 'shape' ? '#ffffff' : '#222222') ||
  /color:\s*rgb|<font color/i.test(e.html);

const countTableCells = (e: PpElement) => {
  const doc = new DOMParser().parseFromString(e.html, 'text/html');
  return Array.from(doc.querySelectorAll('td')).filter((c) =>
    Boolean((c.textContent || '').trim()),
  ).length;
};

const tableDims = (e: PpElement): [number, number] => {
  const doc = new DOMParser().parseFromString(e.html, 'text/html');
  const rows = doc.querySelectorAll('tr');
  return [rows.length, rows[0] ? rows[0].children.length : 0];
};

const cr = (
  t: string,
  p: number,
  h: string,
  k: (d: PpDeck, f: PpFlags) => boolean,
): PpExamCriterion => ({ t, p, h, k });

export const PP_EXAMS: PpExam[] = [
  {
    id: 'e1',
    icon: '📝',
    title: 'النصوص والشرائح',
    desc: 'كتابة العناوين، تنسيق النص، التخطيطات والملاحظات',
    tasks: [
      {
        id: 't1',
        title: 'شريحة العنوان',
        goal: 'اكتب عنوان العرض والعنوان الفرعي ثم نسّق النص.',
        start: ['title'],
        crit: [
          cr('كتابة عنوان العرض', 20, 'انقر داخل مربع العنوان واكتب.', (d) =>
            chg(d.slides[0]?.els[0]),
          ),
          cr('كتابة العنوان الفرعي', 10, 'انقر داخل المربع الثاني واكتب.', (d) =>
            chg(d.slides[0]?.els[1]),
          ),
          cr('نص غامق', 15, 'حدد كلمة أو مربعاً ← زر B.', (d) => txtEls(d).some(isB)),
          cr('نص مائل', 15, 'زر I.', (d) => txtEls(d).some(isI)),
          cr('تغيير لون نص', 20, 'زر A الملوّنة ← اختر لوناً.', (d) =>
            txtEls(d).some(isC),
          ),
          cr('تكبير الخط إلى 48 فأكثر', 20, 'حدد المربع ← حجم الخط 48.', (d) =>
            txtEls(d).some((e) => e.fs >= 48),
          ),
        ],
      },
      {
        id: 't2',
        title: 'الشرائح والملاحظات',
        goal: 'أضف شرائح بتخطيطات مختلفة واكتب ملاحظات وغيّر نوع الخط.',
        start: ['title'],
        crit: [
          cr('أن يصبح العرض 3 شرائح فأكثر', 25, 'الصفحة الرئيسية ← شريحة جديدة.', (d) =>
            d.slides.length >= 3,
          ),
          cr('شريحة بتخطيط «عنوان ومحتوى»', 25, 'شريحة جديدة ← عنوان ومحتوى.', (d) =>
            d.slides.some((s) => s.els.length === 2 && s.els[0].y < 60),
          ),
          cr('كتابة نص في شريحتين', 20, 'اكتب في مربعات النص.', (d) =>
            d.slides.filter((s) => s.els.some(chg)).length >= 2,
          ),
          cr('كتابة ملاحظات المتحدث', 15, 'اكتب في المربع أسفل الشريحة.', (d) =>
            d.slides.some((s) => Boolean((s.notes || '').trim())),
          ),
          cr('تغيير نوع الخط', 15, 'حدد مربعاً ← قائمة الخط.', (d) =>
            txtEls(d).some(
              (e) => e.ff !== 'IBM Plex Sans Arabic' && e.ff !== 'Segoe UI',
            ),
          ),
        ],
      },
    ],
  },
  {
    id: 'e2',
    icon: '◆',
    title: 'الأشكال والصور',
    desc: 'إدراج الأشكال والصور وتنسيقها وترتيبها',
    tasks: [
      {
        id: 't1',
        title: 'الأشكال',
        goal: 'أدرج شكلاً ولوّنه وغيّر حجمه واكتب بداخله.',
        start: ['blank'],
        crit: [
          cr('إدراج شكل', 20, 'إدراج ← أشكال.', (d) =>
            allEls(d).some((e) => e.t === 'shape'),
          ),
          cr('تغيير لون التعبئة', 20, 'حدد الشكل ← تعبئة.', (d) =>
            allEls(d).some((e) => e.t === 'shape' && e.fill !== PP_ACCENT),
          ),
          cr('تغيير لون المخطط', 15, 'حدد الشكل ← مخطط.', (d) =>
            allEls(d).some((e) => e.t === 'shape' && e.stroke !== PP_STROKE),
          ),
          cr('تغيير حجم الشكل', 20, 'اسحب المربع الصغير في الزاوية السفلية.', (d) =>
            allEls(d).some(
              (e) => e.t === 'shape' && e.kind !== 'line' && (e.w !== 200 || e.h !== 140),
            ),
          ),
          cr('كتابة نص داخل الشكل', 25, 'انقر داخل الشكل واكتب.', (d) =>
            allEls(d).some((e) => e.t === 'shape' && Boolean(plainPpText(e.html))),
          ),
        ],
      },
      {
        id: 't2',
        title: 'الصور والترتيب',
        goal: 'أدرج صورة وغيّر حجمها وحرّكها واستخدم الترتيب.',
        start: ['blank'],
        crit: [
          cr('إدراج صورة', 25, 'إدراج ← صورة ← تجريبية.', (d) =>
            allEls(d).some((e) => e.t === 'img'),
          ),
          cr('تغيير حجم الصورة', 25, 'اسحب مقبض الزاوية السفلية.', (d) =>
            allEls(d).some((e) => e.t === 'img' && (e.w !== 320 || e.h !== 200)),
          ),
          cr('تحريك الصورة', 20, 'اسحب الصورة.', (d) =>
            allEls(d).some((e) => e.t === 'img' && (e.x !== 80 || e.y !== 80)),
          ),
          cr('استخدام «ترتيب» (أمام/خلف)', 30, 'حدد عنصراً ← ترتيب.', (_d, f) =>
            Boolean(f.z),
          ),
        ],
      },
    ],
  },
  {
    id: 'e3',
    icon: '▦',
    title: 'الجداول والقوائم',
    desc: 'إدراج الجداول، القوائم النقطية والرقمية',
    tasks: [
      {
        id: 't1',
        title: 'الجداول',
        goal: 'أدرج جدولاً واملأ خلاياه وغيّر حجمه.',
        start: ['blank'],
        crit: [
          cr('إدراج جدول 3×3 فأكثر', 30, 'إدراج ← جدول.', (d) =>
            allEls(d).some(
              (e) => e.t === 'table' && tableDims(e)[0] >= 3 && tableDims(e)[1] >= 3,
            ),
          ),
          cr('كتابة نص في 4 خلايا', 30, 'انقر داخل خلية واكتب.', (d) =>
            allEls(d).some((e) => e.t === 'table' && countTableCells(e) >= 4),
          ),
          cr('تغيير حجم الجدول', 20, 'حدد الجدول واسحب مقبض الزاوية.', (d) =>
            allEls(d).some(
              (e) =>
                e.t === 'table' &&
                ((e.initW != null && e.w !== e.initW) ||
                  (e.initH != null && e.h !== e.initH) ||
                  e.h % 44 !== 0),
            ),
          ),
          cr('تحريك الجدول', 20, 'اسحب النقطة الدائرية في الزاوية.', (d) =>
            allEls(d).some((e) => e.t === 'table' && (e.x !== 80 || e.y !== 150)),
          ),
        ],
      },
      {
        id: 't2',
        title: 'القوائم',
        goal: 'اكتب عنواناً وأنشئ قائمة نقطية وقائمة مرقمة.',
        start: ['content'],
        crit: [
          cr('كتابة العنوان', 20, 'انقر في العنوان واكتب.', (d) =>
            chg(d.slides[0]?.els[0]),
          ),
          cr('قائمة نقطية', 30, 'انقر داخل النص ← زر التعداد النقطي.', (d) =>
            allEls(d).some((e) => /<ul/i.test(e.html)),
          ),
          cr('قائمة مرقمة (في مربع آخر)', 30, 'أدرج مربع نص ← زر التعداد الرقمي.', (d) =>
            allEls(d).some((e) => /<ol/i.test(e.html)),
          ),
          cr('توسيط نص', 20, 'حدد مربعاً ← زر التوسيط.', (d) =>
            txtEls(d).some((e) => e.al === 'center'),
          ),
        ],
      },
    ],
  },
  {
    id: 'e4',
    icon: '🎭',
    title: 'التصميم والانتقالات',
    desc: 'السمات والخلفيات وحجم الشريحة والانتقالات',
    tasks: [
      {
        id: 't1',
        title: 'التصميم',
        goal: 'غيّر مظهر العرض.',
        start: ['title', 'content'],
        crit: [
          cr('تطبيق سمة', 30, 'تصميم ← السمات.', (d) => Boolean(d.theme)),
          cr('تغيير خلفية شريحة بلون', 25, 'تصميم ← تنسيق الخلفية.', (_d, f) =>
            Boolean(f.bg),
          ),
          cr('تغيير حجم الشريحة إلى 4:3', 30, 'تصميم ← حجم الشريحة.', (d) =>
            d.size === '4:3',
          ),
          cr('إضافة شريحة ثالثة', 15, 'شريحة جديدة.', (d) => d.slides.length >= 3),
        ],
      },
      {
        id: 't2',
        title: 'الانتقالات',
        goal: 'اضبط الانتقالات ثم شغّل العرض.',
        start: ['title', 'content', 'blank'],
        crit: [
          cr('تطبيق انتقال على شريحة', 30, 'انتقالات ← الانتقال.', (d) =>
            d.slides.some((s) => s.trans !== 'none'),
          ),
          cr('تطبيق الانتقال على الكل', 30, 'انتقالات ← تطبيق على الكل.', (d) =>
            d.slides.every((s) => s.trans !== 'none'),
          ),
          cr(
            'تشغيل عرض الشرائح',
            40,
            'عرض الشرائح ← من البداية (Esc للخروج).',
            (_d, f) => Boolean(f.played),
          ),
        ],
      },
    ],
  },
  {
    id: 'e5',
    icon: '★',
    title: 'الحركات والعرض',
    desc: 'حركات العناصر وطرق العرض وفارز الشرائح',
    tasks: [
      {
        id: 't1',
        title: 'الحركات',
        goal: 'أضف حركات للعناصر.',
        start: ['title', 'content'],
        crit: [
          cr('إضافة حركة لعنصر', 40, 'حدد عنصراً ← حركات ← إضافة حركة.', (d) =>
            allEls(d).some((e) => e.anim !== 'none'),
          ),
          cr('حركات في شريحتين', 30, 'كرر على شريحة أخرى.', (d) =>
            d.slides.filter((s) => s.els.some((e) => e.anim !== 'none')).length >= 2,
          ),
          cr('استخدام حركة «طيران»', 30, 'اختر طيران.', (d) =>
            allEls(d).some((e) => e.anim === 'fly'),
          ),
        ],
      },
      {
        id: 't2',
        title: 'العرض والملاحظات',
        goal: 'اكتب ملاحظات وجرّب طرق العرض.',
        start: ['title', 'content'],
        crit: [
          cr('كتابة ملاحظات', 30, 'اكتب أسفل الشريحة.', (d) =>
            d.slides.some((s) => Boolean((s.notes || '').trim())),
          ),
          cr('فتح فارز الشرائح', 30, 'عرض ← فارز الشرائح.', (_d, f) =>
            Boolean(f.sorter),
          ),
          cr('تشغيل العرض', 40, 'عرض الشرائح ← من الشريحة الحالية.', (_d, f) =>
            Boolean(f.played),
          ),
        ],
      },
    ],
  },
];
