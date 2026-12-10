export type OfficeAppId = 'word' | 'excel' | 'powerpoint';
export type ScienceLabId = 'physics' | 'chemistry' | 'biology' | 'geography';
export type LabAppId = OfficeAppId | ScienceLabId;

export interface ShortcutItem {
  id: string;
  app: LabAppId;
  keys: string;
  title: string;
  desc: string;
  category: string;
}

export interface TipItem {
  id: string;
  app: LabAppId | 'general';
  title: string;
  body: string;
}

export interface AppProgressStats {
  app: OfficeAppId;
  nameAr: string;
  nameEn: string;
  doneTasks: number;
  totalTasks: number;
  avgScore: number;
  overallPercent: number;
  examsCount: number;
  lastScore: number | null;
}

export interface ScienceLabProgressStats {
  lab: ScienceLabId;
  nameAr: string;
  stageRange: string;
  completedCount: number;
  totalRecommended: number;
  percent: number;
  savedLogsCount: number;
  quizBest: number | null;
}

export interface RecentHistoryEntry {
  app: OfficeAppId;
  exam: string;
  task: string;
  score: number;
  date: number;
}

export interface LabProgressSummary {
  word: AppProgressStats;
  excel: AppProgressStats;
  powerpoint: AppProgressStats;
  science: Record<ScienceLabId, ScienceLabProgressStats>;
  totalDone: number;
  totalTasks: number;
  totalPercent: number;
  overallAvgScore: number;
  scienceCompleted: number;
  scienceTotal: number;
  sciencePercent: number;
  recent: RecentHistoryEntry[];
}

export const LS_JSON = {
  get<T>(k: string, def: T): T {
    try {
      const raw = localStorage.getItem(k);
      if (raw == null) return def;
      return JSON.parse(raw) as T;
    } catch {
      return def;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      // ignore storage quota errors
    }
  },
};

export function getStoredStudentName(): string {
  try {
    const direct = localStorage.getItem('office_lab_student');
    if (direct !== null) {
      const parsed = direct.startsWith('"') ? JSON.parse(direct) : direct;
      if (typeof parsed === 'string' && parsed.trim()) return parsed.trim();
    }
  } catch {
    // ignore
  }
  const xl = LS_JSON.get<{ name?: string }>('xl_cfg', {});
  if (xl.name?.trim()) return xl.name.trim();
  const tw = LS_JSON.get<{ name?: string }>('tw_cfg', {});
  if (tw.name?.trim()) return tw.name.trim();
  const pp = LS_JSON.get<{ name?: string }>('pp2_cfg', {});
  if (pp.name?.trim()) return pp.name.trim();
  return '';
}

export function setStoredStudentName(rawName: string): string {
  const name = rawName.trim();
  LS_JSON.set('office_lab_student', name);

  const xl = LS_JSON.get<Record<string, unknown>>('xl_cfg', { name: '', min: 0 });
  LS_JSON.set('xl_cfg', { ...xl, name });

  const tw = LS_JSON.get<Record<string, unknown>>('tw_cfg', {
    name: '',
    timer: false,
    scope: 'task',
    taskMin: 5,
    examMin: 15,
    live: true,
  });
  LS_JSON.set('tw_cfg', { ...tw, name });

  const pp = LS_JSON.get<Record<string, unknown>>('pp2_cfg', { name: '', min: 0 });
  LS_JSON.set('pp2_cfg', { ...pp, name });

  return name;
}

// Science & Geography localStorage persistence
const SCI_PROG_KEY = 'office_lab_sci_prog';
const SCI_LOGS_KEY = 'office_lab_sci_logs';
const SCI_NOTES_KEY = 'office_lab_sci_notes';
const SCI_QUIZ_KEY = 'office_lab_sci_quiz';

export type SciCompletedStore = Partial<Record<ScienceLabId, string[]>>;
export type SciLogsStore = Record<string, Array<Array<string | number>>>;
export type SciNotesStore = Record<string, string>;
export type SciQuizStore = Partial<Record<ScienceLabId, { best: number; last: number; date: number }>>;

export function getCompletedExperiments(lab: ScienceLabId): string[] {
  const store = LS_JSON.get<SciCompletedStore>(SCI_PROG_KEY, {});
  const list = store[lab];
  return Array.isArray(list) ? list : [];
}

export function toggleExperimentCompleted(lab: ScienceLabId, expId: string, forceDone?: boolean): string[] {
  const store = LS_JSON.get<SciCompletedStore>(SCI_PROG_KEY, {});
  const current = new Set(Array.isArray(store[lab]) ? store[lab] : []);
  if (forceDone === true) {
    current.add(expId);
  } else if (forceDone === false) {
    current.delete(expId);
  } else if (current.has(expId)) {
    current.delete(expId);
  } else {
    current.add(expId);
  }
  const updated = Array.from(current);
  LS_JSON.set(SCI_PROG_KEY, { ...store, [lab]: updated });
  return updated;
}

export function getLabLogs(lab: ScienceLabId, expId: string): Array<Array<string | number>> {
  const store = LS_JSON.get<SciLogsStore>(SCI_LOGS_KEY, {});
  const arr = store[`${lab}:${expId}`];
  return Array.isArray(arr) ? arr : [];
}

export function appendLabLogs(
  lab: ScienceLabId,
  expId: string,
  newRows: Array<Array<string | number>>,
): Array<Array<string | number>> {
  const store = LS_JSON.get<SciLogsStore>(SCI_LOGS_KEY, {});
  const key = `${lab}:${expId}`;
  const prev = Array.isArray(store[key]) ? store[key] : [];
  const next = [...prev, ...newRows].slice(-40);
  LS_JSON.set(SCI_LOGS_KEY, { ...store, [key]: next });
  return next;
}

export function clearLabLogs(lab: ScienceLabId, expId: string): void {
  const store = LS_JSON.get<SciLogsStore>(SCI_LOGS_KEY, {});
  const key = `${lab}:${expId}`;
  const copy = { ...store };
  delete copy[key];
  LS_JSON.set(SCI_LOGS_KEY, copy);
}

export function getLabNote(lab: ScienceLabId, expId: string): string {
  const store = LS_JSON.get<SciNotesStore>(SCI_NOTES_KEY, {});
  return typeof store[`${lab}:${expId}`] === 'string' ? store[`${lab}:${expId}`] : '';
}

export function setLabNote(lab: ScienceLabId, expId: string, note: string): void {
  const store = LS_JSON.get<SciNotesStore>(SCI_NOTES_KEY, {});
  LS_JSON.set(SCI_NOTES_KEY, { ...store, [`${lab}:${expId}`]: note });
}

export function saveLabQuizScore(lab: ScienceLabId, scorePercent: number): void {
  const store = LS_JSON.get<SciQuizStore>(SCI_QUIZ_KEY, {});
  const prev = store[lab];
  const best = prev ? Math.max(prev.best, scorePercent) : scorePercent;
  LS_JSON.set(SCI_QUIZ_KEY, {
    ...store,
    [lab]: { best, last: scorePercent, date: Date.now() },
  });
}

const SCI_REPORT_KEY = 'office_lab_sci_reports';

export interface LabReportDraft {
  title: string;
  author: string;
  grade: string;
  toolsText: string;
  observations: string;
  conclusion: string;
  customImage?: string;
  updatedAt: number;
}

export function getLabReportDraft(lab: ScienceLabId, expId: string): Partial<LabReportDraft> {
  const store = LS_JSON.get<Record<string, Partial<LabReportDraft>>>(SCI_REPORT_KEY, {});
  return store[`${lab}:${expId}`] || {};
}

export function setLabReportDraft(
  lab: ScienceLabId,
  expId: string,
  draft: LabReportDraft,
): void {
  const store = LS_JSON.get<Record<string, LabReportDraft>>(SCI_REPORT_KEY, {});
  LS_JSON.set(SCI_REPORT_KEY, { ...store, [`${lab}:${expId}`]: draft });
}

const WORD_TASKS: Record<string, string[]> = {
  text: ['t1', 't2'],
  para: ['t1', 't2'],
  insert: ['t1', 't2'],
  layout: ['t1', 't2'],
};

const EXCEL_TASKS: Record<string, string[]> = {
  e1: ['t1', 't2'],
  e2: ['t1', 't2'],
  e3: ['t1', 't2'],
  e4: ['t1', 't2'],
  e5: ['t1', 't2'],
};

const PP_TASKS: Record<string, string[]> = {
  e1: ['t1', 't2'],
  e2: ['t1', 't2'],
  e3: ['t1', 't2'],
  e4: ['t1', 't2'],
  e5: ['t1', 't2'],
};

const SCIENCE_META: Record<ScienceLabId, { nameAr: string; stageRange: string; totalRecommended: number }> = {
  physics: {
    nameAr: 'مختبر الفيزياء',
    stageRange: 'الأول المتوسط — الثالث المتوسط + الإعدادية',
    totalRecommended: 12,
  },
  chemistry: {
    nameAr: 'مختبر الكيمياء',
    stageRange: 'الأول المتوسط — الثالث المتوسط + الإعدادية',
    totalRecommended: 9,
  },
  biology: {
    nameAr: 'مختبر الأحياء',
    stageRange: 'الأول المتوسط — الثالث المتوسط + الإعدادية',
    totalRecommended: 8,
  },
  geography: {
    nameAr: 'مختبر جغرافية العراق',
    stageRange: 'دليل المتوسطة + خريطة العراق 2D/3D',
    totalRecommended: 8,
  },
};

function calcStats(
  app: OfficeAppId,
  nameAr: string,
  nameEn: string,
  schema: Record<string, string[]>,
  progKey: string,
  histKey: string,
): { stats: AppProgressStats; hist: RecentHistoryEntry[] } {
  const prog = LS_JSON.get<Record<string, Record<string, unknown>>>(progKey, {});
  let totalTasks = 0;
  let doneTasks = 0;
  let scoreSum = 0;

  for (const [eid, tids] of Object.entries(schema)) {
    const ep = prog[eid] || {};
    for (const tid of tids) {
      totalTasks++;
      const val = ep[tid];
      let num: number | null = null;
      if (typeof val === 'number') {
        num = val;
      } else if (val && typeof val === 'object' && 'best' in val) {
        const b = (val as { best?: unknown }).best;
        if (typeof b === 'number') num = b;
      }
      if (num !== null) {
        doneTasks++;
        scoreSum += num;
      }
    }
  }

  const rawHist = LS_JSON.get<Array<{ exam?: string; task?: string; score?: number; date?: number }>>(
    histKey,
    [],
  );
  const hist: RecentHistoryEntry[] = Array.isArray(rawHist)
    ? rawHist
        .filter((r) => typeof r.score === 'number' && typeof r.date === 'number')
        .map((r) => ({
          app,
          exam: r.exam || '',
          task: r.task || '',
          score: r.score || 0,
          date: r.date || 0,
        }))
    : [];

  return {
    stats: {
      app,
      nameAr,
      nameEn,
      doneTasks,
      totalTasks,
      avgScore: doneTasks > 0 ? Math.round(scoreSum / doneTasks) : 0,
      overallPercent: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
      examsCount: Object.keys(schema).length,
      lastScore: hist.length > 0 ? hist[0].score : null,
    },
    hist,
  };
}

function calcScienceStats(): Record<ScienceLabId, ScienceLabProgressStats> {
  const prog = LS_JSON.get<SciCompletedStore>(SCI_PROG_KEY, {});
  const logs = LS_JSON.get<SciLogsStore>(SCI_LOGS_KEY, {});
  const quiz = LS_JSON.get<SciQuizStore>(SCI_QUIZ_KEY, {});

  const result = {} as Record<ScienceLabId, ScienceLabProgressStats>;
  (Object.keys(SCIENCE_META) as ScienceLabId[]).forEach((lab) => {
    const meta = SCIENCE_META[lab];
    const doneArr = Array.isArray(prog[lab]) ? prog[lab] : [];
    const completedCount = doneArr.length;
    const prefix = `${lab}:`;
    let savedLogsCount = 0;
    Object.entries(logs).forEach(([k, rows]) => {
      if (k.startsWith(prefix) && Array.isArray(rows)) savedLogsCount += rows.length;
    });
    result[lab] = {
      lab,
      nameAr: meta.nameAr,
      stageRange: meta.stageRange,
      completedCount,
      totalRecommended: meta.totalRecommended,
      percent: Math.min(100, Math.round((completedCount / meta.totalRecommended) * 100)),
      savedLogsCount,
      quizBest: quiz[lab]?.best ?? null,
    };
  });
  return result;
}

export function computeLabProgress(): LabProgressSummary {
  const w = calcStats('word', 'معالج النصوص', 'Word', WORD_TASKS, 'tw_prog', 'tw_hist2');
  const x = calcStats('excel', 'الجداول الإلكترونية', 'Excel', EXCEL_TASKS, 'xl_prog', 'xl_hist');
  const p = calcStats('powerpoint', 'العروض التقديمية', 'PowerPoint', PP_TASKS, 'pp2_prog', 'pp2_hist');
  const science = calcScienceStats();

  const totalDone = w.stats.doneTasks + x.stats.doneTasks + p.stats.doneTasks;
  const totalTasks = w.stats.totalTasks + x.stats.totalTasks + p.stats.totalTasks;
  const totalPercent = totalTasks > 0 ? Math.round((totalDone / totalTasks) * 100) : 0;

  const weightedSum =
    w.stats.avgScore * w.stats.doneTasks +
    x.stats.avgScore * x.stats.doneTasks +
    p.stats.avgScore * p.stats.doneTasks;
  const overallAvgScore = totalDone > 0 ? Math.round(weightedSum / totalDone) : 0;

  const sciValues = Object.values(science);
  const scienceCompleted = sciValues.reduce((s, v) => s + v.completedCount, 0);
  const scienceTotal = sciValues.reduce((s, v) => s + v.totalRecommended, 0);
  const sciencePercent =
    scienceTotal > 0 ? Math.min(100, Math.round((scienceCompleted / scienceTotal) * 100)) : 0;

  const recent = [...w.hist, ...x.hist, ...p.hist]
    .sort((a, b) => b.date - a.date)
    .slice(0, 8);

  return {
    word: w.stats,
    excel: x.stats,
    powerpoint: p.stats,
    science,
    totalDone,
    totalTasks,
    totalPercent,
    overallAvgScore,
    scienceCompleted,
    scienceTotal,
    sciencePercent,
    recent,
  };
}

export const SHORTCUTS: ShortcutItem[] = [
  // Word shortcuts
  { id: 'w-b', app: 'word', keys: 'Ctrl + B', title: 'خط غامق (Bold)', desc: 'تطبيق أو إلغاء الخط العريض على النص المحدد.', category: 'التنسيق' },
  { id: 'w-i', app: 'word', keys: 'Ctrl + I', title: 'خط مائل (Italic)', desc: 'إمالة النص المحدد لإبراز العناوين والمصطلحات.', category: 'التنسيق' },
  { id: 'w-u', app: 'word', keys: 'Ctrl + U', title: 'تسطير (Underline)', desc: 'إضافة خط سفلي أسفل الكلمات المحددة.', category: 'التنسيق' },
  { id: 'w-f', app: 'word', keys: 'Ctrl + F', title: 'بحث في المستند', desc: 'فتح نافذة البحث للانتقال السريع لأي كلمة.', category: 'التحرير' },
  { id: 'w-h', app: 'word', keys: 'Ctrl + H', title: 'بحث واستبدال', desc: 'استبدال كلمة أو عبارة في كامل المستند دفعة واحدة.', category: 'التحرير' },
  { id: 'w-s', app: 'word', keys: 'Ctrl + S', title: 'حفظ المستند', desc: 'تصدير وحفظ المستند فوراً بصيغة HTML أو Word.', category: 'ملف' },
  { id: 'w-p', app: 'word', keys: 'Ctrl + P', title: 'طباعة المستند', desc: 'معاينة وطباعة صفحات المستند بإعدادات A4.', category: 'ملف' },
  { id: 'w-z', app: 'word', keys: 'Ctrl + Z / Y', title: 'تراجع وإعادة', desc: 'التراجع عن آخر تعديل أو إعادته بسرعة.', category: 'التحرير' },
  { id: 'w-tab', app: 'word', keys: 'Tab', title: 'إدراج مسافة بادئة', desc: 'إضافة فراغ منسق في بداية السطر أو الانتقال داخل الجدول.', category: 'الفقرة' },

  // Excel shortcuts
  { id: 'x-f2', app: 'excel', keys: 'F2', title: 'تحرير الخلية النشطة', desc: 'الدخول لوضع تعديل النص أو الصيغة داخل الخلية.', category: 'التحرير' },
  { id: 'x-enter', app: 'excel', keys: 'Enter / Tab', title: 'تثبيت والانتقال', desc: 'حفظ قيمة الخلية والانتقال للأسفل (Enter) أو للعمود التالي (Tab).', category: 'التنقل' },
  { id: 'x-arrows', app: 'excel', keys: 'Shift + الأسهم', title: 'توسيع التحديد', desc: 'تحديد نطاق خلايا متجاورة لإدراج دالة أو تنسيق جماعي.', category: 'التحديد' },
  { id: 'x-b', app: 'excel', keys: 'Ctrl + B / I / U', title: 'تنسيق سريع للخلايا', desc: 'تطبيق الغامق أو المائل أو التسطير على النطاق المحدد.', category: 'التنسيق' },
  { id: 'x-c', app: 'excel', keys: 'Ctrl + C / V / X', title: 'نسخ ولصق مع الصيغ', desc: 'نسخ الخلايا مع تحديث مراجع الصيغ تلقائياً عند اللصق.', category: 'الحافظة' },
  { id: 'x-f', app: 'excel', keys: 'Ctrl + F', title: 'بحث واستبدال بالجدول', desc: 'العثور على قيم أو دوال محددة داخل ورقة العمل.', category: 'التحرير' },
  { id: 'x-s', app: 'excel', keys: 'Ctrl + S', title: 'تصدير Excel (.xlsx)', desc: 'حفظ المصنف كاملاً كملف إكسل حقيقي بصيغة xlsx.', category: 'ملف' },
  { id: 'x-del', app: 'excel', keys: 'Delete', title: 'مسح محتوى الخلايا', desc: 'حذف القيم والصيغ من النطاق المحدد مع إبقاء التنسيق.', category: 'التحرير' },

  // PowerPoint shortcuts
  { id: 'p-f5', app: 'powerpoint', keys: 'F5', title: 'بدء عرض الشرائح', desc: 'تشغيل العرض التقديمي بملء الشاشة من الشريحة الأولى.', category: 'العرض' },
  { id: 'p-nav', app: 'powerpoint', keys: '← / Enter / Space', title: 'التالي في العرض', desc: 'إظهار الحركة التالية أو الانتقال للشريحة التالية أثناء العرض.', category: 'العرض' },
  { id: 'p-back', app: 'powerpoint', keys: '→ (يمين)', title: 'العودة للشريحة السابقة', desc: 'الرجوع شريحة واحدة للخلف أثناء عرض الشرائح (RTL).', category: 'العرض' },
  { id: 'p-esc', app: 'powerpoint', keys: 'Esc', title: 'إنهاء العرض أو التحديد', desc: 'الخروج من وضع عرض الشرائح أو إغلاق النوافذ.', category: 'العرض' },
  { id: 'p-del', app: 'powerpoint', keys: 'Delete', title: 'حذف العنصر المحدد', desc: 'حذف مربع النص أو الشكل أو الصورة المحددة من الشريحة.', category: 'الشرائح' },
  { id: 'p-s', app: 'powerpoint', keys: 'Ctrl + S', title: 'حفظ العرض (.json)', desc: 'تنزيل نسخة قابلة لإعادة الفتح والتعديل لاحقاً.', category: 'ملف' },

  // Science & Geography Lab shortcuts
  { id: 'ph-space', app: 'physics', keys: 'Space', title: 'تشغيل / إيقاف الدوائر', desc: 'بدء أو إيقاف المحاكاة الكهربائية فوراً في مختبر الدوائر.', category: 'مختبر الدوائر' },
  { id: 'ph-rot', app: 'physics', keys: 'R', title: 'تدوير العنصر الكهربائي', desc: 'تدوير المقاومة أو البطارية أو المغناطيس 90° على لوحة التوصيل.', category: 'مختبر الدوائر' },
  { id: 'ph-del', app: 'physics', keys: 'Delete', title: 'حذف العنصر أو السلك', desc: 'إزالة المكوّن المحدد أو السلك في محاكي الدوائر الكهربائية.', category: 'مختبر الدوائر' },
  { id: 'ch-3d', app: 'chemistry', keys: 'اسحب / قرّب بإصبعين', title: 'تحريك المجسمات الذرية 3D', desc: 'تدوير الجزيئات والجدول الدوري ثلاثي الأبعاد والتكبير باللمس أو الفأرة.', category: 'عرض 3D' },
  { id: 'bio-mic', app: 'biology', keys: '40× – 1000×', title: 'عدسات المجهر الضوئي', desc: 'تبديل قوة التكبير والضبط الدقيق للرؤية داخل شرائح الأحياء.', category: 'المجهر' },
  { id: 'geo-3d', app: 'geography', keys: '2D ↔ 3D', title: 'التبديل بين الخريطة والتضاريس', desc: 'الانتقال بين خريطة المحافظات الـ18 ومجسم التضاريس ثلاثي الأبعاد.', category: 'الخرائط' },
];

export const TIPS: TipItem[] = [
  {
    id: 'tip-gen-1',
    app: 'general',
    title: 'تخزين تلقائي في متصفحك لكل مختبر',
    body: 'تُحفظ قراءات التجارب العلمية، استنتاجاتك، دوائرك الكهربائية، ونتائج اختبارات الأوفيس والخرائط تلقائياً في localStorage دون الحاجة للاتصال بالإنترنت.',
  },
  {
    id: 'tip-word-1',
    app: 'word',
    title: 'استخدم الأنماط قبل المحاذاة',
    body: 'عند تطبيق نمط «عنوان 1» ثم توسيطه تحصل على بنية مستند احترافية، ولا تنسَ أن تظليل رأس الجدول يجعل قراءة البيانات أوضح.',
  },
  {
    id: 'tip-excel-1',
    app: 'excel',
    title: 'ثبّت المرجع بعلامة $ عند السحب',
    body: 'عند حساب نسبة مئوية من إجمالي ثابت مثل B8، اكتب $B$8 في الصيغة حتى لا يتغير المرجع عند سحب مقبض التعبئة للأسفل.',
  },
  {
    id: 'tip-pp-1',
    app: 'powerpoint',
    title: 'القاعدة الذهبية في تصميم الشرائح',
    body: 'اجعل كل شريحة تحمل فكرة واحدة واضحة مع خط لا يقل عن 24 للنص و40+ للعنوان، واستخدم ملاحظات المتحدث للتفاصيل الإضافية.',
  },
  {
    id: 'tip-phy-1',
    app: 'physics',
    title: 'سجّل قراءاتك واطبع تقرير التجربة',
    body: 'في تجارب الفيزياء من الأول المتوسط إلى السادس الإعدادي، اضغط «سجّل القراءة» بعد كل تعديل في المتغيرات لتبني جدول قياسات متكامل ثم اطبع التقرير.',
  },
  {
    id: 'tip-chem-1',
    app: 'chemistry',
    title: 'راقب نقطة التكافؤ في التسحيح',
    body: 'عند إضافة NaOH إلى HCl في تجربة التسحيح، أضف قطرات بطيئة قرب pH = 7 لملاحظة القفزة الحادة وتغير لون دليل الفينولفثالين.',
  },
  {
    id: 'tip-bio-1',
    app: 'biology',
    title: 'اضبط البؤرة الدقيقة بعد التكبير',
    body: 'في المجهر الضوئي الافتراضي، ابدأ بعدسة 40× ثم انتقل إلى 400× واضبط منزلق التوضيح الدقيق لترى النواة والبلاستيدات بوضوح.',
  },
  {
    id: 'tip-geo-1',
    app: 'geography',
    title: 'قارن طبقات الأنهار بالتضاريس 3D',
    body: 'فعّل طبقة الأنهار والسدود على الخريطة ثم انتقل لوضع التضاريس 3D لترى كيف ينحدر نهرا دجلة والفرات من الشمال نحو السهل الرسوبي وشط العرب.',
  },
];

export function getDynamicTip(progress: LabProgressSummary, studentName: string): TipItem {
  const namePrefix = studentName ? `يا ${studentName}، ` : '';
  if (progress.totalDone === 0 && progress.scienceCompleted === 0) {
    return {
      id: 'dyn-start',
      app: 'general',
      title: `${namePrefix}ابدأ رحلتك في المختبر المتكامل`,
      body: 'اختر بين مختبرات العلوم التفاعلية (الفيزياء، الكيمياء، الأحياء، جغرافية العراق 2D/3D) أو مختبرات الأوفيس العملية — جميع تجاربك ودرجاتك تُحفظ تلقائياً.',
    };
  }
  const apps = [progress.word, progress.excel, progress.powerpoint];
  const incomplete = apps.filter((a) => a.doneTasks < a.totalTasks);
  if (incomplete.length === 0 && progress.sciencePercent >= 100) {
    return {
      id: 'dyn-master',
      app: 'general',
      title: `أحسنت ${namePrefix}أتممت المسارات العملية بامتياز!`,
      body: `معدلك في الأوفيس ${progress.overallAvgScore}% وأنجزت ${progress.scienceCompleted} تجربة علمية. واصل استكشاف محاكي الدوائر والمجسمات ثلاثية الأبعاد.`,
    };
  }
  if (progress.scienceCompleted < 4) {
    return {
      id: 'dyn-sci',
      app: 'physics',
      title: `${namePrefix}جرّب المختبرات العلمية ثلاثية الأبعاد`,
      body: 'ادخل إلى مختبر الفيزياء أو الكيمياء أو الأحياء أو جغرافية العراق وأتمم تجربتك الأولى وسجّل قراءاتك لتحديث سجل التقدم.',
    };
  }
  const lowest = [...incomplete].sort((a, b) => a.overallPercent - b.overallPercent)[0];
  if (lowest) {
    const appTips = TIPS.filter((t) => t.app === lowest.app);
    const chosen = appTips[progress.totalDone % appTips.length] || TIPS[0];
    return {
      id: `dyn-${lowest.app}`,
      app: lowest.app,
      title: `${namePrefix}توصية لمسارك في ${lowest.nameEn}: ${chosen.title}`,
      body: `${chosen.body} (أنجزت حتى الآن ${lowest.doneTasks} من ${lowest.totalTasks} مهام في ${lowest.nameEn}).`,
    };
  }
  return TIPS[0];
}
