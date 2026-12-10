import React, { useEffect, useState } from 'react';
import { BoxSelect, Check, X } from 'lucide-react';
import { ALL_FUNCTIONS } from '../engine/formula';

interface FormulaBarProps {
  nameBoxValue: string;
  formulaValue: string;
  editing: boolean;
  selectMode: boolean;
  onNameBoxCommit: (ref: string) => void;
  onToggleSelectMode: () => void;
  onOpenFnPicker: () => void;
  onFormulaFocus: () => void;
  onFormulaChange: (v: string) => void;
  onCommit: (move?: 'd' | 'r') => void;
  onCancel: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

export function FormulaBar({
  nameBoxValue,
  formulaValue,
  editing,
  selectMode,
  onNameBoxCommit,
  onToggleSelectMode,
  onOpenFnPicker,
  onFormulaFocus,
  onFormulaChange,
  onCommit,
  onCancel,
  inputRef,
}: FormulaBarProps) {
  const [nbDraft, setNbDraft] = useState(nameBoxValue);

  useEffect(() => {
    setNbDraft(nameBoxValue);
  }, [nameBoxValue]);

  // Detect active function name for live syntax hint
  const fnMatch =
    editing && formulaValue.startsWith('=')
      ? /([A-Za-z_]+)\([^()]*$/.exec(formulaValue)
      : null;
  const activeFn = fnMatch
    ? ALL_FUNCTIONS.find((f) => f.name === fnMatch[1].toUpperCase())
    : undefined;

  return (
    <div className="relative flex shrink-0 items-center gap-1.5 border-b border-[var(--xl-border)] bg-[var(--xl-surface)] px-2 py-1.5">
      <input
        type="text"
        aria-label="مربع الاسم"
        dir="ltr"
        value={nbDraft}
        onChange={(e) => setNbDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onNameBoxCommit(nbDraft);
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            setNbDraft(nameBoxValue);
            e.currentTarget.blur();
          }
        }}
        onBlur={() => setNbDraft(nameBoxValue)}
        className="font-mono-num h-8 w-20 shrink-0 rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] text-center text-xs font-semibold text-[var(--xl-text)] focus:border-[#107c41] focus:outline-none"
      />

      <button
        type="button"
        onClick={onToggleSelectMode}
        title="وضع تحديد النطاق باللمس/السحب"
        aria-pressed={selectMode}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border text-xs transition-colors ${
          selectMode
            ? 'border-[#107c41] bg-[#dcfce7] text-[#0b5d31] dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'border-[var(--xl-border)] bg-[var(--xl-surface)] text-[var(--xl-text)] hover:bg-[var(--xl-hover)]'
        }`}
      >
        <BoxSelect className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onOpenFnPicker}
        title="إدراج دالة"
        className="font-mono-num flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] text-xs font-bold italic text-[var(--xl-text)] hover:bg-[var(--xl-hover)]"
      >
        fx
      </button>

      {editing && (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onCancel}
            title="إلغاء (Esc)"
            aria-label="إلغاء"
            className="flex h-8 w-8 items-center justify-center rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onCommit('d')}
            title="تأكيد (Enter)"
            aria-label="تأكيد"
            className="flex h-8 w-8 items-center justify-center rounded border border-[#107c41] bg-[#107c41] text-white hover:bg-[#0b5d31]"
          >
            <Check className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="relative min-w-0 flex-1">
        <input
          ref={inputRef}
          type="text"
          dir="auto"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          value={formulaValue}
          onFocus={onFormulaFocus}
          onChange={(e) => onFormulaChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onCommit('d');
            } else if (e.key === 'Tab') {
              e.preventDefault();
              onCommit('r');
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder="اكتب قيمة أو صيغة مثل =SUM(A1:A5)"
          className="font-mono-num h-8 w-full rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 text-[13px] text-[var(--xl-text)] placeholder:font-sans placeholder:text-xs placeholder:text-[var(--xl-text-muted)] focus:border-[#107c41] focus:outline-none"
        />

        {activeFn && (
          <div className="pointer-events-none absolute top-9 right-0 z-30 flex items-center gap-2 rounded border border-[var(--xl-border)] bg-[var(--xl-surface)] px-2.5 py-1 text-[11px] shadow-md">
            <span dir="ltr" className="font-mono-num font-semibold text-[#107c41] dark:text-emerald-400">
              {activeFn.sig}
            </span>
            <span className="text-[var(--xl-text-muted)]">— {activeFn.ar}</span>
          </div>
        )}
      </div>
    </div>
  );
}
