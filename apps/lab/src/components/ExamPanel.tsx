import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, Lightbulb, Send, X } from 'lucide-react';
import { formatTimer } from '../engine/exams';
import type { Exam, ExamTask } from '../types/excel';

interface ExamPanelProps {
  exam: Exam;
  task: ExamTask;
  taskIdx: number;
  mode: 'single' | 'full';
  studentName: string;
  elapsedSec: number;
  limitMin: number;
  submitted: boolean;
  criteriaPassed: boolean[];
  liveScore: number;
  onSubmit: () => void;
  onExit: () => void;
}

export function ExamPanel({
  exam,
  task,
  taskIdx,
  mode,
  studentName,
  elapsedSec,
  limitMin,
  submitted,
  criteriaPassed,
  liveScore,
  onSubmit,
  onExit,
}: ExamPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});

  const remaining = limitMin ? Math.max(0, limitMin * 60 - elapsedSec) : null;
  const timerText = remaining != null ? formatTimer(remaining) : formatTimer(elapsedSec);
  const isUrgent = remaining != null && remaining <= 60;

  return (
    <aside className="flex max-h-[42vh] w-full shrink-0 flex-col border-t border-[var(--xl-border)] bg-[var(--xl-surface)] md:max-h-none md:w-[340px] md:border-t-0 md:border-r">
      {/* Header */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="flex w-full items-center justify-between gap-2 bg-[#0a4d8c] px-3.5 py-2.5 text-right text-white"
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold">
            {exam.title} · {task.title}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-white/80">
            الطالب: {studentName}
            {mode === 'full' ? ` · المهمة ${taskIdx + 1} من ${exam.tasks.length}` : ''}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`font-mono-num inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
              isUrgent ? 'bg-red-600 text-white' : 'bg-white/15 text-white'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {timerText}
          </span>
          <span className="md:hidden">
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </div>
      </button>

      {/* Body */}
      {!collapsed && (
        <>
          <div className="xl-scroll flex-1 overflow-y-auto p-3">
            {/* Goal */}
            <div className="mb-3 rounded-lg border border-amber-300/80 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100">
              <span className="font-bold">المطلوب: </span>
              {task.goal}
            </div>

            {/* Progress */}
            <div className="mb-3">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-[var(--xl-text-muted)]">التقدم الفوري</span>
                <span className="font-mono-num font-bold text-[#107c41] dark:text-emerald-400">
                  {liveScore} / 100
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--xl-hover)]">
                <div
                  className="h-full rounded-full bg-[#107c41] transition-all duration-300 dark:bg-emerald-500"
                  style={{ width: `${liveScore}%` }}
                />
              </div>
            </div>

            {/* Criteria list */}
            <ol className="space-y-2">
              {task.crit.map((cr, i) => {
                const ok = Boolean(criteriaPassed[i]);
                const hintShown = Boolean(openHints[i]);
                return (
                  <li
                    key={i}
                    className={`rounded-lg border p-2.5 text-xs transition-colors ${
                      ok
                        ? 'border-emerald-400/70 bg-emerald-50/80 dark:border-emerald-700/70 dark:bg-emerald-950/35'
                        : 'border-[var(--xl-border)] bg-[var(--xl-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                          ok ? 'bg-[#107c41] dark:bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
                        }`}
                      >
                        {ok ? <Check className="h-3 w-3" /> : i + 1}
                      </span>
                      <div className="min-w-0 flex-1 leading-relaxed text-[var(--xl-text)]">
                        <div>{cr.t}</div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--xl-text-muted)]">
                          <span className="font-mono-num">{cr.p} درجة</span>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenHints((prev) => ({ ...prev, [i]: !prev[i] }))
                            }
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-sky-400"
                          >
                            <Lightbulb className="h-3 w-3" />
                            <span>{hintShown ? 'إخفاء التلميح' : 'تلميح'}</span>
                          </button>
                        </div>
                        {hintShown && (
                          <div className="mt-1.5 rounded border border-amber-300/70 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                            {cr.h}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center gap-2 border-t border-[var(--xl-border)] p-2.5">
            <button
              type="button"
              onClick={onSubmit}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#0a4d8c] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083d70]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitted ? 'عرض النتيجة' : 'تسليم المهمة'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--xl-border)] bg-[var(--xl-surface)] px-3 py-2 text-xs font-medium text-[var(--xl-text)] transition-colors hover:bg-[var(--xl-hover)]"
            >
              <X className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
