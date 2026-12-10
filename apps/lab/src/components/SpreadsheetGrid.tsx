import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  colName,
  computeCfBounds,
  contrastColorForBg,
  extractFormulaRefs,
  fmtV,
  K,
  lit,
  NC,
  NR,
  scaleCol,
  WorkbookEvaluator,
  XE,
} from '../engine/formula';
import type {
  CellPos,
  ChartConfig,
  SelectionRange,
  Sheet,
  Workbook,
} from '../types/excel';
import { ChartOverlay } from './ChartOverlay';

interface SpreadsheetGridProps {
  doc: Workbook;
  sheet: Sheet;
  zoom: number;
  dark: boolean;
  sel: CellPos;
  range: SelectionRange;
  editing: boolean;
  inlineEditing: boolean;
  draftFormula: string;
  selectMode: boolean;
  showFormulas: boolean;
  showGridlines: boolean;
  showHeaders: boolean;
  examSubmitted: boolean;
  onSelectCell: (r: number, c: number, extend: boolean) => void;
  onSelectRow: (r: number) => void;
  onSelectCol: (c: number) => void;
  onSelectAll: () => void;
  onStartInlineEdit: () => void;
  onDraftChange: (v: string) => void;
  onCommitEdit: (move?: 'd' | 'r') => void;
  onCancelEdit: () => void;
  onFormulaPointInsert: (r: number, c: number, extend: boolean) => void;
  onFillHandleDrop: (src: SelectionRange, tr: number, tc: number) => void;
  onResizeCol: (c: number, width: number, snap?: boolean) => void;
  onAutoFitCol: (c: number) => void;
  onResizeRow: (r: number, height: number, snap?: boolean) => void;
  onUpdateChart: (id: number, patch: Partial<ChartConfig>, snap?: boolean) => void;
  onDeleteChart: (id: number) => void;
  onRenameChart: (ch: ChartConfig) => void;
  onContextAction: (
    action: 'copy' | 'cut' | 'paste' | 'insRow' | 'insCol' | 'delRow' | 'delCol' | 'merge' | 'clear',
  ) => void;
}

export function SpreadsheetGrid({
  doc,
  sheet,
  zoom,
  dark,
  sel,
  range,
  editing,
  inlineEditing,
  draftFormula,
  selectMode,
  showFormulas,
  showGridlines,
  showHeaders,
  examSubmitted,
  onSelectCell,
  onSelectRow,
  onSelectCol,
  onSelectAll,
  onStartInlineEdit,
  onDraftChange,
  onCommitEdit,
  onCancelEdit,
  onFormulaPointInsert,
  onFillHandleDrop,
  onResizeCol,
  onAutoFitCol,
  onResizeRow,
  onUpdateChart,
  onDeleteChart,
  onRenameChart,
  onContextAction,
}: SpreadsheetGridProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sboxRef = useRef<HTMLDivElement>(null);
  const inlineRef = useRef<HTMLInputElement>(null);
  const tdRefs = useRef<Map<string, HTMLTableCellElement>>(new Map());

  const [fhRect, setFhRect] = useState<{ left: number; top: number } | null>(null);
  const [inlineRect, setInlineRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);

  const dragState = useRef<{ active: boolean; insMode: boolean; lastR: number; lastC: number }>({
    active: false,
    insMode: false,
    lastR: -1,
    lastC: -1,
  });

  // Evaluate workbook once per doc change
  const { evalMap, cfRules } = useMemo(() => {
    const ev = new WorkbookEvaluator(doc);
    const map = new Map<string, ReturnType<WorkbookEvaluator['safe']>>();
    for (const k in sheet.cells) {
      const m = /^([A-Z]{1,2})(\d+)$/.exec(k);
      if (!m) continue;
      let c = 0;
      for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
      const r = +m[2] - 1;
      const ci = c - 1;
      map.set(k, ev.safe(doc.active, r, ci));
    }
    const rules = computeCfBounds(sheet, doc.active, ev);
    return { evalMap: map, cfRules: rules };
  }, [doc, sheet]);

  // Merge lookup
  const { coveredSet, originMap } = useMemo(() => {
    const cov = new Set<string>();
    const org = new Map<string, SelectionRange>();
    sheet.merges.forEach((m) => {
      org.set(`${m.r1},${m.c1}`, m);
      for (let r = m.r1; r <= m.r2; r++) {
        for (let c = m.c1; c <= m.c2; c++) {
          if (r !== m.r1 || c !== m.c1) cov.add(`${r},${c}`);
        }
      }
    });
    return { coveredSet: cov, originMap: org };
  }, [sheet.merges]);

  // Formula reference highlights while editing
  const formulaRefs = useMemo(
    () => (editing && draftFormula.startsWith('=') ? extractFormulaRefs(draftFormula) : []),
    [editing, draftFormula],
  );

  const headH = Math.round(30 * zoom);
  const rowNumW = Math.round(44 * zoom);
  const colW = (c: number) => Math.round((sheet.cw[c] || 88) * zoom);
  const rowH = (r: number) => Math.round((sheet.rh[r] || 28) * zoom);

  // Check if formula accepts point-and-click cell insertion
  const OPEND = /[=+\-*/^&(,;<>:]$/;
  const canPointInsert = editing && draftFormula.startsWith('=') && OPEND.test(draftFormula);

  // Position Fill Handle and Inline Editor
  useEffect(() => {
    const sbox = sboxRef.current;
    if (!sbox) return;
    const sb = sbox.getBoundingClientRect();

    // Fill handle attaches to bottom-left corner of range's end cell (accounting for merges)
    if (!editing && !examSubmitted) {
      let targetR = range.r2;
      let targetC = range.c2;
      const endMerge = sheet.merges.find(
        (m) => targetR >= m.r1 && targetR <= m.r2 && targetC >= m.c1 && targetC <= m.c2,
      );
      if (endMerge) {
        targetR = endMerge.r1;
        targetC = endMerge.c1;
      }
      const endEl = tdRefs.current.get(`${targetR},${targetC}`);
      if (endEl) {
        const b = endEl.getBoundingClientRect();
        setFhRect({
          left: b.left - sb.left - 6,
          top: b.bottom - sb.top - 6,
        });
      } else {
        setFhRect(null);
      }
    } else {
      setFhRect(null);
    }

    if (inlineEditing) {
      const selEl = tdRefs.current.get(`${sel.r},${sel.c}`);
      if (selEl) {
        const b = selEl.getBoundingClientRect();
        setInlineRect({
          left: b.left - sb.left,
          top: b.top - sb.top,
          width: Math.max(b.width, 120),
          height: b.height,
        });
      }
    } else {
      setInlineRect(null);
    }
  }, [sel, range, editing, inlineEditing, examSubmitted, sheet.merges, sheet.cw, sheet.rh, zoom]);

  useEffect(() => {
    if (inlineEditing && inlineRef.current) {
      inlineRef.current.focus();
      const len = inlineRef.current.value.length;
      inlineRef.current.setSelectionRange(len, len);
    }
  }, [inlineEditing]);

  // Close context menu on click away
  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [ctxMenu]);

  // Scroll active cell into view when selection moves
  useEffect(() => {
    const el = tdRefs.current.get(`${sel.r},${sel.c}`);
    if (el) {
      try {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch {
        // ignore
      }
    }
  }, [sel.r, sel.c]);

  // Global drag selection handlers
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragState.current.active) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const td = el?.closest?.('td[data-r]') as HTMLElement | null;
      if (!td) return;
      const r = Number(td.dataset.r);
      const c = Number(td.dataset.c);
      if (r === dragState.current.lastR && c === dragState.current.lastC) return;
      dragState.current.lastR = r;
      dragState.current.lastC = c;
      if (dragState.current.insMode) {
        onFormulaPointInsert(r, c, true);
      } else {
        onSelectCell(r, c, true);
      }
    };
    const onUp = () => {
      dragState.current.active = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [onFormulaPointInsert, onSelectCell]);

  const handleCellPointerDown = (e: React.PointerEvent, r: number, c: number) => {
    if (e.button === 2) {
      // Right-click: keep range if inside range, otherwise select cell
      const inside = r >= range.r1 && r <= range.r2 && c >= range.c1 && c <= range.c2;
      if (!inside) onSelectCell(r, c, false);
      return;
    }
    setCtxMenu(null);

    if (canPointInsert) {
      e.preventDefault();
      dragState.current = { active: true, insMode: true, lastR: r, lastC: c };
      onFormulaPointInsert(r, c, false);
      return;
    }

    if (e.pointerType === 'mouse' || selectMode) {
      if (editing) onCommitEdit();
      onSelectCell(r, c, e.shiftKey);
      dragState.current = { active: true, insMode: false, lastR: r, lastC: c };
    } else {
      // Touch tap without selectMode
      if (editing) onCommitEdit();
      if (sel.r === r && sel.c === c && range.r1 === range.r2 && range.c1 === range.c2) {
        onStartInlineEdit();
      } else {
        onSelectCell(r, c, false);
      }
    }
  };

  const handleFillHandleDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const src = { ...range };
    let tr = src.r2;
    let tc = src.c2;

    const onMove = (ev: PointerEvent) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const td = el?.closest?.('td[data-r]') as HTMLElement | null;
      if (!td) return;
      const r = Number(td.dataset.r);
      const c = Number(td.dataset.c);
      const dr = r - src.r2;
      const dc = c - src.c2;
      if (dr > 0 && dr >= dc) {
        tr = r;
        tc = src.c2;
      } else if (dc > 0) {
        tc = c;
        tr = src.r2;
      } else {
        tr = src.r2;
        tc = src.c2;
      }
      onSelectCell(tr, tc, true);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (tr > src.r2 || tc > src.c2) {
        onFillHandleDrop(src, tr, tc);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Column & Row border drag resize
  const startColResize = (e: React.PointerEvent, c: number) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const baseW = sheet.cw[c] || 88;
    let moved = false;
    const onMove = (ev: PointerEvent) => {
      // In RTL, column extends to the left, so moving left (dx < 0) widens the column
      const dx = startX - ev.clientX;
      if (Math.abs(dx) > 2) moved = true;
      const nextW = Math.max(36, Math.round(baseW + dx / zoom));
      onResizeCol(c, nextW, false);
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        const dx = startX - ev.clientX;
        onResizeCol(c, Math.max(36, Math.round(baseW + dx / zoom)), true);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRowResize = (e: React.PointerEvent, r: number) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const baseH = sheet.rh[r] || 28;
    let moved = false;
    const onMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      if (Math.abs(dy) > 2) moved = true;
      onResizeRow(r, Math.max(20, Math.round(baseH + dy / zoom)), false);
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        const dy = ev.clientY - startY;
        onResizeRow(r, Math.max(20, Math.round(baseH + dy / zoom)), true);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const cellBorderColor = dark ? '#cbd5e1' : '#1e293b';

  return (
    <div
      ref={wrapRef}
      className={`xl-scroll relative min-w-0 flex-1 overflow-auto bg-[var(--xl-surface)] ${
        selectMode ? 'touch-none' : ''
      }`}
    >
      <div ref={sboxRef} className="relative w-max min-w-full">
        <table
          dir="rtl"
          className="border-collapse table-fixed bg-[var(--xl-surface)]"
          style={{ fontSize: `${Math.round(13 * zoom)}px` }}
        >
          <colgroup>
            {showHeaders && <col style={{ width: rowNumW }} />}
            {Array.from({ length: NC }, (_, c) => (
              <col key={c} style={{ width: colW(c) }} />
            ))}
          </colgroup>

          {showHeaders && (
            <thead>
              <tr style={{ height: headH }}>
                <th
                  onClick={onSelectAll}
                  title="تحديد الكل"
                  className="sticky top-0 right-0 z-30 cursor-pointer border border-[var(--xl-gridline)] bg-[var(--xl-header)] select-none"
                />
                {Array.from({ length: NC }, (_, c) => {
                  const isHl = c >= range.c1 && c <= range.c2;
                  return (
                    <th
                      key={c}
                      onClick={() => onSelectCol(c)}
                      className={`font-mono-num sticky top-0 z-20 cursor-pointer border border-[var(--xl-gridline)] text-xs font-medium select-none ${
                        isHl
                          ? 'bg-[var(--xl-active-soft)] font-bold text-[#107c41] dark:text-emerald-300'
                          : 'bg-[var(--xl-header)] text-[var(--xl-text)]'
                      }`}
                    >
                      {colName(c)}
                      {/* Left edge resize handle in RTL */}
                      <div
                        onPointerDown={(e) => startColResize(e, c)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          onAutoFitCol(c);
                        }}
                        title="اسحب لتغيير عرض العمود أو انقر مرتين للملاءمة"
                        className="absolute top-0 bottom-0 left-0 w-1.5 cursor-col-resize hover:bg-[#107c41]/50"
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
          )}

          <tbody>
            {Array.from({ length: NR }, (_, r) => {
              if (sheet.hidden[r]) return null;
              const isRowHl = r >= range.r1 && r <= range.r2;
              const isFrozen = Boolean(sheet.freeze) && r === 0;
              return (
                <tr key={r} style={{ height: rowH(r) }}>
                  {showHeaders && (
                    <th
                      onClick={() => onSelectRow(r)}
                      style={isFrozen ? { top: showHeaders ? headH : 0 } : undefined}
                      className={`font-mono-num sticky right-0 z-10 cursor-pointer border border-[var(--xl-gridline)] text-xs font-medium select-none ${
                        isRowHl
                          ? 'bg-[var(--xl-active-soft)] font-bold text-[#107c41] dark:text-emerald-300'
                          : 'bg-[var(--xl-header)] text-[var(--xl-text)]'
                      }`}
                    >
                      {r + 1}
                      <div
                        onPointerDown={(e) => startRowResize(e, r)}
                        title="اسحب لتغيير ارتفاع الصف"
                        className="absolute right-0 bottom-0 left-0 h-1.5 cursor-row-resize hover:bg-[#107c41]/50"
                      />
                    </th>
                  )}

                  {Array.from({ length: NC }, (_, c) => {
                    if (coveredSet.has(`${r},${c}`)) return null;
                    const merge = originMap.get(`${r},${c}`);
                    const k = K(r, c);
                    const cell = sheet.cells[k];
                    const s = cell?.s || {};
                    const val = cell ? (evalMap.get(k) ?? '') : '';

                    const displayText = !cell
                      ? ''
                      : showFormulas && typeof cell.v === 'string' && cell.v[0] === '='
                        ? cell.v
                        : fmtV(val, s, cell.v);

                    const isNum = typeof val === 'number';
                    const isErr = val instanceof XE;
                    const align =
                      s.al || (isNum ? 'left' : typeof val === 'boolean' || isErr ? 'center' : 'right');

                    // Conditional formatting
                    let bg = s.bg;
                    let col = s.c;
                    for (const rule of cfRules) {
                      if (r < rule.r1 || r > rule.r2 || c < rule.c1 || c > rule.c2) continue;
                      if (rule.op === 'scale') {
                        if (isNum && (rule.max ?? 0) > (rule.min ?? 0)) {
                          bg = scaleCol((val - rule.min!) / (rule.max! - rule.min!));
                        }
                        continue;
                      }
                      let ok = false;
                      const fv = lit(String(rule.val ?? ''));
                      if (rule.op === 'has') {
                        ok = String(val).toLowerCase().includes(String(rule.val ?? '').toLowerCase());
                      } else if (isNum && typeof fv === 'number') {
                        ok =
                          rule.op === '>'
                            ? val > fv
                            : rule.op === '<'
                              ? val < fv
                              : val === fv;
                      } else if (rule.op === '=') {
                        ok = String(val) === String(rule.val ?? '');
                      }
                      if (ok) {
                        bg = rule.bg;
                        col = rule.c;
                      }
                    }

                    // Ensure readable text when cell has custom background without explicit font color
                    if (bg && !col) {
                      col = contrastColorForBg(bg);
                    }
                    if (isErr && !col) {
                      col = dark ? '#fca5a5' : '#dc2626';
                    }

                    const isSelected = r === sel.r && c === sel.c;
                    const inRange =
                      r >= range.r1 && r <= range.r2 && c >= range.c1 && c <= range.c2;

                    // Formula reference highlight
                    const fRef = formulaRefs.find(
                      (rf) => r >= rf.r1 && r <= rf.r2 && c >= rf.c1 && c <= rf.c2,
                    );

                    const styleObj: React.CSSProperties = {
                      textAlign: align,
                      fontWeight: s.b ? 700 : undefined,
                      fontStyle: s.i ? 'italic' : undefined,
                      textDecoration: s.u ? 'underline' : undefined,
                      backgroundColor: bg || undefined,
                      color: col || undefined,
                      fontSize: s.fs ? `${Math.round(s.fs * zoom)}px` : undefined,
                      fontFamily: s.ff || undefined,
                      whiteSpace: s.wrap ? 'normal' : 'nowrap',
                      borderTop: s.bt ? `2px solid ${cellBorderColor}` : undefined,
                      borderBottom: s.bb ? `2px solid ${cellBorderColor}` : undefined,
                      borderLeft: s.bl ? `2px solid ${cellBorderColor}` : undefined,
                      borderRight: s.br ? `2px solid ${cellBorderColor}` : undefined,
                      top: isFrozen ? (showHeaders ? headH : 0) : undefined,
                      boxShadow: fRef
                        ? `inset 0 0 0 2px ${fRef.color}`
                        : inRange && !(range.r1 === range.r2 && range.c1 === range.c2)
                          ? 'inset 0 0 0 999px rgba(16, 124, 65, 0.12)'
                          : undefined,
                    };

                    return (
                      <td
                        key={c}
                        ref={(el) => {
                          if (el) tdRefs.current.set(`${r},${c}`, el);
                          else tdRefs.current.delete(`${r},${c}`);
                        }}
                        data-r={r}
                        data-c={c}
                        rowSpan={merge ? merge.r2 - merge.r1 + 1 : undefined}
                        colSpan={merge ? merge.c2 - merge.c1 + 1 : undefined}
                        onPointerDown={(e) => handleCellPointerDown(e, r, c)}
                        onDoubleClick={() => {
                          onSelectCell(r, c, false);
                          onStartInlineEdit();
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setCtxMenu({
                            x: Math.min(e.clientX, window.innerWidth - 190),
                            y: Math.min(e.clientY, window.innerHeight - 280),
                          });
                        }}
                        style={styleObj}
                        className={`tabular-nums cursor-cell overflow-hidden px-1.5 select-none ${
                          showGridlines
                            ? 'border border-[var(--xl-gridline)]'
                            : 'border border-transparent'
                        } ${isFrozen ? 'sticky z-[5] bg-[var(--xl-surface)]' : ''} ${
                          isSelected
                            ? 'relative z-10 outline-2 -outline-offset-2 outline-[#107c41] dark:outline-emerald-400'
                            : ''
                        }`}
                      >
                        {displayText}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Charts Layer */}
        <ChartOverlay
          charts={sheet.charts}
          doc={doc}
          dark={dark}
          onUpdateChart={onUpdateChart}
          onDeleteChart={onDeleteChart}
          onRenameChart={onRenameChart}
        />

        {/* Fill Handle */}
        {fhRect && (
          <div
            onPointerDown={handleFillHandleDown}
            title="اسحب لتعبئة تلقائية"
            style={{ left: fhRect.left, top: fhRect.top }}
            className="absolute z-30 h-3 w-3 cursor-crosshair touch-none rounded-[2px] border-2 border-white bg-[#107c41] shadow dark:bg-emerald-400"
          />
        )}

        {/* Inline Floating Cell Editor */}
        {inlineEditing && inlineRect && (
          <input
            ref={inlineRef}
            type="text"
            dir="auto"
            value={draftFormula}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onCommitEdit('d');
              } else if (e.key === 'Tab') {
                e.preventDefault();
                onCommitEdit('r');
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onCancelEdit();
              }
            }}
            style={{
              left: inlineRect.left,
              top: inlineRect.top,
              minWidth: inlineRect.width,
              height: inlineRect.height,
            }}
            className="font-mono-num absolute z-30 border-2 border-[#107c41] bg-[var(--xl-surface)] px-1.5 text-[13px] text-[var(--xl-text)] shadow-md focus:outline-none dark:border-emerald-400"
          />
        )}
      </div>

      {/* Right-click Context Menu */}
      {ctxMenu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          className="fixed z-50 w-44 rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)] py-1 shadow-xl"
        >
          {(
            [
              ['نسخ (Ctrl+C)', 'copy'],
              ['قص (Ctrl+X)', 'cut'],
              ['لصق', 'paste'],
              ['—', null],
              ['إدراج صف', 'insRow'],
              ['إدراج عمود', 'insCol'],
              ['حذف الصف', 'delRow'],
              ['حذف العمود', 'delCol'],
              ['—', null],
              ['دمج / إلغاء الدمج', 'merge'],
              ['مسح المحتوى', 'clear'],
            ] as const
          ).map(([label, act], idx) =>
            act == null ? (
              <div key={idx} className="my-1 border-t border-[var(--xl-border)]" />
            ) : (
              <button
                key={act}
                type="button"
                onClick={() => {
                  setCtxMenu(null);
                  onContextAction(act);
                }}
                className="block w-full px-3 py-1.5 text-right text-xs text-[var(--xl-text)] hover:bg-[var(--xl-hover)]"
              >
                {label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
