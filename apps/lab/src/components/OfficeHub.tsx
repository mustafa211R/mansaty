import React, { useMemo, useState } from 'react';
import {
  Atom,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Compass,
  Dna,
  Edit3,
  FlaskConical,
  Globe2,
  GraduationCap,
  Keyboard,
  Lightbulb,
  Moon,
  Play,
  Search,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AppProgressStats,
  getDynamicTip,
  LabAppId,
  LabProgressSummary,
  OfficeAppId,
  ScienceLabId,
  SHORTCUTS,
  TIPS,
} from '../data/officeMeta';

export interface OfficeHubProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  progress: LabProgressSummary;
  dark: boolean;
  onToggleDark: () => void;
  onOpenApp: (app: LabAppId, openExams?: boolean) => void;
}

interface ProgramMeta {
  id: OfficeAppId;
  badge: string;
  titleEn: string;
  titleAr: string;
  subtitle: string;
  accentHex: string;
  softBgClass: string;
  badgeTextClass: string;
  barClass: string;
  hoverBorderClass: string;
  btnClass: string;
}

const PROGRAMS: ProgramMeta[] = [
  {
    id: 'word',
    badge: 'W',
    titleEn: 'Word',
    titleAr: 'معالج النصوص',
    subtitle: 'كتابة وتنسيق المستندات، الجداول، التعداد، وإعدادات الصفحة A4.',
    accentHex: '#2b579a',
    softBgClass: 'bg-[#DCEBFA] dark:bg-[#1e3a5f]/50',
    badgeTextClass: 'text-[#2b579a] dark:text-[#7fb3ff]',
    barClass: 'bg-[#2b579a]',
    hoverBorderClass: 'hover:border-[#2b579a] dark:hover:border-[#5b8fd9]',
    btnClass: 'bg-[#2b579a] hover:bg-[#1f4178] text-white',
  },
  {
    id: 'excel',
    badge: 'X',
    titleEn: 'Excel',
    titleAr: 'الجداول الإلكترونية',
    subtitle: 'المعادلات والصيغ، المراجع المطلقة، التنسيق الشرطي، والرسوم البيانية.',
    accentHex: '#107c41',
    softBgClass: 'bg-[#D9F2E3] dark:bg-[#14432a]/60',
    badgeTextClass: 'text-[#107c41] dark:text-[#6ee7a8]',
    barClass: 'bg-[#107c41]',
    hoverBorderClass: 'hover:border-[#107c41] dark:hover:border-[#34d399]',
    btnClass: 'bg-[#107c41] hover:bg-[#0b5d31] text-white',
  },
  {
    id: 'powerpoint',
    badge: 'P',
    titleEn: 'PowerPoint',
    titleAr: 'العروض التقديمية',
    subtitle: 'تصميم الشرائح، السمات، الأشكال الذكية، الانتقالات، والعرض التفاعلي.',
    accentHex: '#c43e1c',
    softBgClass: 'bg-[#FBE0D6] dark:bg-[#5c2313]/50',
    badgeTextClass: 'text-[#c43e1c] dark:text-[#fca58a]',
    barClass: 'bg-[#c43e1c]',
    hoverBorderClass: 'hover:border-[#c43e1c] dark:hover:border-[#f8835e]',
    btnClass: 'bg-[#c43e1c] hover:bg-[#9c2f13] text-white',
  },
];

interface ScienceLabCardMeta {
  id: ScienceLabId;
  titleAr: string;
  stageRange: string;
  subtitle: string;
  modeBadge: string;
  icon: React.ComponentType<{ className?: string }>;
  softBgClass: string;
  iconTextClass: string;
  barClass: string;
  hoverBorderClass: string;
  btnClass: string;
}

const SCIENCE_LABS: ScienceLabCardMeta[] = [
  {
    id: 'physics',
    titleAr: 'مختبر الفيزياء',
    stageRange: 'الأول المتوسط — السادس الإعدادي',
    subtitle: 'الميكانيكا، الصوت، البصريات، المقذوفات، محاكي الدوائر الكهربائية MNA، والذرة والبلازما 3D.',
    modeBadge: '2D + 3D',
    icon: Atom,
    softBgClass: 'bg-sky-100 dark:bg-sky-950/60',
    iconTextClass: 'text-sky-700 dark:text-sky-300',
    barClass: 'bg-sky-600',
    hoverBorderClass: 'hover:border-sky-500 dark:hover:border-sky-400',
    btnClass: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  {
    id: 'chemistry',
    titleAr: 'مختبر الكيمياء',
    stageRange: 'الأول المتوسط — السادس الإعدادي',
    subtitle: 'الجدول الدوري 3D، أشكال VSEPR، موازنة المعادلات، الغازات، التسحيح pH، والخلايا الغلفانية.',
    modeBadge: '2D + 3D',
    icon: FlaskConical,
    softBgClass: 'bg-violet-100 dark:bg-violet-950/60',
    iconTextClass: 'text-violet-700 dark:text-violet-300',
    barClass: 'bg-violet-600',
    hoverBorderClass: 'hover:border-violet-500 dark:hover:border-violet-400',
    btnClass: 'bg-violet-600 hover:bg-violet-700 text-white',
  },
  {
    id: 'biology',
    titleAr: 'مختبر الأحياء',
    stageRange: 'المتوسطة والثانوية',
    subtitle: 'تشريح الخلية 3D، المجهر الضوئي حتى 1000×، القلب والإنزيمات، البناء الضوئي، ومربع بانيت والدم.',
    modeBadge: '2D + 3D',
    icon: Dna,
    softBgClass: 'bg-emerald-100 dark:bg-emerald-950/60',
    iconTextClass: 'text-emerald-700 dark:text-emerald-300',
    barClass: 'bg-emerald-600',
    hoverBorderClass: 'hover:border-emerald-500 dark:hover:border-emerald-400',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  {
    id: 'geography',
    titleAr: 'مختبر جغرافية العراق',
    stageRange: 'المحافظات الـ18 والتضاريس',
    subtitle: 'خريطة تفاعلية بـ6 طبقات، تضاريس العراق 3D مع مستوى الماء، الأنهار والسدود، وتحدي الخريطة.',
    modeBadge: '2D + 3D',
    icon: Globe2,
    softBgClass: 'bg-amber-100 dark:bg-amber-950/60',
    iconTextClass: 'text-amber-700 dark:text-amber-300',
    barClass: 'bg-amber-600',
    hoverBorderClass: 'hover:border-amber-500 dark:hover:border-amber-400',
    btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
];

type FilterTab = 'all' | LabAppId;

function formatDateAr(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ar-IQ', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function OfficeHub({
  studentName,
  onStudentNameChange,
  progress,
  dark,
  onToggleDark,
  onOpenApp,
}: OfficeHubProps) {
  const [nameModalOpen, setNameModalOpen] = useState<boolean>(() => !studentName.trim());
  const [nameDraft, setNameDraft] = useState<string>(studentName);
  const [nameError, setNameError] = useState<string>('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [shortcutQuery, setShortcutQuery] = useState<string>('');

  const dynamicTip = useMemo(
    () => getDynamicTip(progress, studentName),
    [progress, studentName],
  );

  const filteredShortcuts = useMemo(() => {
    const q = shortcutQuery.trim().toLowerCase();
    return SHORTCUTS.filter((item) => {
      if (filterTab !== 'all' && item.app !== filterTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.keys.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [filterTab, shortcutQuery]);

  const filteredTips = useMemo(() => {
    return TIPS.filter((t) => {
      if (filterTab === 'all') return true;
      return t.app === filterTab || t.app === 'general';
    });
  }, [filterTab]);

  const handleOpenNameEdit = () => {
    setNameDraft(studentName);
    setNameError('');
    setNameModalOpen(true);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) {
      setNameError('يرجى كتابة اسمك لحفظ التقدم والاختبارات.');
      return;
    }
    onStudentNameChange(cleaned);
    setNameError('');
    setNameModalOpen(false);
  };

  const statsMap: Record<OfficeAppId, AppProgressStats> = {
    word: progress.word,
    excel: progress.excel,
    powerpoint: progress.powerpoint,
  };

  const getAppLabel = (app: LabAppId) => {
    switch (app) {
      case 'word':
        return 'Word';
      case 'excel':
        return 'Excel';
      case 'powerpoint':
        return 'PowerPoint';
      case 'physics':
        return 'الفيزياء';
      case 'chemistry':
        return 'الكيمياء';
      case 'biology':
        return 'الأحياء';
      case 'geography':
        return 'جغرافية العراق';
    }
  };

  const getAppTagClass = (app: LabAppId) => {
    switch (app) {
      case 'word':
        return 'bg-[#DCEBFA] text-[#1e40af] dark:bg-[#1e3a5f] dark:text-[#93c5fd]';
      case 'excel':
        return 'bg-[#D9F2E3] text-[#065f46] dark:bg-[#14432a] dark:text-[#6ee7b7]';
      case 'powerpoint':
        return 'bg-[#FBE0D6] text-[#9a3412] dark:bg-[#5c2313] dark:text-[#fdba74]';
      case 'physics':
        return 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200';
      case 'chemistry':
        return 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200';
      case 'biology':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200';
      case 'geography':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200';
    }
  };

  return (
    <div className="h-[100dvh] w-full overflow-y-auto xl-scroll bg-[#0F4C5C] dark:bg-[#08242c] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Teal Hero Band */}
      <div className="relative overflow-hidden bg-[#0F4C5C] dark:bg-[#08242c] text-white shrink-0">
        {/* Decorative concentric rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-12 w-72 h-72 rounded-full border border-white/15"
        >
          <div className="absolute inset-12 rounded-full border border-white/10" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-7 relative z-10">
          {/* Appbar */}
          <header className="flex flex-wrap items-center justify-between gap-3 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center font-bold text-lg tracking-tight shrink-0">
                OL
              </div>
              <div>
                <div className="text-base font-bold leading-tight flex items-center gap-2">
                  <span>office_lab</span>
                  <span className="text-xs font-normal text-white/75 hidden sm:inline">
                    مختبر الحاسوب والعلوم الافتراضي
                  </span>
                </div>
                <div className="text-xs text-white/75">
                  بيئة تدريب للأوفيس ومختبرات علمية وجغرافية 2D / 3D
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenNameEdit}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                title="تعديل اسم الطالب"
              >
                <UserCheck className="w-4 h-4 text-[#F2A541]" />
                <span>{studentName ? studentName : 'أدخل اسمك'}</span>
                <Edit3 className="w-3.5 h-3.5 opacity-75" />
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                className="w-10 h-10 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                aria-label={dark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
                title={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
              >
                {dark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Hero Title + Live Overall Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-6">
              <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                {studentName ? `أهلاً بك يا ${studentName}` : 'مختبر الحاسوب والعلوم الافتراضي'}
              </h1>
              <p className="mt-2.5 text-xs sm:text-base text-white/85 leading-relaxed max-w-xl">
                منصة متكاملة للتدريب العملي على برامج الأوفيس واستكشاف مختبرات الفيزياء والكيمياء
                والأحياء وجغرافية العراق بتقنيات 2D و3D مع حفظ تلقائي لتقدمك وتقاريرك.
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[11px] text-white/75 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D8F0E8] shrink-0" />
                  <span>مهام الأوفيس</span>
                </div>
                <div className="mt-1 text-lg sm:text-xl font-bold font-mono-num">
                  {progress.totalDone}
                  <span className="text-xs font-normal text-white/70">/{progress.totalTasks}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[11px] text-white/75 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>تجارب المختبرات</span>
                </div>
                <div className="mt-1 text-lg sm:text-xl font-bold font-mono-num">
                  {progress.scienceCompleted}
                  <span className="text-xs font-normal text-white/70">/{progress.scienceTotal}</span>
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[11px] text-white/75 flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-[#F2A541] shrink-0" />
                  <span>إنجاز المختبرات</span>
                </div>
                <div className="mt-1 text-lg sm:text-xl font-bold font-mono-num">
                  {progress.sciencePercent}%
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-3">
                <div className="text-[11px] text-white/75 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>معدل الأوفيس</span>
                </div>
                <div className="mt-1 text-lg sm:text-xl font-bold font-mono-num">
                  {progress.totalDone > 0 ? `${progress.overallAvgScore}%` : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main White / Slate Workspace Sheet */}
      <main className="flex-1 bg-slate-50 dark:bg-slate-950 rounded-t-[28px] border-t border-white/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 sm:py-9 space-y-8">
          {/* Dynamic Personalized Tip Banner */}
          <section
            aria-label="نصيحة ذكية حسب تقدمك"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>توجيه ديناميكي حسب تقدمك</span>
                </div>
                <h2 className="mt-0.5 text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {dynamicTip.title}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {dynamicTip.body}
                </p>
              </div>
            </div>

            {dynamicTip.app !== 'general' && (
              <button
                type="button"
                onClick={() => {
                  const isOffice =
                    dynamicTip.app === 'word' ||
                    dynamicTip.app === 'excel' ||
                    dynamicTip.app === 'powerpoint';
                  onOpenApp(dynamicTip.app as LabAppId, isOffice);
                }}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3642] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>متابعة {getAppLabel(dynamicTip.app as LabAppId)}</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
          </section>

          {/* 4 Interactive Science & Geography Labs Grid */}
          <section aria-label="المختبرات العلمية والجغرافية التفاعلية">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  المختبرات العلمية والجغرافية التفاعلية (2D / 3D)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  رسوميات وتجارب افتراضية متكاملة للمرحلتين المتوسطة والإعدادية متوافقة مع الهاتف والآيباد والحاسوب
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60">
                تخزين تلقائي في المتصفح
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SCIENCE_LABS.map((lab) => {
                const st = progress.science[lab.id];
                const Icon = lab.icon;
                return (
                  <article
                    key={lab.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col transition-all duration-150 shadow-xs hover:shadow-md ${lab.hoverBorderClass}`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${lab.softBgClass} ${lab.iconTextClass}`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                            {lab.titleAr}
                          </h3>
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                            {lab.stageRange}
                          </div>
                        </div>
                      </div>

                      <span
                        dir="ltr"
                        className="text-[10px] font-bold font-mono-num px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0"
                      >
                        {lab.modeBadge}
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                      {lab.subtitle}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-slate-400">
                          المنجز:{' '}
                          <strong className="font-mono-num text-slate-900 dark:text-slate-100">
                            {st.completedCount}/{st.totalRecommended}
                          </strong>
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {st.quizBest !== null ? (
                            <>
                              أفضل تحدٍ:{' '}
                              <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                                {st.quizBest}%
                              </strong>
                            </>
                          ) : (
                            <>
                              القراءات:{' '}
                              <strong className="font-mono-num text-slate-900 dark:text-slate-100">
                                {st.savedLogsCount}
                              </strong>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${lab.barClass}`}
                          style={{ width: `${st.percent}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenApp(lab.id, false)}
                      className={`mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${lab.btnClass}`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>فتح المختبر</span>
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3 Programs Grid */}
          <section aria-label="برامج الأوفيس">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                اختر البرنامج
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                جميع الملفات والدرجات تُحفظ تلقائياً في متصفحك
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PROGRAMS.map((prog) => {
                const st = statsMap[prog.id];
                return (
                  <article
                    key={prog.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 flex flex-col transition-all duration-150 shadow-xs hover:shadow-md ${prog.hoverBorderClass}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-extrabold font-serif shrink-0 ${prog.softBgClass} ${prog.badgeTextClass}`}
                          aria-hidden="true"
                        >
                          {prog.badge}
                        </div>
                        <div>
                          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                            {prog.titleEn}
                          </h3>
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {prog.titleAr}
                          </div>
                        </div>
                      </div>

                      <div className="text-left">
                        <div className="text-sm font-bold font-mono-num text-slate-900 dark:text-slate-100">
                          {st.overallPercent}%
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          إنجاز
                        </div>
                      </div>
                    </div>

                    <p className="mt-3.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed min-h-[42px]">
                      {prog.subtitle}
                    </p>

                    {/* Progress Bar */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          المهام:{' '}
                          <strong className="font-mono-num text-slate-900 dark:text-slate-100">
                            {st.doneTasks}/{st.totalTasks}
                          </strong>
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          المعدل:{' '}
                          <strong className="font-mono-num text-slate-900 dark:text-slate-100">
                            {st.doneTasks > 0 ? `${st.avgScore}%` : 'لم يبدأ'}
                          </strong>
                        </span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${prog.barClass}`}
                          style={{ width: `${st.overallPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenApp(prog.id, false)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${prog.btnClass}`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>فتح البرنامج</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenApp(prog.id, true)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>الاختبار العملي</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Shortcuts & Tips Explorer */}
          <section
            aria-label="قائمة الاختصارات والنصائح"
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-[#0F4C5C] dark:text-[#67c4dc]" />
                  <span>دليل الاختصارات والنصائح العملية</span>
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  استعرض أهم اختصارات لوحة المفاتيح ونصائح العمل السريع لكل برنامج.
                </p>
              </div>

              {/* Program Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'word', label: 'Word' },
                    { id: 'excel', label: 'Excel' },
                    { id: 'powerpoint', label: 'PowerPoint' },
                    { id: 'physics', label: 'الفيزياء' },
                    { id: 'chemistry', label: 'الكيمياء' },
                    { id: 'biology', label: 'الأحياء' },
                    { id: 'geography', label: 'جغرافية العراق' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      filterTab === tab.id
                        ? 'bg-[#0F4C5C] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Shortcuts Column */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    اختصارات لوحة المفاتيح ({filteredShortcuts.length})
                  </h3>
                  <div className="relative w-52 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={shortcutQuery}
                      onChange={(e) => setShortcutQuery(e.target.value)}
                      placeholder="ابحث عن اختصار أو وظيفة..."
                      className="w-full pr-8 pl-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0F4C5C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto xl-scroll pl-1">
                  {filteredShortcuts.length === 0 ? (
                    <div className="sm:col-span-2 py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                      لا توجد اختصارات مطابقة لبحثك.
                    </div>
                  ) : (
                    filteredShortcuts.map((sc) => (
                      <div
                        key={sc.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getAppTagClass(sc.app)}`}
                              >
                                {getAppLabel(sc.app)}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {sc.category}
                              </span>
                            </div>
                            <div className="mt-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                              {sc.title}
                            </div>
                          </div>
                          <kbd
                            dir="ltr"
                            className="shrink-0 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] font-mono-num font-semibold text-slate-800 dark:text-slate-200 shadow-2xs"
                          >
                            {sc.keys}
                          </kbd>
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          {sc.desc}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Tips Column */}
              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#0F4C5C] dark:text-[#67c4dc]" />
                  <span>نصائح وإرشادات ({filteredTips.length})</span>
                </h3>

                <div className="space-y-2.5 max-h-[380px] overflow-y-auto xl-scroll pl-1">
                  {filteredTips.map((tip) => (
                    <div
                      key={tip.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {tip.app === 'general' ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            عام
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getAppTagClass(tip.app)}`}
                          >
                            {getAppLabel(tip.app)}
                          </span>
                        )}
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {tip.title}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {tip.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Recent Exam Activity */}
          {progress.recent.length > 0 && (
            <section
              aria-label="سجل المحاولات الأخيرة"
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs"
            >
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-3.5">
                <Clock className="w-4 h-4 text-[#0F4C5C] dark:text-[#67c4dc]" />
                <span>آخر الاختبارات المسجلة</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {progress.recent.map((entry, idx) => (
                  <button
                    key={`${entry.app}-${entry.date}-${idx}`}
                    type="button"
                    onClick={() => onOpenApp(entry.app, true)}
                    className="text-right rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 p-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${getAppTagClass(entry.app)}`}
                      >
                        {getAppLabel(entry.app)}
                      </span>
                      <span
                        className={`text-xs font-bold font-mono-num ${
                          entry.score >= 80
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : entry.score >= 50
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {entry.score}%
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {entry.exam || 'اختبار عملي'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {entry.task ? entry.task : 'الاختبار الكامل'} · {formatDateAr(entry.date)}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Footer */}
          <footer className="pt-2 safe-bottom-bar pb-[max(1rem,env(safe-area-inset-bottom,0px))] text-center text-xs text-slate-500 dark:text-slate-400">
            مختبر الحاسوب والعلوم التفاعلي <strong className="text-slate-700 dark:text-slate-200">office_lab</strong>
          </footer>
        </div>
      </main>

      {/* Student Name Modal */}
      {nameModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-name-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="bg-[#0F4C5C] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-[#F2A541]" />
                <h2 id="student-name-modal-title" className="text-base font-bold">
                  {studentName ? 'تعديل اسم المتدرب' : 'مرحباً بك في office_lab'}
                </h2>
              </div>
              {studentName && (
                <button
                  type="button"
                  onClick={() => setNameModalOpen(false)}
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleSaveName} className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                أدخل اسمك الكامل ليتم حفظه في متصفحك وربطه تلقائياً بتقدمك وتقاريرك في برامج{' '}
                <strong>Word</strong> و<strong>Excel</strong> و<strong>PowerPoint</strong> ومختبرات{' '}
                <strong>الفيزياء والكيمياء والأحياء وجغرافية العراق</strong>.
              </p>

              <div>
                <label
                  htmlFor="office-lab-student-input"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  الاسم الكامل
                </label>
                <input
                  id="office-lab-student-input"
                  type="text"
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="مثال: أحمد علي محمد"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0F4C5C]"
                />
                {nameError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {nameError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {studentName ? (
                  <button
                    type="button"
                    onClick={() => setNameModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    إلغاء
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNameModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                  >
                    تخطي الآن
                  </button>
                )}

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0F4C5C] hover:bg-[#0A3642] text-white cursor-pointer"
                >
                  حفظ والمتابعة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
