import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpAZ,
  BarChart3,
  Bold,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Columns3,
  Combine,
  Copy,
  Eraser,
  Eye,
  FilePlus2,
  Filter,
  FilterX,
  Grid3x3,
  Highlighter,
  Italic,
  LineChart,
  ListOrdered,
  Maximize2,
  Minimize2,
  PaintBucket,
  Palette,
  Percent,
  PieChart,
  Plus,
  Rows3,
  Scissors,
  Search,
  Settings,
  Sigma,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Table2,
  Trash2,
  Trophy,
  Type,
  Underline,
  WrapText,
  XCircle,
} from 'lucide-react';
import { FN_CATEGORIES } from '../engine/formula';
import type { CellStyle, ChartType, NumberFormatType, RibbonTabId } from '../types/excel';

export interface RibbonActions {
  paste: () => void;
  copy: () => void;
  cut: () => void;
  toggleStyle: (key: 'b' | 'i' | 'u' | 'wrap') => void;
  setStyle: (patch: Partial<CellStyle>) => void;
  applyBorders: (kind: 'all' | 'out' | 'bottom' | 'top' | 'none') => void;
  toggleMerge: () => void;
  adjustDec: (delta: number) => void;
  insertRow: () => void;
  insertCol: () => void;
  deleteRow: () => void;
  deleteCol: () => void;
  addSheet: () => void;
  deleteActiveSheet: () => void;
  resizeDimension: (op: 'w+' | 'w-' | 'wfit' | 'h+' | 'h-') => void;
  autoSum: (fn: 'SUM' | 'AVERAGE' | 'COUNT' | 'MAX' | 'MIN') => void;
  fillDir: (dir: 'd' | 'r') => void;
  fillSeries: () => void;
  sortRange: (dir: 1 | -1) => void;
  clearCells: (mode: 'all' | 'fmt' | 'val') => void;
  openFind: () => void;
  openCondFormat: (op: '>' | '<' | '=' | 'has' | 'scale') => void;
  clearCondFormat: () => void;
  applyTableStyle: () => void;
  addChart: (type: ChartType) => void;
  insertToday: () => void;
  insertFunction: (name: string) => void;
  toggleShowFormulas: () => void;
  openFilterModal: (op: 'has' | '>' | '<') => void;
  clearFilter: () => void;
  toggleFreeze: () => void;
  toggleGridlines: () => void;
  toggleHeaders: () => void;
  zoom: (dir: 'in' | 'out' | 'reset') => void;
  openCatalog: () => void;
  openHistory: () => void;
  openExamSettings: () => void;
  submitExam: () => void;
  exitExam: () => void;
}

interface RibbonProps {
  activeTab: RibbonTabId;
  onTabChange: (tab: RibbonTabId) => void;
  curStyle: CellStyle;
  isMerged: boolean;
  showFormulas: boolean;
  freezeRow: boolean;
  showGridlines: boolean;
  showHeaders: boolean;
  examActive: boolean;
  examRunLabel: string;
  actions: RibbonActions;
}

const PALETTE_COLORS = [
  '#000000',
  '#ffffff',
  '#c00000',
  '#ef4444',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#107c41',
  '#06b6d4',
  '#2563eb',
  '#7c3aed',
  '#64748b',
  '#fbe5d6',
  '#e2f0d9',
  '#dce6f2',
  '#fff2cc',
  '#ffc7ce',
  '#c6efce',
];

const FONT_FAMILIES = [
  'IBM Plex Sans Arabic',
  'Segoe UI',
  'Arial',
  'Tahoma',
  'Calibri',
  'Times New Roman',
  'IBM Plex Mono',
];

const FONT_SIZES = [9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 36];

const TABS: { id: RibbonTabId; label: string; exam?: boolean }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'ins', label: 'إدراج' },
  { id: 'fm', label: 'صيغ' },
  { id: 'dt', label: 'بيانات' },
  { id: 'vw', label: 'عرض' },
  { id: 'ex', label: 'الاختبار', exam: true },
];

type PopoverKind =
  | null
  | 'fillc'
  | 'textc'
  | 'borders'
  | 'nf'
  | 'ins'
  | 'del'
  | 'fmt'
  | 'sum'
  | 'fill'
  | 'sort'
  | 'clr'
  | 'cf'
  | 'styles'
  | 'filt'
  | 'fn-math'
  | 'fn-stat'
  | 'fn-logic'
  | 'fn-text'
  | 'fn-date'
  | 'fn-look';

export function Ribbon({
  activeTab,
  onTabChange,
  curStyle,
  isMerged,
  showFormulas,
  freezeRow,
  showGridlines,
  showHeaders,
  examActive,
  examRunLabel,
  actions,
}: RibbonProps) {
  const [openMenu, setOpenMenu] = useState<PopoverKind>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (popRef.current && popRef.current.contains(e.target as Node)) return;
      if ((e.target as HTMLElement).closest('[data-pop-trigger]')) return;
      setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const toggleMenu = (kind: PopoverKind, e: React.MouseEvent<HTMLButtonElement>) => {
    if (openMenu === kind) {
      setOpenMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const estWidth = kind === 'fillc' || kind === 'textc' ? 200 : 210;
    const left = Math.max(8, Math.min(rect.right - estWidth, window.innerWidth - estWidth - 8));
    const top = Math.min(rect.bottom + 4, window.innerHeight - 260);
    setMenuPos({ left, top });
    setOpenMenu(kind);
  };

  const closeAnd = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  const iconBtn = (
    active: boolean,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void,
    title: string,
    children: React.ReactNode,
    isPopTrigger = false,
  ) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      data-pop-trigger={isPopTrigger ? '1' : undefined}
      className={`inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded px-1.5 text-xs whitespace-nowrap transition-colors ${
        active
          ? 'border border-[#107c41] bg-[#dcfce7] text-[#0b5d31] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'border border-transparent text-[var(--xl-text)] hover:border-[var(--xl-border)] hover:bg-[var(--xl-hover)]'
      }`}
    >
      {children}
    </button>
  );

  const bigBtn = (
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void,
    label: string,
    icon: React.ReactNode,
    variant: 'default' | 'primary' | 'danger' | 'active' = 'default',
    isPopTrigger = false,
  ) => (
    <button
      type="button"
      onClick={onClick}
      data-pop-trigger={isPopTrigger ? '1' : undefined}
      className={`inline-flex h-[58px] min-w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded px-2 text-[11px] font-medium whitespace-nowrap transition-colors ${
        variant === 'primary'
          ? 'bg-[#0a4d8c] text-white hover:bg-[#083d70]'
          : variant === 'danger'
            ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40'
            : variant === 'active'
              ? 'border border-[#107c41] bg-[#dcfce7] text-[#0b5d31] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border border-transparent text-[var(--xl-text)] hover:border-[var(--xl-border)] hover:bg-[var(--xl-hover)]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const group = (label: string, children: React.ReactNode) => (
    <div className="flex shrink-0 flex-col justify-between border-l border-[var(--xl-border)] px-2.5 pt-1 pb-0.5 first:pr-1 last:border-l-0">
      <div className="flex flex-1 items-center gap-1">{children}</div>
      <div className="text-center text-[10px] leading-tight text-[var(--xl-text-muted)]">
        {label}
      </div>
    </div>
  );

  return (
    <div className="shrink-0 select-none">
      {/* Ribbon Tabs */}
      <div className="flex h-8 items-end gap-0.5 overflow-x-auto bg-[#107c41] px-2 dark:bg-[#0b5d31]">
        {TABS.map((t) => {
          const isAct = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onTabChange(t.id);
              }}
              className={`h-7 rounded-t px-3.5 text-xs whitespace-nowrap transition-colors ${
                isAct
                  ? t.exam
                    ? 'bg-[var(--xl-ribbon)] font-semibold text-[#0a4d8c] dark:text-sky-300'
                    : 'bg-[var(--xl-ribbon)] font-semibold text-[#107c41] dark:text-emerald-400'
                  : t.exam
                    ? 'bg-[#0a4d8c]/85 text-white hover:bg-[#0a4d8c]'
                    : 'text-white/95 hover:bg-white/15'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Ribbon Body */}
      <div className="xl-ribbon-scroll flex h-[84px] items-stretch overflow-x-auto overflow-y-hidden border-b border-[var(--xl-border)] bg-[var(--xl-ribbon)] px-1">
        {activeTab === 'home' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'الحافظة',
              <>
                {bigBtn(actions.paste, 'لصق', <ClipboardPaste className="h-5 w-5 text-[#107c41] dark:text-emerald-400" />)}
                <div className="flex flex-col gap-0.5">
                  {iconBtn(false, actions.copy, 'نسخ (Ctrl+C)', <><Copy className="h-3.5 w-3.5" /><span>نسخ</span></>)}
                  {iconBtn(false, actions.cut, 'قص (Ctrl+X)', <><Scissors className="h-3.5 w-3.5" /><span>قص</span></>)}
                </div>
              </>,
            )}

            {group(
              'الخط',
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1">
                  <select
                    aria-label="نوع الخط"
                    value={curStyle.ff || 'IBM Plex Sans Arabic'}
                    onChange={(e) => actions.setStyle({ ff: e.target.value })}
                    className="h-6.5 w-28 rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] px-1.5 text-[11px] text-[var(--xl-text)]"
                  >
                    {FONT_FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="حجم الخط"
                    value={curStyle.fs || 13}
                    onChange={(e) => actions.setStyle({ fs: Number(e.target.value) })}
                    className="font-mono-num h-6.5 w-14 rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] px-1 text-[11px] text-[var(--xl-text)]"
                  >
                    {FONT_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-0.5">
                  {iconBtn(Boolean(curStyle.b), () => actions.toggleStyle('b'), 'غامق (Ctrl+B)', <Bold className="h-3.5 w-3.5" />)}
                  {iconBtn(Boolean(curStyle.i), () => actions.toggleStyle('i'), 'مائل (Ctrl+I)', <Italic className="h-3.5 w-3.5" />)}
                  {iconBtn(Boolean(curStyle.u), () => actions.toggleStyle('u'), 'تسطير (Ctrl+U)', <Underline className="h-3.5 w-3.5" />)}
                  <span className="mx-0.5 h-4 w-px bg-[var(--xl-border)]" />
                  {iconBtn(
                    false,
                    (e) => toggleMenu('borders', e),
                    'الحدود',
                    <><Grid3x3 className="h-3.5 w-3.5" /><ChevronDown className="h-3 w-3 opacity-60" /></>,
                    true,
                  )}
                  {iconBtn(
                    Boolean(curStyle.bg),
                    (e) => toggleMenu('fillc', e),
                    'لون التعبئة',
                    <span className="flex items-center gap-0.5">
                      <PaintBucket className="h-3.5 w-3.5" />
                      <span
                        className="h-1.5 w-3 rounded-xs border border-black/20"
                        style={{ background: curStyle.bg || 'transparent' }}
                      />
                    </span>,
                    true,
                  )}
                  {iconBtn(
                    Boolean(curStyle.c),
                    (e) => toggleMenu('textc', e),
                    'لون الخط',
                    <span className="flex items-center gap-0.5">
                      <Type className="h-3.5 w-3.5" />
                      <span
                        className="h-1.5 w-3 rounded-xs"
                        style={{ background: curStyle.c || 'currentColor' }}
                      />
                    </span>,
                    true,
                  )}
                </div>
              </div>,
            )}

            {group(
              'المحاذاة',
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-0.5">
                  {iconBtn(curStyle.al === 'right', () => actions.setStyle({ al: 'right' }), 'محاذاة لليمين', <AlignRight className="h-3.5 w-3.5" />)}
                  {iconBtn(curStyle.al === 'center', () => actions.setStyle({ al: 'center' }), 'توسيط', <AlignCenter className="h-3.5 w-3.5" />)}
                  {iconBtn(curStyle.al === 'left', () => actions.setStyle({ al: 'left' }), 'محاذاة لليسار', <AlignLeft className="h-3.5 w-3.5" />)}
                </div>
                <div className="flex items-center gap-0.5">
                  {iconBtn(isMerged, actions.toggleMerge, 'دمج وتوسيط', <><Combine className="h-3.5 w-3.5" /><span>دمج</span></>)}
                  {iconBtn(Boolean(curStyle.wrap), () => actions.toggleStyle('wrap'), 'التفاف النص', <WrapText className="h-3.5 w-3.5" />)}
                </div>
              </div>,
            )}

            {group(
              'الأرقام',
              <div className="flex flex-col gap-1">
                {iconBtn(
                  false,
                  (e) => toggleMenu('nf', e),
                  'تنسيق الرقم',
                  <span className="flex items-center gap-1">
                    <span className="font-mono-num text-[11px]">
                      {curStyle.nf === 'cur'
                        ? 'عملة'
                        : curStyle.nf === 'pct'
                          ? 'نسبة %'
                          : curStyle.nf === 'date'
                            ? 'تاريخ'
                            : curStyle.nf === 'num'
                              ? 'رقم'
                              : curStyle.nf === 'txt'
                                ? 'نص'
                                : 'عام'}
                    </span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </span>,
                  true,
                )}
                <div className="flex items-center gap-0.5">
                  {iconBtn(curStyle.nf === 'pct', () => actions.setStyle({ nf: 'pct', dec: null }), 'نسبة مئوية', <Percent className="h-3.5 w-3.5" />)}
                  {iconBtn(false, () => actions.adjustDec(1), 'زيادة المنازل العشرية', <span className="font-mono-num text-[11px] font-semibold">.0+</span>)}
                  {iconBtn(false, () => actions.adjustDec(-1), 'إنقاص المنازل العشرية', <span className="font-mono-num text-[11px] font-semibold">.0−</span>)}
                </div>
              </div>,
            )}

            {group(
              'الخلايا',
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-0.5">
                  {iconBtn(false, (e) => toggleMenu('ins', e), 'إدراج صف/عمود/ورقة', <><Plus className="h-3.5 w-3.5 text-[#107c41] dark:text-emerald-400" /><span>إدراج</span><ChevronDown className="h-3 w-3 opacity-60" /></>, true)}
                  {iconBtn(false, (e) => toggleMenu('del', e), 'حذف صف/عمود/ورقة', <><Trash2 className="h-3.5 w-3.5 text-red-500" /><span>حذف</span><ChevronDown className="h-3 w-3 opacity-60" /></>, true)}
                </div>
                {iconBtn(false, (e) => toggleMenu('fmt', e), 'حجم الصف والعمود', <><SlidersHorizontal className="h-3.5 w-3.5" /><span>تنسيق الأبعاد</span><ChevronDown className="h-3 w-3 opacity-60" /></>, true)}
              </div>,
            )}

            {group(
              'التحرير والأنماط',
              <>
                {bigBtn(
                  (e) => toggleMenu('sum', e),
                  'جمع تلقائي',
                  <Sigma className="h-5 w-5 text-[#107c41] dark:text-emerald-400" />,
                  'default',
                  true,
                )}
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-0.5">
                    {iconBtn(false, (e) => toggleMenu('fill', e), 'تعبئة وسلسلة', <><ListOrdered className="h-3.5 w-3.5" /><span>تعبئة</span></>, true)}
                    {iconBtn(false, (e) => toggleMenu('sort', e), 'فرز', <><ArrowDownAZ className="h-3.5 w-3.5" /><span>فرز</span></>, true)}
                    {iconBtn(false, (e) => toggleMenu('clr', e), 'مسح', <><Eraser className="h-3.5 w-3.5" /><span>مسح</span></>, true)}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {iconBtn(false, actions.openFind, 'بحث واستبدال (Ctrl+F)', <><Search className="h-3.5 w-3.5" /><span>بحث</span></>)}
                    {iconBtn(false, (e) => toggleMenu('cf', e), 'تنسيق شرطي', <><Highlighter className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /><span>شرطي</span></>, true)}
                    {iconBtn(false, (e) => toggleMenu('styles', e), 'أنماط سريعة', <><Palette className="h-3.5 w-3.5" /><span>أنماط</span></>, true)}
                    {iconBtn(false, actions.applyTableStyle, 'تنسيق كجدول', <><Table2 className="h-3.5 w-3.5 text-[#107c41] dark:text-emerald-400" /><span>جدول</span></>)}
                  </div>
                </div>
              </>,
            )}
          </div>
        )}

        {activeTab === 'ins' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'مخططات بيانية',
              <>
                {bigBtn(() => actions.addChart('col'), 'عمودي', <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />)}
                {bigBtn(() => actions.addChart('line'), 'خطي', <LineChart className="h-5 w-5 text-orange-600 dark:text-orange-400" />)}
                {bigBtn(() => actions.addChart('pie'), 'دائري', <PieChart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />)}
              </>,
            )}
            {group('جداول', bigBtn(actions.applyTableStyle, 'تنسيق كجدول', <Table2 className="h-5 w-5 text-[#107c41] dark:text-emerald-400" />))}
            {group(
              'عناصر سريعة',
              <>
                {bigBtn(actions.insertToday, 'تاريخ اليوم', <Calendar className="h-5 w-5" />)}
                {bigBtn(actions.addSheet, 'ورقة جديدة', <FilePlus2 className="h-5 w-5" />)}
                {bigBtn(actions.insertRow, 'إدراج صف', <Rows3 className="h-5 w-5" />)}
                {bigBtn(actions.insertCol, 'إدراج عمود', <Columns3 className="h-5 w-5" />)}
              </>,
            )}
          </div>
        )}

        {activeTab === 'fm' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'مكتبة الدوال',
              <>
                {bigBtn((e) => toggleMenu('fn-math', e), 'رياضية', <span className="font-mono-num text-base font-bold text-[#107c41] dark:text-emerald-400">∑</span>, 'default', true)}
                {bigBtn((e) => toggleMenu('fn-stat', e), 'إحصائية', <span className="font-mono-num text-base font-bold text-blue-600 dark:text-blue-400">x̄</span>, 'default', true)}
                {bigBtn((e) => toggleMenu('fn-logic', e), 'منطقية', <span className="font-mono-num text-sm font-bold text-purple-600 dark:text-purple-400">IF</span>, 'default', true)}
                {bigBtn((e) => toggleMenu('fn-text', e), 'نصية', <span className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400">Aa</span>, 'default', true)}
                {bigBtn((e) => toggleMenu('fn-date', e), 'تاريخ', <Calendar className="h-5 w-5" />, 'default', true)}
                {bigBtn((e) => toggleMenu('fn-look', e), 'بحث', <Search className="h-5 w-5" />, 'default', true)}
              </>,
            )}
            {group(
              'حساب وتدقيق',
              <>
                {bigBtn((e) => toggleMenu('sum', e), 'جمع تلقائي', <Sigma className="h-5 w-5 text-[#107c41] dark:text-emerald-400" />, 'default', true)}
                {bigBtn(actions.toggleShowFormulas, 'عرض الصيغ', <Eye className="h-5 w-5" />, showFormulas ? 'active' : 'default')}
              </>,
            )}
          </div>
        )}

        {activeTab === 'dt' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'فرز وتصفية',
              <>
                {bigBtn(() => actions.sortRange(1), 'تصاعدي', <ArrowUpAZ className="h-5 w-5" />)}
                {bigBtn(() => actions.sortRange(-1), 'تنازلي', <ArrowDownAZ className="h-5 w-5" />)}
                {bigBtn((e) => toggleMenu('filt', e), 'تصفية', <Filter className="h-5 w-5 text-blue-600 dark:text-blue-400" />, 'default', true)}
                {bigBtn(actions.clearFilter, 'مسح التصفية', <FilterX className="h-5 w-5" />)}
              </>,
            )}
            {group(
              'أدوات البيانات',
              <>
                {bigBtn(actions.fillSeries, 'تعبئة سلسلة', <ListOrdered className="h-5 w-5" />)}
                {bigBtn((e) => toggleMenu('cf', e), 'تنسيق شرطي', <Highlighter className="h-5 w-5 text-amber-600 dark:text-amber-400" />, 'default', true)}
              </>,
            )}
          </div>
        )}

        {activeTab === 'vw' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'إظهار وتجميد',
              <>
                {bigBtn(actions.toggleFreeze, 'تجميد الصف 1', <Snowflake className="h-5 w-5 text-sky-600 dark:text-sky-400" />, freezeRow ? 'active' : 'default')}
                {bigBtn(actions.toggleGridlines, 'خطوط الشبكة', <Grid3x3 className="h-5 w-5" />, showGridlines ? 'active' : 'default')}
                {bigBtn(actions.toggleHeaders, 'العناوين', <span className="font-mono-num text-base font-bold">A1</span>, showHeaders ? 'active' : 'default')}
                {bigBtn(actions.toggleShowFormulas, 'عرض الصيغ', <Eye className="h-5 w-5" />, showFormulas ? 'active' : 'default')}
              </>,
            )}
            {group(
              'التكبير',
              <>
                {bigBtn(() => actions.zoom('in'), 'تكبير', <Maximize2 className="h-5 w-5" />)}
                {bigBtn(() => actions.zoom('out'), 'تصغير', <Minimize2 className="h-5 w-5" />)}
                {bigBtn(() => actions.zoom('reset'), '100%', <span className="font-mono-num text-sm font-bold">1:1</span>)}
              </>,
            )}
          </div>
        )}

        {activeTab === 'ex' && (
          <div className="flex h-full min-w-full items-stretch">
            {group(
              'الاختبار العملي',
              <>
                {bigBtn(actions.openCatalog, 'الاختبارات', <Sparkles className="h-5 w-5 text-[#0a4d8c] dark:text-sky-400" />)}
                {bigBtn(actions.openHistory, 'سجل النتائج', <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400" />)}
                {bigBtn(actions.openExamSettings, 'الإعدادات', <Settings className="h-5 w-5" />)}
              </>,
            )}
            {group(
              'المهمة الحالية',
              <>
                <div className="flex max-w-[240px] items-center px-2 text-xs leading-relaxed text-[var(--xl-text)]">
                  {examActive ? examRunLabel : 'لا توجد مهمة جارية — اختر مهمة من الاختبارات'}
                </div>
                {bigBtn(actions.submitExam, 'تسليم', <CheckCircle2 className="h-5 w-5" />, 'primary')}
                {bigBtn(actions.exitExam, 'خروج', <XCircle className="h-5 w-5" />, 'danger')}
              </>,
            )}
          </div>
        )}
      </div>

      {/* Contextual Popover Menu */}
      {openMenu && (
        <div
          ref={popRef}
          style={{ left: menuPos.left, top: menuPos.top }}
          className="fixed z-50 max-h-[65vh] min-w-[185px] overflow-y-auto rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)] py-1 shadow-xl"
        >
          {(openMenu === 'fillc' || openMenu === 'textc') && (
            <div className="p-2">
              <div className="grid grid-cols-6 gap-1.5">
                {PALETTE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() =>
                      closeAnd(() =>
                        actions.setStyle(openMenu === 'fillc' ? { bg: c } : { c }),
                      )
                    }
                    style={{ background: c }}
                    className="h-6 w-6 rounded border border-slate-400/50 transition-transform hover:scale-110"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  closeAnd(() =>
                    actions.setStyle(openMenu === 'fillc' ? { bg: undefined } : { c: undefined }),
                  )
                }
                className="mt-2 w-full rounded px-2 py-1.5 text-right text-xs text-[var(--xl-text)] hover:bg-[var(--xl-hover)]"
              >
                {openMenu === 'fillc' ? 'بدون تعبئة' : 'لون تلقائي'}
              </button>
            </div>
          )}

          {openMenu === 'borders' && (
            <>
              <MenuItem label="كل الحدود" onClick={() => closeAnd(() => actions.applyBorders('all'))} />
              <MenuItem label="حدود خارجية" onClick={() => closeAnd(() => actions.applyBorders('out'))} />
              <MenuItem label="حد سفلي" onClick={() => closeAnd(() => actions.applyBorders('bottom'))} />
              <MenuItem label="حد علوي" onClick={() => closeAnd(() => actions.applyBorders('top'))} />
              <MenuItem label="بدون حدود" onClick={() => closeAnd(() => actions.applyBorders('none'))} />
            </>
          )}

          {openMenu === 'nf' && (
            <>
              {(
                [
                  ['عام', 'gen'],
                  ['رقم (1,234.00)', 'num'],
                  ['عملة (د.ع)', 'cur'],
                  ['نسبة مئوية (%)', 'pct'],
                  ['تاريخ (DD/MM/YYYY)', 'date'],
                  ['نص (يحفظ الأصفار)', 'txt'],
                ] as [string, NumberFormatType][]
              ).map(([label, nf]) => (
                <MenuItem
                  key={nf}
                  label={label}
                  onClick={() => closeAnd(() => actions.setStyle({ nf, dec: null }))}
                />
              ))}
            </>
          )}

          {openMenu === 'ins' && (
            <>
              <MenuItem label="إدراج صف للأعلى" onClick={() => closeAnd(actions.insertRow)} />
              <MenuItem label="إدراج عمود لليمين" onClick={() => closeAnd(actions.insertCol)} />
              <MenuItem label="ورقة عمل جديدة" onClick={() => closeAnd(actions.addSheet)} />
            </>
          )}

          {openMenu === 'del' && (
            <>
              <MenuItem label="حذف الصف المحدد" onClick={() => closeAnd(actions.deleteRow)} />
              <MenuItem label="حذف العمود المحدد" onClick={() => closeAnd(actions.deleteCol)} />
              <MenuItem label="حذف الورقة الحالية" onClick={() => closeAnd(actions.deleteActiveSheet)} />
            </>
          )}

          {openMenu === 'fmt' && (
            <>
              <MenuItem label="توسيع العمود (+30px)" onClick={() => closeAnd(() => actions.resizeDimension('w+'))} />
              <MenuItem label="تضييق العمود (-30px)" onClick={() => closeAnd(() => actions.resizeDimension('w-'))} />
              <MenuItem label="ملاءمة العرض تلقائياً" onClick={() => closeAnd(() => actions.resizeDimension('wfit'))} />
              <MenuItem label="زيادة ارتفاع الصف (+14px)" onClick={() => closeAnd(() => actions.resizeDimension('h+'))} />
              <MenuItem label="تقليل ارتفاع الصف (-14px)" onClick={() => closeAnd(() => actions.resizeDimension('h-'))} />
            </>
          )}

          {openMenu === 'sum' && (
            <>
              <MenuItem label="∑ جمع (SUM)" onClick={() => closeAnd(() => actions.autoSum('SUM'))} />
              <MenuItem label="متوسط (AVERAGE)" onClick={() => closeAnd(() => actions.autoSum('AVERAGE'))} />
              <MenuItem label="عدد الأرقام (COUNT)" onClick={() => closeAnd(() => actions.autoSum('COUNT'))} />
              <MenuItem label="أكبر قيمة (MAX)" onClick={() => closeAnd(() => actions.autoSum('MAX'))} />
              <MenuItem label="أصغر قيمة (MIN)" onClick={() => closeAnd(() => actions.autoSum('MIN'))} />
            </>
          )}

          {openMenu === 'fill' && (
            <>
              <MenuItem label="تعبئة لأسفل (Ctrl+D)" onClick={() => closeAnd(() => actions.fillDir('d'))} />
              <MenuItem label="تعبئة لليسار (Ctrl+R)" onClick={() => closeAnd(() => actions.fillDir('r'))} />
              <MenuItem label="تعبئة سلسلة ذكية" onClick={() => closeAnd(actions.fillSeries)} />
            </>
          )}

          {openMenu === 'sort' && (
            <>
              <MenuItem label="فرز تصاعدي (أ ← ي / الأصغر أولاً)" onClick={() => closeAnd(() => actions.sortRange(1))} />
              <MenuItem label="فرز تنازلي (ي ← أ / الأكبر أولاً)" onClick={() => closeAnd(() => actions.sortRange(-1))} />
            </>
          )}

          {openMenu === 'clr' && (
            <>
              <MenuItem label="مسح الكل" onClick={() => closeAnd(() => actions.clearCells('all'))} />
              <MenuItem label="مسح التنسيق فقط" onClick={() => closeAnd(() => actions.clearCells('fmt'))} />
              <MenuItem label="مسح المحتوى فقط" onClick={() => closeAnd(() => actions.clearCells('val'))} />
            </>
          )}

          {openMenu === 'cf' && (
            <>
              <MenuItem label="أكبر من…" onClick={() => closeAnd(() => actions.openCondFormat('>'))} />
              <MenuItem label="أصغر من…" onClick={() => closeAnd(() => actions.openCondFormat('<'))} />
              <MenuItem label="يساوي…" onClick={() => closeAnd(() => actions.openCondFormat('='))} />
              <MenuItem label="نص يحتوي…" onClick={() => closeAnd(() => actions.openCondFormat('has'))} />
              <MenuItem label="تدرج لوني (أحمر ↔ أخضر)" onClick={() => closeAnd(() => actions.openCondFormat('scale'))} />
              <MenuItem label="مسح قواعد التنسيق الشرطي" onClick={() => closeAnd(actions.clearCondFormat)} />
            </>
          )}

          {openMenu === 'styles' && (
            <>
              <MenuItem label="عنوان رئيسي" onClick={() => closeAnd(() => actions.setStyle({ b: 1, bg: '#107c41', c: '#ffffff', al: 'center' }))} />
              <MenuItem label="جيد" onClick={() => closeAnd(() => actions.setStyle({ bg: '#c6efce', c: '#006100' }))} />
              <MenuItem label="سيئ" onClick={() => closeAnd(() => actions.setStyle({ bg: '#ffc7ce', c: '#9c0006' }))} />
              <MenuItem label="محايد" onClick={() => closeAnd(() => actions.setStyle({ bg: '#ffeb9c', c: '#9c5700' }))} />
              <MenuItem label="إجمالي" onClick={() => closeAnd(() => actions.setStyle({ b: 1, bt: 1 }))} />
              <MenuItem label="ملاحظة" onClick={() => closeAnd(() => actions.setStyle({ i: 1, c: '#64748b' }))} />
            </>
          )}

          {openMenu === 'filt' && (
            <>
              <MenuItem label="نص يحتوي…" onClick={() => closeAnd(() => actions.openFilterModal('has'))} />
              <MenuItem label="أكبر من…" onClick={() => closeAnd(() => actions.openFilterModal('>'))} />
              <MenuItem label="أصغر من…" onClick={() => closeAnd(() => actions.openFilterModal('<'))} />
            </>
          )}

          {openMenu.startsWith('fn-') && (
            <>
              {FN_CATEGORIES[openMenu.slice(3)]?.fns.map((fn) => (
                <button
                  key={fn.name}
                  type="button"
                  onClick={() => closeAnd(() => actions.insertFunction(fn.name))}
                  className="flex w-full items-center justify-between gap-3 px-3 py-1.5 text-right text-xs hover:bg-[var(--xl-hover)]"
                >
                  <span className="text-[var(--xl-text)]">{fn.ar}</span>
                  <span className="font-mono-num font-semibold text-[#107c41] dark:text-emerald-400">
                    {fn.name}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full px-3.5 py-2 text-right text-xs text-[var(--xl-text)] transition-colors hover:bg-[var(--xl-hover)]"
    >
      {label}
    </button>
  );
}
