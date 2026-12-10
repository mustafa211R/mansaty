import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Keyboard,
  Palette,
  Play,
  RotateCcw,
  Save,
  Settings,
  SortAsc,
  Trophy,
  X,
} from 'lucide-react';
import { EXAMS, formatTimer, gradeColor, gradeLabel } from '../engine/exams';
import { FN_CATEGORIES } from '../engine/formula';
import { TEMPLATES } from '../engine/templates';
import type { Exam, ExamConfig, ExamHistoryItem, ExamTask } from '../types/excel';

export type ActiveModal =
  | null
  | { type: 'file' }
  | { type: 'templates' }
  | { type: 'fxPicker' }
  | { type: 'find' }
  | { type: 'prompt'; title: string; label: string; def: string; onConfirm: (val: string) => void }
  | { type: 'confirm'; title: string; message?: string; onConfirm: () => void }
  | { type: 'catalog' }
  | { type: 'examCfg'; onSaved?: () => void }
  | { type: 'history' }
  | {
      type: 'taskResult';
      exam: Exam;
      task: ExamTask;
      taskIdx: number;
      mode: 'single' | 'full';
      studentName: string;
      score: number;
      passed: boolean[];
      usedSec: number;
      onNextTask: () => void;
      onExamSummary: () => void;
      onRetry: () => void;
      onBackCatalog: () => void;
    }
  | {
      type: 'examResult';
      exam: Exam;
      scores: number[];
      total: number;
      onBackCatalog: () => void;
      onFinish: () => void;
    };

interface ModalsProps {
  modal: ActiveModal;
  onClose: () => void;
  // File menu
  onNewWorkbook: () => void;
  onOpenTemplates: () => void;
  onTriggerOpenFile: () => void;
  onExportXlsx: () => void;
  onExportCsv: () => void;
  onOpenCatalog: () => void;
  // Templates
  onSelectTemplate: (idx: number) => void;
  // Functions
  onInsertFunction: (name: string) => void;
  // Find & Replace
  onFindNext: (query: string) => void;
  onReplaceAll: (query: string, replaceWith: string) => void;
  // Exam
  examConfig: ExamConfig;
  examProgress: Record<string, Record<string, number>>;
  examHistory: ExamHistoryItem[];
  onSaveExamConfig: (cfg: ExamConfig) => void;
  onStartExam: (examId: string, taskIdx: number, mode: 'single' | 'full') => void;
  onOpenExamSettings: () => void;
  onOpenHistory: () => void;
  onClearHistory: () => void;
}

const EXAM_ICONS: Record<string, React.ReactNode> = {
  keyboard: <Keyboard className="h-5 w-5 text-[#107c41] dark:text-emerald-400" />,
  function: <span className="font-mono-num text-lg font-bold text-blue-600 dark:text-sky-400">ƒ</span>,
  palette: <Palette className="h-5 w-5 text-amber-600 dark:text-amber-400" />,
  sort: <SortAsc className="h-5 w-5 text-purple-600 dark:text-purple-400" />,
  chart: <BarChart3 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
};

export function Modals({
  modal,
  onClose,
  onNewWorkbook,
  onOpenTemplates,
  onTriggerOpenFile,
  onExportXlsx,
  onExportCsv,
  onOpenCatalog,
  onSelectTemplate,
  onInsertFunction,
  onFindNext,
  onReplaceAll,
  examConfig,
  examProgress,
  examHistory,
  onSaveExamConfig,
  onStartExam,
  onOpenExamSettings,
  onOpenHistory,
  onClearHistory,
}: ModalsProps) {
  const [promptVal, setPromptVal] = useState('');
  const [findQ, setFindQ] = useState('');
  const [findR, setFindR] = useState('');
  const [cfgName, setCfgName] = useState(examConfig.name);
  const [cfgMin, setCfgMin] = useState(String(examConfig.min));
  const [cfgErr, setCfgErr] = useState('');
  const [fxCat, setFxCat] = useState<string>('math');

  useEffect(() => {
    if (!modal) return;
    if (modal.type === 'prompt') setPromptVal(modal.def);
    if (modal.type === 'examCfg') {
      setCfgName(examConfig.name);
      setCfgMin(String(examConfig.min));
      setCfgErr('');
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, examConfig, onClose]);

  if (!modal) return null;

  const wrapper = (title: string, body: React.ReactNode, footer?: React.ReactNode, wide = false) => (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
    >
      <div
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[var(--xl-border)] bg-[var(--xl-surface)] text-[var(--xl-text)] shadow-2xl sm:rounded-xl ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'
        }`}
      >
        <div className="flex items-center justify-between bg-[#107c41] px-4 py-3 text-white dark:bg-[#0b5d31]">
          <h2 className="text-sm font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded p-1 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="xl-scroll flex-1 overflow-y-auto p-4 text-xs leading-relaxed">
          {body}
        </div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--xl-border)] bg-[var(--xl-header)] px-4 py-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (modal.type === 'file') {
    return wrapper(
      'ملف والمصنف',
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[
          { label: 'مصنف جديد فارغ', icon: <FilePlus2 className="h-4 w-4" />, fn: onNewWorkbook },
          { label: 'قوالب جاهزة', icon: <FileSpreadsheet className="h-4 w-4 text-[#107c41]" />, fn: onOpenTemplates },
          { label: 'فتح ملف (.xlsx / .csv)', icon: <FolderOpen className="h-4 w-4 text-amber-600" />, fn: onTriggerOpenFile },
          { label: 'حفظ بصيغة Excel (.xlsx)', icon: <Save className="h-4 w-4 text-blue-600" />, fn: onExportXlsx },
          { label: 'تصدير CSV', icon: <BookOpen className="h-4 w-4" />, fn: onExportCsv },
          { label: 'الاختبارات العملية', icon: <GraduationCap className="h-4 w-4 text-[#0a4d8c]" />, fn: onOpenCatalog },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              onClose();
              item.fn();
            }}
            className="flex items-center gap-2.5 rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)] px-3.5 py-3 text-right font-medium transition-colors hover:bg-[var(--xl-hover)]"
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>,
      <button
        type="button"
        onClick={onClose}
        className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
      >
        إغلاق
      </button>,
    );
  }

  if (modal.type === 'templates') {
    return wrapper(
      'قوالب جداول جاهزة',
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TEMPLATES.map((tp) => (
          <button
            key={tp.id}
            type="button"
            onClick={() => {
              onClose();
              onSelectTemplate(tp.id);
            }}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-[var(--xl-border)] bg-[var(--xl-surface)] p-3.5 text-right transition-colors hover:border-[#107c41] hover:bg-[var(--xl-hover)]"
          >
            <span className="text-[11px] font-medium text-[#107c41] dark:text-emerald-400">
              {tp.badge}
            </span>
            <span className="text-sm font-bold text-[var(--xl-text)]">{tp.title}</span>
            <span className="text-[11px] leading-relaxed text-[var(--xl-text-muted)]">
              {tp.desc}
            </span>
          </button>
        ))}
      </div>,
      <button
        type="button"
        onClick={onClose}
        className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
      >
        إغلاق
      </button>,
      true,
    );
  }

  if (modal.type === 'fxPicker') {
    const cat = FN_CATEGORIES[fxCat];
    return wrapper(
      'مكتبة الدوال (fx)',
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(FN_CATEGORIES).map(([key, c]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFxCat(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                fxCat === key
                  ? 'bg-[#107c41] text-white'
                  : 'border border-[var(--xl-border)] bg-[var(--xl-surface)] hover:bg-[var(--xl-hover)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="divide-y divide-[var(--xl-border)] rounded-lg border border-[var(--xl-border)]">
          {cat.fns.map((fn) => (
            <button
              key={fn.name}
              type="button"
              onClick={() => {
                onClose();
                onInsertFunction(fn.name);
              }}
              className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-right transition-colors hover:bg-[var(--xl-hover)]"
            >
              <div>
                <div className="font-semibold text-[var(--xl-text)]">{fn.ar}</div>
                <div dir="ltr" className="font-mono-num text-[11px] text-[var(--xl-text-muted)]">
                  {fn.sig}
                </div>
              </div>
              <span className="font-mono-num rounded bg-[var(--xl-header)] px-2 py-1 text-xs font-bold text-[#107c41] dark:text-emerald-400">
                {fn.name}
              </span>
            </button>
          ))}
        </div>
      </div>,
      <button
        type="button"
        onClick={onClose}
        className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
      >
        إغلاق
      </button>,
    );
  }

  if (modal.type === 'find') {
    return wrapper(
      'بحث واستبدال',
      <div className="space-y-3">
        <div>
          <label className="mb-1 block font-semibold">بحث عن</label>
          <input
            autoFocus
            value={findQ}
            onChange={(e) => setFindQ(e.target.value)}
            className="h-9 w-full rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-sm focus:border-[#107c41] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">استبدال بـ</label>
          <input
            value={findR}
            onChange={(e) => setFindR(e.target.value)}
            className="h-9 w-full rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-sm focus:border-[#107c41] focus:outline-none"
          />
        </div>
      </div>,
      <>
        <button
          type="button"
          onClick={() => onFindNext(findQ)}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          بحث عن التالي
        </button>
        <button
          type="button"
          onClick={() => onReplaceAll(findQ, findR)}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          استبدال الكل
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          إغلاق
        </button>
      </>,
    );
  }

  if (modal.type === 'prompt') {
    const submit = () => {
      const cb = modal.onConfirm;
      const v = promptVal;
      onClose();
      cb(v);
    };
    return wrapper(
      modal.title,
      <div>
        <label className="mb-1.5 block font-semibold">{modal.label}</label>
        <input
          autoFocus
          value={promptVal}
          onChange={(e) => setPromptVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
          className="h-9 w-full rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-sm focus:border-[#107c41] focus:outline-none"
        />
      </div>,
      <>
        <button
          type="button"
          onClick={submit}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          موافق
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          إلغاء
        </button>
      </>,
    );
  }

  if (modal.type === 'confirm') {
    return wrapper(
      modal.title,
      modal.message ? <p>{modal.message}</p> : <p>هل تريد المتابعة؟</p>,
      <>
        <button
          type="button"
          onClick={() => {
            const cb = modal.onConfirm;
            onClose();
            cb();
          }}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          نعم
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          لا
        </button>
      </>,
    );
  }

  if (modal.type === 'examCfg') {
    const saveCfg = () => {
      const trimmed = cfgName.trim();
      if (!trimmed) {
        setCfgErr('يرجى كتابة اسم الطالب أولاً.');
        return;
      }
      const mins = Math.max(0, Math.min(120, Number(cfgMin) || 0));
      onSaveExamConfig({ name: trimmed, min: mins });
      const next = modal.onSaved;
      onClose();
      if (next) next();
      else onOpenCatalog();
    };
    return wrapper(
      'إعدادات الاختبار العملي',
      <div className="space-y-3">
        <div>
          <label className="mb-1 block font-semibold">اسم الطالب</label>
          <input
            autoFocus
            value={cfgName}
            onChange={(e) => {
              setCfgName(e.target.value);
              setCfgErr('');
            }}
            placeholder="أدخل اسمك الكامل"
            className="h-9 w-full rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-sm focus:border-[#107c41] focus:outline-none"
          />
          {cfgErr && <p className="mt-1 text-[11px] font-semibold text-red-600">{cfgErr}</p>}
        </div>
        <div>
          <label className="mb-1 block font-semibold">مؤقت لكل مهمة (بالدقائق، 0 = بدون مؤقت)</label>
          <input
            type="number"
            min={0}
            max={120}
            value={cfgMin}
            onChange={(e) => setCfgMin(e.target.value)}
            className="font-mono-num h-9 w-full rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-sm focus:border-[#107c41] focus:outline-none"
          />
        </div>
      </div>,
      <>
        <button
          type="button"
          onClick={saveCfg}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          حفظ ومتابعة
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          إلغاء
        </button>
      </>,
    );
  }

  if (modal.type === 'catalog') {
    return wrapper(
      'الاختبار العملي — اختر المهمة',
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--xl-border)] bg-[var(--xl-header)] px-3 py-2 text-xs">
          <span>
            الطالب: <strong>{examConfig.name || 'لم يُحدَّد بعد'}</strong> · المؤقت:{' '}
            <strong>{examConfig.min ? `${examConfig.min} دقيقة` : 'بدون مؤقت'}</strong>
          </span>
          <button
            type="button"
            onClick={onOpenExamSettings}
            className="text-xs font-semibold text-[#0a4d8c] hover:underline dark:text-sky-400"
          >
            تعديل الإعدادات
          </button>
        </div>

        {EXAMS.map((ex) => {
          const p = examProgress[ex.id] || {};
          let sum = 0;
          let done = 0;
          ex.tasks.forEach((t) => {
            if (p[t.id] != null) {
              sum += p[t.id];
              done++;
            }
          });
          const avg = Math.round(sum / ex.tasks.length);
          return (
            <div
              key={ex.id}
              className="overflow-hidden rounded-xl border border-[var(--xl-border)] bg-[var(--xl-surface)]"
            >
              <div className="flex items-center justify-between gap-3 bg-[var(--xl-header)] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)]">
                    {EXAM_ICONS[ex.icon]}
                  </span>
                  <div>
                    <div className="text-sm font-bold">{ex.title}</div>
                    <div className="text-[11px] text-[var(--xl-text-muted)]">{ex.desc}</div>
                  </div>
                </div>
                <div
                  className="font-mono-num text-xl font-extrabold"
                  style={{ color: done ? gradeColor(avg) : '#94a3b8' }}
                >
                  {done ? avg : '—'}
                </div>
              </div>

              <div className="divide-y divide-[var(--xl-border)]">
                {ex.tasks.map((t, i) => {
                  const sc = p[t.id];
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onStartExam(ex.id, i, 'single')}
                        title="بدء هذه المهمة"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#107c41] text-white transition-colors hover:bg-[#0b5d31]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold">
                          {i + 1}. {t.title}
                        </div>
                        <div className="truncate text-[11px] text-[var(--xl-text-muted)]">
                          {t.goal}
                        </div>
                      </div>
                      <span
                        className="font-mono-num min-w-[44px] rounded-md px-2 py-1 text-center text-xs font-bold"
                        style={
                          sc != null
                            ? { background: gradeColor(sc), color: '#fff' }
                            : { background: 'var(--xl-header)' }
                        }
                      >
                        {sc != null ? sc : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--xl-border)] px-3.5 py-2">
                <span className="text-[11px] text-[var(--xl-text-muted)]">
                  أُنجزت {done} من {ex.tasks.length}
                </span>
                <button
                  type="button"
                  onClick={() => onStartExam(ex.id, 0, 'full')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0a4d8c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#083d70]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>الاختبار كاملاً</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>,
      <>
        <button
          type="button"
          onClick={onOpenExamSettings}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>الإعدادات</span>
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>سجل النتائج</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          إغلاق
        </button>
      </>,
      true,
    );
  }

  if (modal.type === 'taskResult') {
    const { exam, task, taskIdx, mode, studentName, score, passed, usedSec } = modal;
    return wrapper(
      'نتيجة المهمة',
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--xl-border)] bg-[var(--xl-header)] px-3 py-2">
          <div>
            <div>
              <strong>الطالب:</strong> {studentName}
            </div>
            <div>
              <strong>الاختبار:</strong> {exam.title} · {task.title}
            </div>
          </div>
          <div className="font-mono-num text-left">
            <div>الزمن: {formatTimer(usedSec)}</div>
          </div>
        </div>

        <div className="py-2 text-center">
          <div
            className="font-mono-num text-4xl font-extrabold"
            style={{ color: gradeColor(score) }}
          >
            {score} / 100
          </div>
          <div className="mt-1 text-base font-bold" style={{ color: gradeColor(score) }}>
            {gradeLabel(score)}
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--xl-border)]">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--xl-header)]">
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">#</th>
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">المعيار</th>
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-left">الدرجة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--xl-border)]">
              {task.crit.map((cr, i) => (
                <tr key={i}>
                  <td className="font-mono-num px-3 py-2">{i + 1}</td>
                  <td className="px-3 py-2">{cr.t}</td>
                  <td className="font-mono-num px-3 py-2 text-left whitespace-nowrap">
                    {passed[i] ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#107c41] dark:text-emerald-400">
                        <Check className="h-3.5 w-3.5" /> {cr.p} / {cr.p}
                      </span>
                    ) : (
                      <span className="font-bold text-red-600 dark:text-red-400">
                        0 / {cr.p}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>,
      <>
        {mode === 'full' ? (
          taskIdx >= exam.tasks.length - 1 ? (
            <button
              type="button"
              onClick={modal.onExamSummary}
              className="rounded-md bg-[#0a4d8c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083d70]"
            >
              نتيجة الاختبار الكاملة
            </button>
          ) : (
            <button
              type="button"
              onClick={modal.onNextTask}
              className="rounded-md bg-[#0a4d8c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083d70]"
            >
              المهمة التالية
            </button>
          )
        ) : (
          <>
            <button
              type="button"
              onClick={modal.onRetry}
              className="inline-flex items-center gap-1 rounded-md bg-[#0a4d8c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083d70]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إعادة المهمة</span>
            </button>
            <button
              type="button"
              onClick={modal.onBackCatalog}
              className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
            >
              قائمة الاختبارات
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          عرض العمل
        </button>
      </>,
      true,
    );
  }

  if (modal.type === 'examResult') {
    const { exam, scores, total } = modal;
    return wrapper(
      `نتيجة اختبار ${exam.title}`,
      <div className="space-y-3">
        <div className="py-2 text-center">
          <div
            className="font-mono-num text-4xl font-extrabold"
            style={{ color: gradeColor(total) }}
          >
            {total} / 100
          </div>
          <div className="mt-1 text-base font-bold" style={{ color: gradeColor(total) }}>
            {gradeLabel(total)}
          </div>
        </div>
        <table className="w-full border-collapse rounded-lg border border-[var(--xl-border)] text-xs">
          <thead>
            <tr className="bg-[var(--xl-header)]">
              <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">#</th>
              <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">المهمة</th>
              <th className="border-b border-[var(--xl-border)] px-3 py-2 text-left">الدرجة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--xl-border)]">
            {exam.tasks.map((t, i) => (
              <tr key={t.id}>
                <td className="font-mono-num px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{t.title}</td>
                <td className="font-mono-num px-3 py-2 text-left font-bold">
                  {scores[i] || 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
      <>
        <button
          type="button"
          onClick={modal.onBackCatalog}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          قائمة الاختبارات
        </button>
        <button
          type="button"
          onClick={modal.onFinish}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-4 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          إغلاق
        </button>
      </>,
    );
  }

  if (modal.type === 'history') {
    return wrapper(
      'سجل النتائج',
      examHistory.length === 0 ? (
        <p className="py-6 text-center text-[var(--xl-text-muted)]">لا توجد نتائج مسجلة بعد.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--xl-border)]">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--xl-header)]">
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">الطالب</th>
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">الاختبار</th>
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">الدرجة</th>
                <th className="border-b border-[var(--xl-border)] px-3 py-2 text-right">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--xl-border)]">
              {examHistory.map((r, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">{r.name}</td>
                  <td className="px-3 py-2">
                    {r.exam}
                    {r.task ? ` · ${r.task}` : ' (كامل)'}
                  </td>
                  <td
                    className="font-mono-num px-3 py-2 font-bold"
                    style={{ color: gradeColor(r.score) }}
                  >
                    {r.score}
                  </td>
                  <td className="px-3 py-2 text-[var(--xl-text-muted)]">
                    {new Date(r.date).toLocaleString('ar-IQ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
      <>
        {examHistory.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="rounded-md border border-red-300 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            مسح السجل
          </button>
        )}
        <button
          type="button"
          onClick={onOpenCatalog}
          className="rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-3 py-2 text-xs font-medium hover:bg-[var(--xl-hover)]"
        >
          الاختبارات
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md bg-[#107c41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5d31]"
        >
          إغلاق
        </button>
      </>,
      true,
    );
  }

  return null;
}
