import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { ExamPanel } from '../components/ExamPanel';
import { FormulaBar } from '../components/FormulaBar';
import { ActiveModal, Modals } from '../components/Modals';
import { Ribbon, RibbonActions } from '../components/Ribbon';
import { SpreadsheetGrid } from '../components/SpreadsheetGrid';
import { TopBar } from '../components/TopBar';
import { EXAMS } from '../engine/exams';
import {
  adjRefs,
  cmpV,
  colName,
  fmtV,
  K,
  lit,
  mkSheet,
  NC,
  nextFillVal,
  norm,
  NR,
  pk,
  shiftF,
  WorkbookEvaluator,
  XE,
} from '../engine/formula';
import {
  exportWorkbookCsv,
  exportWorkbookXlsx,
  parseCsvToWorkbook,
  parseXlsxToWorkbook,
} from '../engine/io';
import { createTemplateWorkbook } from '../engine/templates';
import type {
  CellData,
  CellPos,
  CellStyle,
  ChartConfig,
  ChartType,
  CondOp,
  EvalFlags,
  Exam,
  ExamConfig,
  ExamHistoryItem,
  RibbonTabId,
  SelectionRange,
  Sheet,
  Workbook,
} from '../types/excel';

const LS = {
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
      // ignore quota errors
    }
  },
};

function sanitizeWorkbook(raw: Workbook | null): Workbook {
  if (!raw || !Array.isArray(raw.sheets) || raw.sheets.length === 0) {
    return { sheets: [mkSheet('ورقة1')], active: 0 };
  }
  return {
    active: Math.max(0, Math.min(raw.active || 0, raw.sheets.length - 1)),
    sheets: raw.sheets.map((s) => ({
      name: s.name || 'ورقة1',
      cells: s.cells || {},
      cw: s.cw || {},
      rh: s.rh || {},
      hidden: s.hidden || {},
      merges: Array.isArray(s.merges) ? s.merges : [],
      cf: Array.isArray(s.cf) ? s.cf : [],
      charts: Array.isArray(s.charts)
        ? s.charts.map((ch) => ({
            ...ch,
            rx: typeof ch.rx === 'number' ? ch.rx : 280,
          }))
        : [],
      freeze: s.freeze || 0,
    })),
  };
}

interface ClipData {
  r1: number;
  c1: number;
  rows: (CellData | null)[][];
  tsv: string;
}

interface ExamRunState {
  active: boolean;
  exam: Exam | null;
  taskIdx: number;
  mode: 'single' | 'full';
  scores: number[];
  submitted: boolean;
  t0: number;
  elapsedSec: number;
}

export interface ExcelAppProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
  openExamCatalogOnMount?: boolean;
}

export function ExcelApp({
  studentName,
  onStudentNameChange,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
  openExamCatalogOnMount,
}: ExcelAppProps) {
  const [doc, setDoc] = useState<Workbook>(() =>
    sanitizeWorkbook(LS.get<Workbook | null>('xl_doc', null)),
  );
  const [hist, setHist] = useState<Workbook[]>([]);
  const [redo, setRedo] = useState<Workbook[]>([]);

  const chartUidRef = useRef<number>(
    Math.max(1, ...doc.sheets.flatMap((s) => s.charts.map((c) => c.id))) + 1,
  );
  const nextChartId = useCallback(() => chartUidRef.current++, []);

  const [activeTab, setActiveTab] = useState<RibbonTabId>(openExamCatalogOnMount ? 'ex' : 'home');
  const [sel, setSel] = useState<CellPos>({ r: 0, c: 0 });
  const [anchor, setAnchor] = useState<CellPos>({ r: 0, c: 0 });
  const [range, setRange] = useState<SelectionRange>({ r1: 0, c1: 0, r2: 0, c2: 0 });

  const [editing, setEditing] = useState(false);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [draftFormula, setDraftFormula] = useState('');
  const formulaBaseRef = useRef<string | null>(null);
  const formulaInsertingRef = useRef(false);

  const [selectMode, setSelectMode] = useState(false);
  const [showFormulas, setShowFormulas] = useState(false);
  const [showGridlines, setShowGridlines] = useState(true);
  const [showHeaders, setShowHeaders] = useState(true);
  const [zoom, setZoom] = useState(1);

  const [clip, setClip] = useState<ClipData | null>(null);
  const [flags, setFlags] = useState<EvalFlags>({});
  const [modal, setModal] = useState<ActiveModal>(
    openExamCatalogOnMount ? { type: 'catalog' } : null,
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const toast = useCallback((msg: string, ms = 2500) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), ms);
  }, []);

  const [sheetMenu, setSheetMenu] = useState<{ idx: number; left: number; bottom: number } | null>(
    null,
  );

  // Exam persistent state
  const [examConfig, setExamConfig] = useState<ExamConfig>(() => {
    const saved = LS.get<Partial<ExamConfig>>('xl_cfg', {});
    return Object.assign({ name: studentName || '', min: 0 }, saved, {
      name: studentName || saved.name || '',
    });
  });

  useEffect(() => {
    setExamConfig((prev) => {
      if (prev.name === studentName) return prev;
      const next = { ...prev, name: studentName };
      LS.set('xl_cfg', next);
      return next;
    });
  }, [studentName]);

  const [examProgress, setExamProgress] = useState<Record<string, Record<string, number>>>(() =>
    LS.get('xl_prog', {}),
  );
  const [examHistory, setExamHistory] = useState<ExamHistoryItem[]>(() =>
    LS.get('xl_hist', []),
  );
  const [examRun, setExamRun] = useState<ExamRunState>({
    active: false,
    exam: null,
    taskIdx: 0,
    mode: 'single',
    scores: [],
    submitted: false,
    t0: 0,
    elapsedSec: 0,
  });

  const formulaInputRef = useRef<HTMLInputElement | null>(null);
  const openFileInputRef = useRef<HTMLInputElement | null>(null);

  const sheet = doc.sheets[doc.active] || doc.sheets[0];

  // Auto-save workbook when not in exam mode
  useEffect(() => {
    if (!examRun.active) {
      LS.set('xl_doc', doc);
    }
  }, [doc, examRun.active]);

  // Sync formula bar text when selection changes outside editing
  useEffect(() => {
    if (!editing) {
      const cell = sheet.cells[K(sel.r, sel.c)];
      setDraftFormula(cell ? cell.v : '');
    }
  }, [sel, sheet, editing]);

  const mutateDoc = useCallback(
    (updater: (prev: Workbook) => Workbook, recordHistory = true) => {
      setDoc((prev) => {
        if (recordHistory) {
          setHist((h) => [...h.slice(-39), structuredClone(prev)]);
          setRedo([]);
        }
        return updater(structuredClone(prev));
      });
    },
    [],
  );

  const resetSelection = useCallback(() => {
    setSel({ r: 0, c: 0 });
    setAnchor({ r: 0, c: 0 });
    setRange({ r1: 0, c1: 0, r2: 0, c2: 0 });
  }, []);

  const selectCell = useCallback(
    (r: number, c: number, extend: boolean) => {
      const cr = Math.max(0, Math.min(NR - 1, r));
      const cc = Math.max(0, Math.min(NC - 1, c));
      if (extend) {
        setRange({
          r1: Math.min(anchor.r, cr),
          c1: Math.min(anchor.c, cc),
          r2: Math.max(anchor.r, cr),
          c2: Math.max(anchor.c, cc),
        });
      } else {
        const merge = sheet.merges.find(
          (m) => cr >= m.r1 && cr <= m.r2 && cc >= m.c1 && cc <= m.c2,
        );
        if (merge) {
          setSel({ r: merge.r1, c: merge.c1 });
          setAnchor({ r: merge.r1, c: merge.c1 });
          setRange({ ...merge });
        } else {
          setSel({ r: cr, c: cc });
          setAnchor({ r: cr, c: cc });
          setRange({ r1: cr, c1: cc, r2: cr, c2: cc });
        }
      }
    },
    [anchor, sheet.merges],
  );

  const moveSel = useCallback(
    (dr: number, dc: number, extend = false) => {
      const cr = extend ? (anchor.r === range.r1 ? range.r2 : range.r1) : sel.r;
      const cc = extend ? (anchor.c === range.c1 ? range.c2 : range.c1) : sel.c;
      selectCell(cr + dr, cc + dc, extend);
    },
    [anchor, range, sel, selectCell],
  );

  const startEdit = useCallback(
    (initialText: string | null, inline: boolean) => {
      const cur = sheet.cells[K(sel.r, sel.c)]?.v ?? '';
      setEditing(true);
      setInlineEditing(inline);
      setDraftFormula(initialText ?? cur);
      formulaBaseRef.current = null;
      formulaInsertingRef.current = false;
      if (!inline) {
        setTimeout(() => formulaInputRef.current?.focus(), 0);
      }
    },
    [sel, sheet.cells],
  );

  const commitEdit = useCallback(
    (move?: 'd' | 'r') => {
      if (!editing) return;
      const val = norm(draftFormula);
      setEditing(false);
      setInlineEditing(false);
      formulaBaseRef.current = null;
      formulaInsertingRef.current = false;

      mutateDoc((d) => {
        const s = d.sheets[d.active];
        const k = K(sel.r, sel.c);
        const existing = s.cells[k];
        if (val === '' && (!existing || !existing.s || Object.keys(existing.s).length === 0)) {
          delete s.cells[k];
        } else {
          s.cells[k] = { ...(existing || {}), v: val };
        }
        return d;
      });

      if (move === 'd') selectCell(sel.r + 1, sel.c, false);
      else if (move === 'r') selectCell(sel.r, sel.c + 1, false);
    },
    [editing, draftFormula, mutateDoc, sel, selectCell],
  );

  const cancelEdit = useCallback(() => {
    setEditing(false);
    setInlineEditing(false);
    formulaBaseRef.current = null;
    formulaInsertingRef.current = false;
    const cur = sheet.cells[K(sel.r, sel.c)]?.v ?? '';
    setDraftFormula(cur);
  }, [sel, sheet.cells]);

  const handleFormulaPointInsert = useCallback(
    (r: number, c: number, extend: boolean) => {
      if (!formulaInsertingRef.current) {
        formulaBaseRef.current = draftFormula;
        formulaInsertingRef.current = true;
      }
      selectCell(r, c, extend);
      const nextR1 = extend ? Math.min(anchor.r, r) : r;
      const nextR2 = extend ? Math.max(anchor.r, r) : r;
      const nextC1 = extend ? Math.min(anchor.c, c) : c;
      const nextC2 = extend ? Math.max(anchor.c, c) : c;
      const refStr =
        nextR1 === nextR2 && nextC1 === nextC2
          ? K(nextR1, nextC1)
          : `${K(nextR1, nextC1)}:${K(nextR2, nextC2)}`;
      setDraftFormula((formulaBaseRef.current ?? '=') + refStr);
    },
    [anchor, draftFormula, selectCell],
  );

  // Style helpers
  const applyStylePatch = useCallback(
    (patch: Partial<CellStyle>) => {
      mutateDoc((d) => {
        const s = d.sheets[d.active];
        for (let r = range.r1; r <= range.r2; r++) {
          for (let c = range.c1; c <= range.c2; c++) {
            const k = K(r, c);
            const cell = s.cells[k] || (s.cells[k] = { v: '' });
            const st: CellStyle = { ...(cell.s || {}) };
            (Object.keys(patch) as (keyof CellStyle)[]).forEach((key) => {
              const val = patch[key];
              if (val == null || val === '' || (val === 0 && key !== 'dec')) {
                delete st[key];
              } else {
                (st as Record<string, unknown>)[key] = val;
              }
            });
            if (Object.keys(st).length === 0) {
              delete cell.s;
              if (cell.v === '') delete s.cells[k];
            } else {
              cell.s = st;
            }
          }
        }
        return d;
      });
    },
    [mutateDoc, range],
  );

  const curStyle = sheet.cells[K(sel.r, sel.c)]?.s || {};
  const isMerged = sheet.merges.some((m) => m.r1 === sel.r && m.c1 === sel.c);

  const usedBox = useCallback(
    (s: Sheet): SelectionRange | null => {
      let r1 = 1e9;
      let r2 = -1;
      let c1 = 1e9;
      let c2 = -1;
      for (const k in s.cells) {
        if (s.cells[k].v === '') continue;
        const p = pk(k);
        if (!p) continue;
        r1 = Math.min(r1, p[0]);
        r2 = Math.max(r2, p[0]);
        c1 = Math.min(c1, p[1]);
        c2 = Math.max(c2, p[1]);
      }
      return r2 < 0 ? null : { r1, c1, r2, c2 };
    },
    [],
  );

  // Fill range helper
  const fillRange = useCallback(
    (src: SelectionRange, tr: number, tc: number, ser?: boolean) => {
      mutateDoc((d) => {
        const S = d.sheets[d.active];
        if (tr > src.r2) {
          for (let c = src.c1; c <= src.c2; c++) {
            const srcCells: (CellData | null)[] = [];
            for (let r = src.r1; r <= src.r2; r++) {
              srcCells.push(S.cells[K(r, c)] || null);
            }
            for (let r = src.r2 + 1; r <= tr; r++) {
              const k = r - src.r2 - 1;
              const v = nextFillVal(srcCells, k, r, c, src.r1, c, ser);
              const sx = srcCells[k % srcCells.length];
              const n: CellData = sx ? structuredClone(sx) : { v: '' };
              n.v = v;
              if (v === '' && !n.s) delete S.cells[K(r, c)];
              else S.cells[K(r, c)] = n;
            }
          }
        } else if (tc > src.c2) {
          for (let r = src.r1; r <= src.r2; r++) {
            const srcCells: (CellData | null)[] = [];
            for (let c = src.c1; c <= src.c2; c++) {
              srcCells.push(S.cells[K(r, c)] || null);
            }
            for (let c = src.c2 + 1; c <= tc; c++) {
              const k = c - src.c2 - 1;
              const v = nextFillVal(srcCells, k, r, c, r, src.c1, ser, true);
              const sx = srcCells[k % srcCells.length];
              const n: CellData = sx ? structuredClone(sx) : { v: '' };
              n.v = v;
              if (v === '' && !n.s) delete S.cells[K(r, c)];
              else S.cells[K(r, c)] = n;
            }
          }
        }
        return d;
      });
      setRange({ ...src, r2: tr, c2: tc });
    },
    [mutateDoc],
  );

  // Structural insert/delete row/col
  const structural = useCallback(
    (axis: 'r' | 'c', at: number, delta: 1 | -1) => {
      mutateDoc((d) => {
        const tsi = d.active;
        d.sheets.forEach((S, si) => {
          for (const k in S.cells) {
            const x = S.cells[k];
            if (typeof x.v === 'string' && x.v[0] === '=') {
              x.v = '=' + adjRefs(x.v.slice(1), d, si, tsi, axis, at, delta);
            }
          }
        });
        const S = d.sheets[tsi];
        const mapCoord = (v: number) => {
          if (delta > 0) return v >= at ? v + delta : v;
          if (v === at) return -1;
          return v > at ? v - 1 : v;
        };
        const nc: Record<string, CellData> = {};
        for (const k in S.cells) {
          const p = pk(k);
          if (!p) continue;
          const v = mapCoord(axis === 'r' ? p[0] : p[1]);
          const limit = axis === 'r' ? NR : NC;
          if (v < 0 || v >= limit) continue;
          nc[axis === 'r' ? K(v, p[1]) : K(p[0], v)] = S.cells[k];
        }
        S.cells = nc;
        const remapDict = (obj: Record<number, number>) => {
          const out: Record<number, number> = {};
          for (const key in obj) {
            const mapped = mapCoord(Number(key));
            if (mapped >= 0) out[mapped] = obj[key];
          }
          return out;
        };
        if (axis === 'r') {
          S.rh = remapDict(S.rh);
          S.hidden = remapDict(S.hidden);
        } else {
          S.cw = remapDict(S.cw);
        }
        S.merges = [];
        return d;
      });
      if (delta > 0) setFlags((f) => ({ ...f, ins: true }));
    },
    [mutateDoc],
  );

  // Copy / Paste
  const copySelection = useCallback(() => {
    const ev = new WorkbookEvaluator(doc);
    const rows: (CellData | null)[][] = [];
    const tsvRows: string[] = [];
    for (let r = range.r1; r <= range.r2; r++) {
      const row: (CellData | null)[] = [];
      const tr: string[] = [];
      for (let c = range.c1; c <= range.c2; c++) {
        const x = sheet.cells[K(r, c)];
        row.push(x ? structuredClone(x) : null);
        const v = ev.safe(doc.active, r, c);
        tr.push(v instanceof XE ? v.c : fmtV(v, x?.s || {}, x?.v));
      }
      rows.push(row);
      tsvRows.push(tr.join('\t'));
    }
    const tsv = tsvRows.join('\n');
    setClip({ r1: range.r1, c1: range.c1, rows, tsv });
    try {
      navigator.clipboard?.writeText(tsv);
    } catch {
      // ignore
    }
    toast('تم النسخ');
  }, [doc, range, sheet.cells, toast]);

  const pasteClip = useCallback(
    (cData: ClipData) => {
      mutateDoc((d) => {
        const S = d.sheets[d.active];
        cData.rows.forEach((row, i) =>
          row.forEach((x, j) => {
            const r = sel.r + i;
            const c = sel.c + j;
            if (r >= NR || c >= NC) return;
            const k = K(r, c);
            if (!x) {
              delete S.cells[k];
              return;
            }
            const n = structuredClone(x);
            if (typeof n.v === 'string' && n.v[0] === '=') {
              n.v = '=' + shiftF(n.v.slice(1), r - (cData.r1 + i), c - (cData.c1 + j));
            }
            S.cells[k] = n;
          }),
        );
        return d;
      });
      setRange({
        r1: sel.r,
        c1: sel.c,
        r2: Math.min(NR - 1, sel.r + cData.rows.length - 1),
        c2: Math.min(NC - 1, sel.c + cData.rows[0].length - 1),
      });
    },
    [mutateDoc, sel],
  );

  const pasteText = useCallback(
    (txt: string) => {
      const lines = txt.replace(/\r/g, '').split('\n');
      mutateDoc((d) => {
        const S = d.sheets[d.active];
        lines.forEach((line, i) =>
          line.split('\t').forEach((v, j) => {
            const r = sel.r + i;
            const c = sel.c + j;
            if (r < NR && c < NC && !(v === '' && i === lines.length - 1)) {
              const k = K(r, c);
              S.cells[k] = { ...(S.cells[k] || {}), v: norm(v) };
            }
          }),
        );
        return d;
      });
    },
    [mutateDoc, sel],
  );

  // Actions object for Ribbon and Shortcuts
  const actions: RibbonActions = useMemo(
    () => ({
      paste: () => {
        if (clip) {
          pasteClip(clip);
        } else {
          navigator.clipboard
            ?.readText()
            .then((t) => t && pasteText(t))
            .catch(() => toast('استخدم Ctrl+V للصق من الحافظة'));
        }
      },
      copy: copySelection,
      cut: () => {
        copySelection();
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          for (let r = range.r1; r <= range.r2; r++) {
            for (let c = range.c1; c <= range.c2; c++) {
              delete S.cells[K(r, c)];
            }
          }
          return d;
        });
      },
      toggleStyle: (key) => applyStylePatch({ [key]: curStyle[key] ? 0 : 1 }),
      setStyle: (patch) => applyStylePatch(patch),
      applyBorders: (kind) => {
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          for (let r = range.r1; r <= range.r2; r++) {
            for (let c = range.c1; c <= range.c2; c++) {
              const k = K(r, c);
              const cell = S.cells[k] || (S.cells[k] = { v: '' });
              const st: CellStyle = { ...(cell.s || {}) };
              if (kind === 'none') {
                delete st.bt;
                delete st.bb;
                delete st.bl;
                delete st.br;
              } else if (kind === 'all') {
                st.bt = st.bb = st.bl = st.br = 1;
              } else if (kind === 'out') {
                if (r === range.r1) st.bt = 1;
                if (r === range.r2) st.bb = 1;
                if (c === range.c1) st.br = 1;
                if (c === range.c2) st.bl = 1;
              } else if (kind === 'bottom') {
                st.bb = 1;
              } else if (kind === 'top') {
                st.bt = 1;
              }
              cell.s = st;
            }
          }
          return d;
        });
      },
      toggleMerge: () => {
        const existingIdx = sheet.merges.findIndex((m) => m.r1 === sel.r && m.c1 === sel.c);
        if (existingIdx >= 0) {
          mutateDoc((d) => {
            d.sheets[d.active].merges.splice(existingIdx, 1);
            return d;
          });
          return;
        }
        if (range.r1 === range.r2 && range.c1 === range.c2) {
          toast('حدد خليتين أو أكثر للدمج');
          return;
        }
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          S.merges = S.merges.filter(
            (x) =>
              x.r2 < range.r1 || x.r1 > range.r2 || x.c2 < range.c1 || x.c1 > range.c2,
          );
          S.merges.push({ ...range });
          const keep = S.cells[K(range.r1, range.c1)]?.v ?? '';
          for (let r = range.r1; r <= range.r2; r++) {
            for (let c = range.c1; c <= range.c2; c++) {
              if (r !== range.r1 || c !== range.c1) delete S.cells[K(r, c)];
            }
          }
          const k0 = K(range.r1, range.c1);
          S.cells[k0] = {
            v: keep,
            s: { ...(S.cells[k0]?.s || {}), al: 'center' },
          };
          return d;
        });
      },
      adjustDec: (delta) => {
        const ev = new WorkbookEvaluator(doc);
        const v = ev.safe(doc.active, sel.r, sel.c);
        let d = curStyle.dec;
        if (d == null) {
          d =
            curStyle.nf === 'num' || curStyle.nf === 'cur'
              ? 2
              : curStyle.nf === 'pct'
                ? 0
                : typeof v === 'number' && String(v).includes('.')
                  ? String(v).split('.')[1].length
                  : 0;
        }
        applyStylePatch({
          dec: Math.max(0, Math.min(10, d + delta)),
          nf: curStyle.nf || undefined,
        });
      },
      insertRow: () => structural('r', sel.r, 1),
      insertCol: () => structural('c', sel.c, 1),
      deleteRow: () => structural('r', sel.r, -1),
      deleteCol: () => structural('c', sel.c, -1),
      addSheet: () => {
        mutateDoc((d) => {
          let n = d.sheets.length + 1;
          while (d.sheets.some((s) => s.name === `ورقة${n}`)) n++;
          d.sheets.push(mkSheet(`ورقة${n}`));
          d.active = d.sheets.length - 1;
          return d;
        });
        resetSelection();
      },
      deleteActiveSheet: () => {
        if (doc.sheets.length < 2) {
          toast('لا يمكن حذف الورقة الوحيدة');
          return;
        }
        const i = doc.active;
        setModal({
          type: 'confirm',
          title: `حذف الورقة «${doc.sheets[i].name}»؟`,
          onConfirm: () => {
            mutateDoc((d) => {
              d.sheets.splice(i, 1);
              d.active = Math.max(0, Math.min(d.active, d.sheets.length - 1));
              return d;
            });
            resetSelection();
          },
        });
      },
      resizeDimension: (op) => {
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          const ev = new WorkbookEvaluator(d);
          if (op === 'w+' || op === 'w-') {
            for (let c = range.c1; c <= range.c2; c++) {
              const cur = S.cw[c] || 88;
              S.cw[c] = op === 'w+' ? cur + 32 : Math.max(36, cur - 32);
            }
          } else if (op === 'wfit') {
            for (let c = range.c1; c <= range.c2; c++) {
              let maxLen = 48;
              for (let r = 0; r < NR; r++) {
                const cell = S.cells[K(r, c)];
                if (cell) {
                  const t = fmtV(ev.safe(d.active, r, c), cell.s || {}, cell.v);
                  maxLen = Math.max(maxLen, t.length * 8.5 + 20);
                }
              }
              S.cw[c] = Math.min(320, Math.round(maxLen));
            }
          } else {
            for (let r = range.r1; r <= range.r2; r++) {
              const cur = S.rh[r] || 28;
              S.rh[r] = op === 'h+' ? cur + 14 : Math.max(20, cur - 14);
            }
          }
          return d;
        });
      },
      autoSum: (fn) => {
        const ev = new WorkbookEvaluator(doc);
        let written = false;
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          if (range.r1 === range.r2 && range.c1 === range.c2) {
            let r = sel.r - 1;
            while (r >= 0 && typeof ev.safe(d.active, r, sel.c) === 'number') r--;
            if (r < sel.r - 1) {
              S.cells[K(sel.r, sel.c)] = {
                ...(S.cells[K(sel.r, sel.c)] || {}),
                v: `=${fn}(${K(r + 1, sel.c)}:${K(sel.r - 1, sel.c)})`,
              };
              written = true;
            } else {
              let c = sel.c - 1;
              while (c >= 0 && typeof ev.safe(d.active, sel.r, c) === 'number') c--;
              if (c < sel.c - 1) {
                S.cells[K(sel.r, sel.c)] = {
                  ...(S.cells[K(sel.r, sel.c)] || {}),
                  v: `=${fn}(${K(sel.r, c + 1)}:${K(sel.r, sel.c - 1)})`,
                };
                written = true;
              }
            }
          } else if (range.r1 === range.r2) {
            const tc = Math.min(NC - 1, range.c2 + 1);
            S.cells[K(range.r1, tc)] = {
              ...(S.cells[K(range.r1, tc)] || {}),
              v: `=${fn}(${K(range.r1, range.c1)}:${K(range.r1, range.c2)})`,
            };
            written = true;
          } else {
            const tr = Math.min(NR - 1, range.r2 + 1);
            for (let c = range.c1; c <= range.c2; c++) {
              S.cells[K(tr, c)] = {
                ...(S.cells[K(tr, c)] || {}),
                v: `=${fn}(${K(range.r1, c)}:${K(range.r2, c)})`,
              };
            }
            written = true;
          }
          return d;
        });
        if (!written) toast('لا توجد أرقام مجاورة لحسابها');
      },
      fillDir: (dir) => {
        if (dir === 'd') {
          if (range.r2 > range.r1) {
            fillRange({ r1: range.r1, c1: range.c1, r2: range.r1, c2: range.c2 }, range.r2, range.c2, false);
          } else if (range.r1 > 0) {
            fillRange({ r1: range.r1 - 1, c1: range.c1, r2: range.r1 - 1, c2: range.c2 }, range.r1, range.c2, false);
          }
        } else {
          if (range.c2 > range.c1) {
            fillRange({ r1: range.r1, c1: range.c1, r2: range.r2, c2: range.c1 }, range.r2, range.c2, false);
          } else if (range.c1 > 0) {
            fillRange({ r1: range.r1, c1: range.c1 - 1, r2: range.r2, c2: range.c1 - 1 }, range.r2, range.c1, false);
          }
        }
      },
      fillSeries: () => {
        if (range.r1 === range.r2 && range.c1 === range.c2) {
          toast('حدد نطاقاً أولاً');
          return;
        }
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          if (range.r2 > range.r1) {
            for (let c = range.c1; c <= range.c2; c++) {
              const v1Raw = S.cells[K(range.r1 + 1, c)]?.v ?? '';
              const v1 = lit(v1Raw);
              const seedN = typeof v1 === 'number' && v1Raw !== '' ? 2 : 1;
              const src: (CellData | null)[] = [];
              for (let r = range.r1; r < range.r1 + seedN; r++) {
                src.push(S.cells[K(r, c)] || null);
              }
              for (let r = range.r1 + seedN; r <= range.r2; r++) {
                const k = r - range.r1 - seedN;
                const v = nextFillVal(src, k, r, c, range.r1, c, true);
                const sx = src[k % src.length];
                const n: CellData = sx ? structuredClone(sx) : { v: '' };
                n.v = v;
                S.cells[K(r, c)] = n;
              }
            }
          } else {
            for (let r = range.r1; r <= range.r2; r++) {
              const src = [S.cells[K(r, range.c1)] || null];
              for (let c = range.c1 + 1; c <= range.c2; c++) {
                const k = c - range.c1 - 1;
                const v = nextFillVal(src, k, r, c, r, range.c1, true, true);
                const n: CellData = src[0] ? structuredClone(src[0]) : { v: '' };
                n.v = v;
                S.cells[K(r, c)] = n;
              }
            }
          }
          return d;
        });
      },
      sortRange: (dir) => {
        let box = { ...range };
        if (box.r1 === box.r2 && box.c1 === box.c2) {
          const ub = usedBox(sheet);
          if (!ub) {
            toast('لا توجد بيانات للفرز');
            return;
          }
          box = ub;
        }
        const ev = new WorkbookEvaluator(doc);
        const isHeaderRow = (r: number) => {
          let any = false;
          for (let c = box.c1; c <= box.c2; c++) {
            const v = ev.safe(doc.active, r, c);
            if (typeof v === 'number') return false;
            if (v !== '') any = true;
          }
          return any;
        };
        const hasNum = (r: number) => {
          for (let c = box.c1; c <= box.c2; c++) {
            if (typeof ev.safe(doc.active, r, c) === 'number') return true;
          }
          return false;
        };
        let startR = box.r1;
        if (box.r2 > box.r1 && isHeaderRow(box.r1) && hasNum(box.r1 + 1)) startR++;
        const kc = Math.max(box.c1, Math.min(box.c2, sel.c));

        const rows: { r: number; cells: Record<number, CellData>; key: ReturnType<WorkbookEvaluator['safe']> }[] = [];
        for (let r = startR; r <= box.r2; r++) {
          const rowCells: Record<number, CellData> = {};
          for (let c = box.c1; c <= box.c2; c++) {
            const x = sheet.cells[K(r, c)];
            if (x) rowCells[c] = x;
          }
          rows.push({ r, cells: rowCells, key: ev.safe(doc.active, r, kc) });
        }
        rows.sort((a, b) => {
          const ea = a.key === '';
          const eb = b.key === '';
          if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
          const ka = a.key instanceof XE ? '' : a.key;
          const kb = b.key instanceof XE ? '' : b.key;
          return dir * cmpV(ka, kb) || a.r - b.r;
        });

        mutateDoc((d) => {
          const S = d.sheets[d.active];
          for (let r = startR; r <= box.r2; r++) {
            for (let c = box.c1; c <= box.c2; c++) delete S.cells[K(r, c)];
          }
          rows.forEach((row, i) => {
            const nr = startR + i;
            for (const cKey in row.cells) {
              const x = structuredClone(row.cells[Number(cKey)]);
              if (typeof x.v === 'string' && x.v[0] === '=') {
                x.v = '=' + shiftF(x.v.slice(1), nr - row.r, 0);
              }
              S.cells[K(nr, Number(cKey))] = x;
            }
          });
          return d;
        });
      },
      clearCells: (mode) => {
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          for (let r = range.r1; r <= range.r2; r++) {
            for (let c = range.c1; c <= range.c2; c++) {
              const k = K(r, c);
              const x = S.cells[k];
              if (!x) continue;
              if (mode === 'all') {
                delete S.cells[k];
              } else if (mode === 'fmt') {
                delete x.s;
                if (x.v === '') delete S.cells[k];
              } else {
                x.v = '';
                if (!x.s) delete S.cells[k];
              }
            }
          }
          return d;
        });
      },
      openFind: () => setModal({ type: 'find' }),
      openCondFormat: (op: CondOp) => {
        if (op === 'scale') {
          mutateDoc((d) => {
            d.sheets[d.active].cf.push({ ...range, op: 'scale' });
            return d;
          });
          return;
        }
        const labels: Record<string, string> = {
          '>': 'أكبر من',
          '<': 'أصغر من',
          '=': 'يساوي',
          has: 'يحتوي على',
        };
        setModal({
          type: 'prompt',
          title: `تنسيق شرطي — ${labels[op]}`,
          label: 'القيمة المطلوبة',
          def: op === 'has' ? '' : '0',
          onConfirm: (val) => {
            const cleaned = op === 'has' ? val : norm(val);
            mutateDoc((d) => {
              d.sheets[d.active].cf.push({
                ...range,
                op,
                val: cleaned,
                bg: '#ffc7ce',
                c: '#9c0006',
              });
              return d;
            });
          },
        });
      },
      clearCondFormat: () => {
        mutateDoc((d) => {
          d.sheets[d.active].cf = [];
          return d;
        });
      },
      applyTableStyle: () => {
        let box = { ...range };
        if (box.r1 === box.r2 && box.c1 === box.c2) {
          const ub = usedBox(sheet);
          if (!ub) {
            toast('لا توجد بيانات لتنسيقها كجدول');
            return;
          }
          box = ub;
          setRange(box);
        }
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          for (let r = box.r1; r <= box.r2; r++) {
            for (let c = box.c1; c <= box.c2; c++) {
              const k = K(r, c);
              const cell = S.cells[k] || (S.cells[k] = { v: '' });
              const st: CellStyle = { ...(cell.s || {}), bt: 1, bb: 1, bl: 1, br: 1 };
              if (r === box.r1) {
                st.b = 1;
                st.bg = '#107c41';
                st.c = '#ffffff';
              } else if ((r - box.r1) % 2 === 0) {
                st.bg = '#e2f0d9';
                st.c = '#0f172a';
              }
              cell.s = st;
            }
          }
          return d;
        });
        setFlags((f) => ({ ...f, tbl: true }));
      },
      addChart: (type: ChartType) => {
        if (range.r1 === range.r2 && range.c1 === range.c2) {
          toast('حدد نطاق البيانات أولاً لإدراج مخطط');
          return;
        }
        mutateDoc((d) => {
          d.sheets[d.active].charts.push({
            id: nextChartId(),
            type,
            rng: { ...range },
            rx: 280,
            y: 44,
            w: 340,
            h: 240,
            title: '',
          });
          return d;
        });
      },
      insertToday: () => {
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          const k = K(sel.r, sel.c);
          S.cells[k] = { ...(S.cells[k] || {}), v: '=TODAY()' };
          return d;
        });
      },
      insertFunction: (name: string) => {
        const cur = sheet.cells[K(sel.r, sel.c)]?.v ?? '';
        const base = editing ? draftFormula : cur;
        const next = (base === '' || base === '=' ? '=' : base) + name + '(';
        setEditing(true);
        setInlineEditing(false);
        setDraftFormula(next);
        formulaInsertingRef.current = false;
        setTimeout(() => formulaInputRef.current?.focus(), 0);
      },
      toggleShowFormulas: () => setShowFormulas((v) => !v),
      openFilterModal: (op) => {
        const ub = usedBox(sheet);
        if (!ub) {
          toast('لا توجد بيانات للتصفية');
          return;
        }
        const titles = {
          has: 'تصفية — نص يحتوي',
          '>': 'تصفية — أكبر من',
          '<': 'تصفية — أصغر من',
        };
        setModal({
          type: 'prompt',
          title: titles[op],
          label: `القيمة في العمود ${colName(sel.c)}`,
          def: op === 'has' ? '' : '0',
          onConfirm: (val) => {
            const ev = new WorkbookEvaluator(doc);
            const cleaned = op === 'has' ? val.toLowerCase() : Number(norm(val));
            mutateDoc((d) => {
              const S = d.sheets[d.active];
              S.hidden = {};
              for (let r = ub.r1 + 1; r <= ub.r2; r++) {
                const v = ev.safe(d.active, r, sel.c);
                const pass =
                  op === 'has'
                    ? String(v).toLowerCase().includes(cleaned as string)
                    : op === '>'
                      ? typeof v === 'number' && v > (cleaned as number)
                      : typeof v === 'number' && v < (cleaned as number);
                if (!pass) S.hidden[r] = 1;
              }
              return d;
            });
            setFlags((f) => ({ ...f, filt: true }));
          },
        });
      },
      clearFilter: () => {
        mutateDoc((d) => {
          d.sheets[d.active].hidden = {};
          return d;
        });
      },
      toggleFreeze: () => {
        mutateDoc((d) => {
          const S = d.sheets[d.active];
          S.freeze = S.freeze ? 0 : 1;
          return d;
        });
      },
      toggleGridlines: () => setShowGridlines((v) => !v),
      toggleHeaders: () => setShowHeaders((v) => !v),
      zoom: (dir) => {
        setZoom((z) =>
          dir === 'reset'
            ? 1
            : dir === 'in'
              ? Math.min(1.5, +(z + 0.1).toFixed(1))
              : Math.max(0.6, +(z - 0.1).toFixed(1)),
        );
      },
      openCatalog: () => setModal({ type: 'catalog' }),
      openHistory: () => setModal({ type: 'history' }),
      openExamSettings: () => setModal({ type: 'examCfg' }),
      submitExam: () => submitExamRef.current(false),
      exitExam: () => exitExamRef.current(),
    }),
    [
      applyStylePatch,
      clip,
      copySelection,
      curStyle,
      doc,
      draftFormula,
      editing,
      fillRange,
      mutateDoc,
      nextChartId,
      pasteClip,
      pasteText,
      range,
      resetSelection,
      sel,
      sheet,
      structural,
      toast,
      usedBox,
    ],
  );

  // Undo / Redo
  const handleUndo = useCallback(() => {
    if (editing) cancelEdit();
    if (!hist.length) return;
    setRedo((r) => [...r, structuredClone(doc)]);
    const prev = hist[hist.length - 1];
    setHist((h) => h.slice(0, -1));
    setDoc(prev);
  }, [cancelEdit, doc, editing, hist]);

  const handleRedo = useCallback(() => {
    if (!redo.length) return;
    setHist((h) => [...h, structuredClone(doc)]);
    const next = redo[redo.length - 1];
    setRedo((r) => r.slice(0, -1));
    setDoc(next);
  }, [doc, redo]);

  // Exam Logic
  const loadExamTask = useCallback(
    (exam: Exam, idx: number, mode: 'single' | 'full', prevScores: number[] = []) => {
      const task = exam.tasks[idx];
      const S = mkSheet('ورقة1');
      S.cells = task.st();
      setDoc({ sheets: [S], active: 0 });
      setHist([]);
      setRedo([]);
      setFlags({});
      resetSelection();
      setEditing(false);
      setInlineEditing(false);
      setExamRun({
        active: true,
        exam,
        taskIdx: idx,
        mode,
        scores: prevScores,
        submitted: false,
        t0: Date.now(),
        elapsedSec: 0,
      });
      setActiveTab('home');
    },
    [resetSelection],
  );

  const startExam = useCallback(
    (examId: string, taskIdx: number, mode: 'single' | 'full') => {
      const targetExam = EXAMS.find((e) => e.id === examId);
      if (!targetExam) return;
      if (!examConfig.name) {
        setModal({
          type: 'examCfg',
          onSaved: () => startExam(examId, taskIdx, mode),
        });
        return;
      }
      if (examRun.active && !examRun.submitted) {
        setModal({
          type: 'confirm',
          title: 'توجد مهمة جارية. هل تريد إلغاءها وبدء المهمة الجديدة؟',
          onConfirm: () => {
            setModal(null);
            loadExamTask(targetExam, taskIdx, mode, []);
          },
        });
        return;
      }
      setModal(null);
      loadExamTask(targetExam, taskIdx, mode, []);
    },
    [examConfig.name, examRun.active, examRun.submitted, loadExamTask],
  );

  const endExamRun = useCallback(() => {
    setExamRun({
      active: false,
      exam: null,
      taskIdx: 0,
      mode: 'single',
      scores: [],
      submitted: false,
      t0: 0,
      elapsedSec: 0,
    });
    setDoc(sanitizeWorkbook(LS.get<Workbook | null>('xl_doc', null)));
    setHist([]);
    setRedo([]);
    setFlags({});
    resetSelection();
  }, [resetSelection]);

  const liveEval = useMemo(() => {
    if (!examRun.active || !examRun.exam) return { score: 0, passed: [] as boolean[] };
    const task = examRun.exam.tasks[examRun.taskIdx];
    let score = 0;
    const passed = task.crit.map((cr) => {
      let ok = false;
      try {
        ok = Boolean(cr.k(doc, flags as Record<string, boolean>));
      } catch {
        ok = false;
      }
      if (ok) score += cr.p;
      return ok;
    });
    return { score, passed };
  }, [doc, examRun.active, examRun.exam, examRun.taskIdx, flags]);

  const submitExamRef = useRef<(force: boolean) => void>(() => {});
  const exitExamRef = useRef<() => void>(() => {});

  const openTaskResultModal = useCallback(
    (
      exam: Exam,
      taskIdx: number,
      mode: 'single' | 'full',
      score: number,
      passed: boolean[],
      usedSec: number,
      updatedScores: number[],
    ) => {
      setModal({
        type: 'taskResult',
        exam,
        task: exam.tasks[taskIdx],
        taskIdx,
        mode,
        studentName: examConfig.name,
        score,
        passed,
        usedSec,
        onNextTask: () => {
          setModal(null);
          loadExamTask(exam, taskIdx + 1, 'full', updatedScores);
        },
        onExamSummary: () => {
          const total = Math.round(
            updatedScores.reduce((a, b) => a + b, 0) / exam.tasks.length,
          );
          const nextHist: ExamHistoryItem[] = [
            {
              name: examConfig.name,
              exam: exam.title,
              task: '',
              score: total,
              date: Date.now(),
            },
            ...examHistory,
          ].slice(0, 80);
          setExamHistory(nextHist);
          LS.set('xl_hist', nextHist);
          onProgressChange?.();
          setModal({
            type: 'examResult',
            exam,
            scores: updatedScores,
            total,
            onBackCatalog: () => {
              endExamRun();
              setModal({ type: 'catalog' });
            },
            onFinish: () => {
              setModal(null);
              endExamRun();
            },
          });
        },
        onRetry: () => {
          setModal(null);
          loadExamTask(exam, taskIdx, 'single', []);
        },
        onBackCatalog: () => {
          endExamRun();
          setModal({ type: 'catalog' });
        },
      });
    },
    [endExamRun, examConfig.name, examHistory, loadExamTask],
  );

  submitExamRef.current = (force: boolean) => {
    if (!examRun.active || !examRun.exam) {
      toast('لا توجد مهمة جارية — اختر مهمة من الاختبارات');
      return;
    }
    const exam = examRun.exam;
    if (examRun.submitted) {
      openTaskResultModal(
        exam,
        examRun.taskIdx,
        examRun.mode,
        liveEval.score,
        liveEval.passed,
        examRun.elapsedSec,
        examRun.scores,
      );
      return;
    }

    const doSubmit = () => {
      if (editing) commitEdit();
      const task = exam.tasks[examRun.taskIdx];
      const usedSec = Math.round((Date.now() - examRun.t0) / 1000);
      const { score, passed } = liveEval;
      const nextScores = [...examRun.scores];
      nextScores[examRun.taskIdx] = score;

      setExamRun((prev) => ({
        ...prev,
        submitted: true,
        elapsedSec: usedSec,
        scores: nextScores,
      }));

      setExamProgress((prev) => {
        const exP = { ...(prev[exam.id] || {}) };
        exP[task.id] = Math.max(score, exP[task.id] || 0);
        const next = { ...prev, [exam.id]: exP };
        LS.set('xl_prog', next);
        return next;
      });

      const nextHist: ExamHistoryItem[] = [
        {
          name: examConfig.name,
          exam: exam.title,
          task: task.title,
          score,
          date: Date.now(),
        },
        ...examHistory,
      ].slice(0, 80);
      setExamHistory(nextHist);
      LS.set('xl_hist', nextHist);
      onProgressChange?.();

      openTaskResultModal(
        exam,
        examRun.taskIdx,
        examRun.mode,
        score,
        passed,
        usedSec,
        nextScores,
      );
    };

    if (force) doSubmit();
    else {
      setModal({
        type: 'confirm',
        title: 'هل تريد تسليم المهمة الآن؟',
        onConfirm: doSubmit,
      });
    }
  };

  exitExamRef.current = () => {
    if (!examRun.active) {
      toast('لا توجد مهمة جارية');
      return;
    }
    if (examRun.submitted) {
      endExamRun();
      return;
    }
    setModal({
      type: 'confirm',
      title: 'هل تريد الخروج من المهمة؟ لن تُحتسب درجة هذه المهمة.',
      onConfirm: endExamRun,
    });
  };

  // Exam timer interval
  useEffect(() => {
    if (!examRun.active || examRun.submitted) return;
    const iv = window.setInterval(() => {
      const sec = Math.round((Date.now() - examRun.t0) / 1000);
      setExamRun((prev) => ({ ...prev, elapsedSec: sec }));
      if (examConfig.min > 0 && sec >= examConfig.min * 60) {
        toast('انتهى الوقت — تم التسليم تلقائياً');
        submitExamRef.current(true);
      }
    }, 500);
    return () => window.clearInterval(iv);
  }, [examConfig.min, examRun.active, examRun.submitted, examRun.t0, toast]);

  // Global keyboard shortcuts & paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      const txt = e.clipboardData?.getData('text') || '';
      if (clip && (txt === clip.tsv || !txt)) pasteClip(clip);
      else if (txt) pasteText(txt);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (modal) return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
        return;
      }
      const ctl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (ctl) {
        if (k === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (k === 'y') {
          e.preventDefault();
          handleRedo();
        } else if (k === 'c') {
          e.preventDefault();
          copySelection();
        } else if (k === 'x') {
          e.preventDefault();
          actions.cut();
        } else if (k === 'b') {
          e.preventDefault();
          actions.toggleStyle('b');
        } else if (k === 'i') {
          e.preventDefault();
          actions.toggleStyle('i');
        } else if (k === 'u') {
          e.preventDefault();
          actions.toggleStyle('u');
        } else if (k === 'f') {
          e.preventDefault();
          setModal({ type: 'find' });
        } else if (k === 'd') {
          e.preventDefault();
          actions.fillDir('d');
        } else if (k === 'r') {
          e.preventDefault();
          actions.fillDir('r');
        } else if (k === 's') {
          e.preventDefault();
          exportWorkbookXlsx(doc);
          toast('تم حفظ workbook.xlsx');
        } else if (k === 'a') {
          e.preventDefault();
          setRange({ r1: 0, c1: 0, r2: NR - 1, c2: NC - 1 });
        }
        return;
      }

      const sh = e.shiftKey;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveSel(1, 0, sh);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveSel(-1, 0, sh);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveSel(0, 1, sh);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveSel(0, -1, sh);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        moveSel(sh ? -1 : 1, 0);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        moveSel(0, sh ? -1 : 1);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        actions.clearCells('val');
      } else if (e.key === 'F2') {
        e.preventDefault();
        startEdit(null, true);
      } else if (e.key.length === 1 && !e.altKey) {
        e.preventDefault();
        startEdit(e.key, true);
      }
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    actions,
    clip,
    copySelection,
    doc,
    handleRedo,
    handleUndo,
    modal,
    moveSel,
    pasteClip,
    pasteText,
    startEdit,
    toast,
  ]);

  // Close sheet menu on outside click
  useEffect(() => {
    if (!sheetMenu) return;
    const close = () => setSheetMenu(null);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [sheetMenu]);

  // Name box string & live range status summary
  const nameBoxValue =
    range.r1 === range.r2 && range.c1 === range.c2
      ? K(sel.r, sel.c)
      : `${K(range.r1, range.c1)}:${K(range.r2, range.c2)}`;

  const statusStats = useMemo(() => {
    const ev = new WorkbookEvaluator(doc);
    let count = 0;
    let sum = 0;
    for (let r = range.r1; r <= range.r2; r++) {
      for (let c = range.c1; c <= range.c2; c++) {
        const v = ev.safe(doc.active, r, c);
        if (typeof v === 'number') {
          count++;
          sum += v;
        }
      }
    }
    return { count, sum, avg: count ? sum / count : 0 };
  }, [doc, range]);

  const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    if (/\.json$/i.test(file.name)) {
      reader.onload = () => {
        try {
          const parsed = sanitizeWorkbook(JSON.parse(String(reader.result)));
          setDoc(parsed);
          setHist([]);
          setRedo([]);
          resetSelection();
          toast('تم فتح المصنف بنجاح');
        } catch {
          toast('ملف JSON غير صالح');
        }
      };
      reader.readAsText(file);
    } else if (/\.csv$/i.test(file.name)) {
      reader.onload = () => {
        setDoc(parseCsvToWorkbook(String(reader.result), file.name));
        setHist([]);
        setRedo([]);
        resetSelection();
        toast('تم استيراد ملف CSV');
      };
      reader.readAsText(file, 'utf-8');
    } else {
      reader.onload = () => {
        try {
          setDoc(parseXlsxToWorkbook(reader.result as ArrayBuffer));
          setHist([]);
          setRedo([]);
          resetSelection();
          toast('تم فتح ملف Excel بنجاح');
        } catch {
          toast('تعذّر قراءة الملف');
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--xl-bg)] text-[var(--xl-text)]">
      <TopBar
        sheetName={sheet.name}
        examActive={examRun.active}
        canUndo={hist.length > 0}
        canRedo={redo.length > 0}
        dark={dark}
        onGoHome={onGoHome}
        onToggleDark={onToggleDark}
        onOpenFileMenu={() => setModal({ type: 'file' })}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSaveXlsx={() => {
          exportWorkbookXlsx(doc);
          toast('تم تصدير workbook.xlsx');
        }}
        onOpenTemplates={() => setModal({ type: 'templates' })}
        onOpenExams={() => {
          setActiveTab('ex');
          if (!examRun.active) setModal({ type: 'catalog' });
        }}
      />

      <Ribbon
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          if (t === 'ex' && !examRun.active) setModal({ type: 'catalog' });
        }}
        curStyle={curStyle}
        isMerged={isMerged}
        showFormulas={showFormulas}
        freezeRow={Boolean(sheet.freeze)}
        showGridlines={showGridlines}
        showHeaders={showHeaders}
        examActive={examRun.active}
        examRunLabel={
          examRun.exam
            ? `${examRun.exam.title} · ${examRun.exam.tasks[examRun.taskIdx].title}`
            : ''
        }
        actions={actions}
      />

      <FormulaBar
        nameBoxValue={nameBoxValue}
        formulaValue={draftFormula}
        editing={editing}
        selectMode={selectMode}
        onNameBoxCommit={(ref) => {
          const parts = ref.trim().toUpperCase().split(':');
          const a = pk(parts[0]);
          const b = parts[1] ? pk(parts[1]) : a;
          if (a && b && a[0] >= 0 && a[1] >= 0 && a[0] < NR && a[1] < NC) {
            setSel({ r: a[0], c: a[1] });
            setAnchor({ r: a[0], c: a[1] });
            setRange({
              r1: Math.min(a[0], b[0]),
              c1: Math.min(a[1], b[1]),
              r2: Math.min(NR - 1, Math.max(a[0], b[0])),
              c2: Math.min(NC - 1, Math.max(a[1], b[1])),
            });
          } else {
            toast('مرجع خلية غير صالح');
          }
        }}
        onToggleSelectMode={() => {
          setSelectMode((s) => {
            const next = !s;
            toast(next ? 'وضع تحديد النطاق مفعّل: اسحب لتحديد الخلايا' : 'تم إيقاف وضع تحديد النطاق');
            return next;
          });
        }}
        onOpenFnPicker={() => setModal({ type: 'fxPicker' })}
        onFormulaFocus={() => {
          if (!editing) {
            setEditing(true);
            setInlineEditing(false);
          }
        }}
        onFormulaChange={(v) => {
          formulaInsertingRef.current = false;
          setDraftFormula(v);
        }}
        onCommit={commitEdit}
        onCancel={cancelEdit}
        inputRef={formulaInputRef}
      />

      {/* Main Workspace: Grid + optional Exam Side Panel */}
      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        <SpreadsheetGrid
          doc={doc}
          sheet={sheet}
          zoom={zoom}
          dark={dark}
          sel={sel}
          range={range}
          editing={editing}
          inlineEditing={inlineEditing}
          draftFormula={draftFormula}
          selectMode={selectMode}
          showFormulas={showFormulas}
          showGridlines={showGridlines}
          showHeaders={showHeaders}
          examSubmitted={examRun.submitted}
          onSelectCell={selectCell}
          onSelectRow={(r) => {
            if (editing) commitEdit();
            setSel({ r, c: 0 });
            setAnchor({ r, c: 0 });
            setRange({ r1: r, c1: 0, r2: r, c2: NC - 1 });
          }}
          onSelectCol={(c) => {
            if (editing) commitEdit();
            setSel({ r: 0, c });
            setAnchor({ r: 0, c });
            setRange({ r1: 0, c1: c, r2: NR - 1, c2: c });
          }}
          onSelectAll={() => {
            if (editing) commitEdit();
            setSel({ r: 0, c: 0 });
            setAnchor({ r: 0, c: 0 });
            setRange({ r1: 0, c1: 0, r2: NR - 1, c2: NC - 1 });
          }}
          onStartInlineEdit={() => startEdit(null, true)}
          onDraftChange={(v) => {
            formulaInsertingRef.current = false;
            setDraftFormula(v);
          }}
          onCommitEdit={commitEdit}
          onCancelEdit={cancelEdit}
          onFormulaPointInsert={handleFormulaPointInsert}
          onFillHandleDrop={(src, tr, tc) => fillRange(src, tr, tc)}
          onResizeCol={(c, width, snap = false) => {
            mutateDoc((d) => {
              d.sheets[d.active].cw[c] = width;
              return d;
            }, snap);
          }}
          onAutoFitCol={(c) => {
            const ev = new WorkbookEvaluator(doc);
            let maxLen = 48;
            for (let r = 0; r < NR; r++) {
              const cell = sheet.cells[K(r, c)];
              if (cell) {
                const t = fmtV(ev.safe(doc.active, r, c), cell.s || {}, cell.v);
                maxLen = Math.max(maxLen, t.length * 8.5 + 20);
              }
            }
            mutateDoc((d) => {
              d.sheets[d.active].cw[c] = Math.min(320, Math.round(maxLen));
              return d;
            });
          }}
          onResizeRow={(r, height, snap = false) => {
            mutateDoc((d) => {
              d.sheets[d.active].rh[r] = height;
              return d;
            }, snap);
          }}
          onUpdateChart={(id, patch, snap = false) => {
            mutateDoc((d) => {
              const ch = d.sheets[d.active].charts.find((x) => x.id === id);
              if (ch) Object.assign(ch, patch);
              return d;
            }, snap);
          }}
          onDeleteChart={(id) => {
            mutateDoc((d) => {
              d.sheets[d.active].charts = d.sheets[d.active].charts.filter((x) => x.id !== id);
              return d;
            });
          }}
          onRenameChart={(ch) => {
            setModal({
              type: 'prompt',
              title: 'عنوان المخطط',
              label: 'العنوان الجديد',
              def: ch.title,
              onConfirm: (val) => {
                mutateDoc((d) => {
                  const target = d.sheets[d.active].charts.find((x) => x.id === ch.id);
                  if (target) target.title = val;
                  return d;
                });
              },
            });
          }}
          onContextAction={(act) => {
            if (act === 'copy') actions.copy();
            else if (act === 'cut') actions.cut();
            else if (act === 'paste') actions.paste();
            else if (act === 'insRow') actions.insertRow();
            else if (act === 'insCol') actions.insertCol();
            else if (act === 'delRow') actions.deleteRow();
            else if (act === 'delCol') actions.deleteCol();
            else if (act === 'merge') actions.toggleMerge();
            else if (act === 'clear') actions.clearCells('val');
          }}
        />

        {examRun.active && examRun.exam && (
          <ExamPanel
            exam={examRun.exam}
            task={examRun.exam.tasks[examRun.taskIdx]}
            taskIdx={examRun.taskIdx}
            mode={examRun.mode}
            studentName={examConfig.name}
            elapsedSec={examRun.elapsedSec}
            limitMin={examConfig.min}
            submitted={examRun.submitted}
            criteriaPassed={liveEval.passed}
            liveScore={liveEval.score}
            onSubmit={() => submitExamRef.current(false)}
            onExit={() => exitExamRef.current()}
          />
        )}
      </main>

      {/* Sheet Tabs Bar */}
      <div className="flex h-8 shrink-0 items-stretch overflow-x-auto border-t border-[var(--xl-border)] bg-[var(--xl-header)] select-none">
        {doc.sheets.map((s, idx) => {
          const isAct = idx === doc.active;
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                if (editing) commitEdit();
                if (isAct) {
                  const r = e.currentTarget.getBoundingClientRect();
                  setSheetMenu({
                    idx,
                    left: Math.max(8, Math.min(r.left, window.innerWidth - 170)),
                    bottom: window.innerHeight - r.top + 4,
                  });
                } else {
                  setDoc((d) => ({ ...d, active: idx }));
                  resetSelection();
                }
              }}
              className={`flex items-center gap-1.5 border-l border-[var(--xl-border)] px-4 text-xs whitespace-nowrap transition-colors ${
                isAct
                  ? 'bg-[var(--xl-surface)] font-bold text-[#107c41] shadow-[inset_0_-2.5px_0_#107c41] dark:text-emerald-400 dark:shadow-[inset_0_-2.5px_0_#34d399]'
                  : 'text-[var(--xl-text)] hover:bg-[var(--xl-hover)]'
              }`}
            >
              <span>{s.name}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={actions.addSheet}
          title="إضافة ورقة عمل جديدة"
          aria-label="إضافة ورقة جديدة"
          className="flex items-center justify-center px-3 text-[#107c41] hover:bg-[var(--xl-hover)] dark:text-emerald-400"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Status Bar */}
      <footer className="safe-bottom-bar flex min-h-7 shrink-0 items-center justify-between border-t border-[var(--xl-border)] bg-[var(--xl-ribbon)] text-[11px] text-[var(--xl-text-muted)] select-none">
        <div className="flex items-center gap-4 truncate">
          {statusStats.count > 0 ? (
            <div className="tabular-nums flex items-center gap-3">
              <span>المتوسط: {+statusStats.avg.toPrecision(7)}</span>
              <span>العدد: {statusStats.count}</span>
              <span className="font-semibold text-[var(--xl-text)]">
                المجموع: {+statusStats.sum.toPrecision(9)}
              </span>
            </div>
          ) : (
            <span>جاهز</span>
          )}
        </div>
        <div className="font-mono-num flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => actions.zoom('out')}
            aria-label="تصغير"
            className="rounded px-1.5 hover:bg-[var(--xl-hover)]"
          >
            −
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => actions.zoom('in')}
            aria-label="تكبير"
            className="rounded px-1.5 hover:bg-[var(--xl-hover)]"
          >
            +
          </button>
        </div>
      </footer>

      {/* Active Sheet Popover Menu */}
      {sheetMenu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{ left: sheetMenu.left, bottom: sheetMenu.bottom }}
          className="fixed z-50 w-44 rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)] py-1 shadow-xl"
        >
          <button
            type="button"
            onClick={() => {
              const idx = sheetMenu.idx;
              setSheetMenu(null);
              const oldName = doc.sheets[idx].name;
              setModal({
                type: 'prompt',
                title: 'إعادة تسمية الورقة',
                label: 'الاسم الجديد',
                def: oldName,
                onConfirm: (val) => {
                  const cleaned = val.trim().replace(/['![\]:*?/\\]/g, '');
                  if (!cleaned || doc.sheets.some((s, j) => j !== idx && s.name === cleaned)) {
                    toast('اسم غير صالح أو مكرر');
                    return;
                  }
                  const quoted = /^[\w\u0600-\u06FF.]+$/.test(cleaned)
                    ? cleaned
                    : `'${cleaned}'`;
                  mutateDoc((d) => {
                    d.sheets.forEach((S) => {
                      for (const k in S.cells) {
                        const x = S.cells[k];
                        if (typeof x.v === 'string' && x.v[0] === '=') {
                          x.v = x.v
                            .split(`'${oldName}'!`)
                            .join(`${quoted}!`)
                            .split(`${oldName}!`)
                            .join(`${quoted}!`);
                        }
                      }
                    });
                    d.sheets[idx].name = cleaned;
                    return d;
                  });
                },
              });
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs hover:bg-[var(--xl-hover)]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>إعادة تسمية</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const idx = sheetMenu.idx;
              setSheetMenu(null);
              mutateDoc((d) => {
                const clone = structuredClone(d.sheets[idx]);
                clone.name = `${clone.name} (2)`;
                clone.charts.forEach((c: ChartConfig) => {
                  c.id = nextChartId();
                });
                d.sheets.splice(idx + 1, 0, clone);
                d.active = idx + 1;
                return d;
              });
              resetSelection();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs hover:bg-[var(--xl-hover)]"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>تكرار الورقة</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSheetMenu(null);
              actions.deleteActiveSheet();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>حذف الورقة</span>
          </button>
        </div>
      )}

      {/* Modals */}
      <Modals
        modal={modal}
        onClose={() => setModal(null)}
        onNewWorkbook={() => {
          setModal({
            type: 'confirm',
            title: 'إنشاء مصنف جديد؟',
            message: 'سيتم استبدال المصنف الحالي بمصنف فارغ.',
            onConfirm: () => {
              setDoc({ sheets: [mkSheet('ورقة1')], active: 0 });
              setHist([]);
              setRedo([]);
              resetSelection();
            },
          });
        }}
        onOpenTemplates={() => setModal({ type: 'templates' })}
        onTriggerOpenFile={() => openFileInputRef.current?.click()}
        onExportXlsx={() => {
          exportWorkbookXlsx(doc);
          toast('تم تصدير workbook.xlsx');
        }}
        onExportCsv={() => {
          exportWorkbookCsv(doc);
          toast('تم تصدير ملف CSV');
        }}
        onOpenCatalog={() => setModal({ type: 'catalog' })}
        onSelectTemplate={(idx) => {
          setDoc(createTemplateWorkbook(idx, nextChartId));
          setHist([]);
          setRedo([]);
          resetSelection();
        }}
        onInsertFunction={actions.insertFunction}
        onFindNext={(q) => {
          const query = q.trim().toLowerCase();
          if (!query) return;
          const keys = Object.keys(sheet.cells)
            .map((k) => ({ k, p: pk(k)! }))
            .filter((x) => x.p)
            .sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
          const curScore = sel.r * 1000 + sel.c;
          const hit =
            keys.find(
              (x) =>
                x.p[0] * 1000 + x.p[1] > curScore &&
                String(sheet.cells[x.k].v).toLowerCase().includes(query),
            ) ||
            keys.find((x) => String(sheet.cells[x.k].v).toLowerCase().includes(query));
          if (hit) selectCell(hit.p[0], hit.p[1], false);
          else toast('لم يتم العثور على نتائج');
        }}
        onReplaceAll={(q, r) => {
          if (!q) return;
          let count = 0;
          mutateDoc((d) => {
            const S = d.sheets[d.active];
            for (const k in S.cells) {
              const x = S.cells[k];
              if (typeof x.v === 'string' && x.v.includes(q)) {
                x.v = x.v.split(q).join(r);
                count++;
              }
            }
            return d;
          });
          toast(`تم استبدال ${count} خلية`);
        }}
        examConfig={examConfig}
        examProgress={examProgress}
        examHistory={examHistory}
        onSaveExamConfig={(cfg) => {
          setExamConfig(cfg);
          LS.set('xl_cfg', cfg);
          if (cfg.name.trim()) onStudentNameChange(cfg.name.trim());
        }}
        onStartExam={startExam}
        onOpenExamSettings={() => setModal({ type: 'examCfg' })}
        onOpenHistory={() => setModal({ type: 'history' })}
        onClearHistory={() => {
          setModal({
            type: 'confirm',
            title: 'مسح كل النتائج المسجلة؟',
            onConfirm: () => {
              setExamHistory([]);
              setExamProgress({});
              LS.set('xl_hist', []);
              LS.set('xl_prog', {});
              onProgressChange?.();
              toast('تم مسح السجل');
            },
          });
        }}
      />

      {/* Hidden File Input */}
      <input
        ref={openFileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.json"
        hidden
        onChange={handleOpenFile}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-12 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-slate-800">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
