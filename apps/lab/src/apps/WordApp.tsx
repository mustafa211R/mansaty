import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Calendar,
  Check,
  ClipboardPaste,
  Columns,
  Copy,
  Eraser,
  FileCode,
  FilePlus,
  FileText,
  FolderOpen,
  GraduationCap,
  Highlighter,
  Home,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Menu,
  Minus,
  Moon,
  Plus,
  Printer,
  Redo2,
  Replace,
  RotateCcw,
  Ruler,
  Save,
  Scissors,
  Search,
  SeparatorHorizontal,
  Settings,
  Smartphone,
  Sparkles,
  Strikethrough,
  Subscript,
  Sun,
  Superscript,
  Table2,
  Trash2,
  Trophy,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { LS_JSON } from '../data/officeMeta';
import {
  BLANK_WORD_HTML,
  SAMPLE_WORD_IMG,
  sanitizeWordHtml,
  WORD_COLORS,
  WORD_EXAMS,
  WORD_FONT_SIZES,
  WORD_FONTS,
  WORD_LINE_SPACINGS,
  WORD_MARGIN_NAMES,
  WORD_MARGINS,
  WORD_SIZES,
  WORD_SYMBOLS,
  WordExam,
  WordExamConfig,
  WordHistoryItem,
  WordPageSettings,
  WordProgressMap,
} from '../data/wordExams';

export interface WordAppProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
  openExamCatalogOnMount?: boolean;
}

type WordTabId = 'home' | 'insert' | 'layout' | 'view' | 'table' | 'pic' | 'exam';

type WordPopupType =
  | null
  | { type: 'fontColor'; rect: DOMRect }
  | { type: 'hilite'; rect: DOMRect }
  | { type: 'lineSpace'; rect: DOMRect }
  | { type: 'tableGrid'; rect: DOMRect }
  | { type: 'picMenu'; rect: DOMRect }
  | { type: 'symbols'; rect: DOMRect }
  | { type: 'margin'; rect: DOMRect }
  | { type: 'orient'; rect: DOMRect }
  | { type: 'size'; rect: DOMRect }
  | { type: 'columns'; rect: DOMRect }
  | { type: 'cellShade'; rect: DOMRect };

type WordModalType =
  | null
  | { type: 'backstage' }
  | { type: 'renameDoc' }
  | { type: 'customTable' }
  | { type: 'insertLink'; initialText: string }
  | { type: 'findReplace'; withReplace: boolean }
  | { type: 'confirm'; title: string; message?: string; onConfirm: () => void }
  | { type: 'catalog' }
  | { type: 'settings'; onSaved?: () => void }
  | { type: 'history' }
  | {
      type: 'taskResult';
      exam: WordExam;
      taskIdx: number;
      mode: 'single' | 'full';
      score: number;
      passed: boolean[];
      usedSec: number;
      timeUp: boolean;
      scores: (number | null)[];
    }
  | {
      type: 'examResult';
      exam: WordExam;
      scores: number[];
      total: number;
      usedSec: number;
    };

interface WordExamRun {
  active: boolean;
  exam: WordExam | null;
  idx: number;
  mode: 'single' | 'full';
  scores: (number | null)[];
  submitted: boolean;
  timeUp: boolean;
  timed: boolean;
  endAt: number;
  taskStart: number;
  runStart: number;
  leftSec: number;
}

const DEFAULT_SETTINGS: WordPageSettings = {
  orientation: 'portrait',
  margin: 'normal',
  size: 'A4',
  columns: 1,
  name: 'مستند1',
};

const gradeLabel = (p: number) =>
  p >= 90
    ? 'ممتاز 🏆'
    : p >= 80
      ? 'جيد جداً 🌟'
      : p >= 70
        ? 'جيد 👍'
        : p >= 60
          ? 'متوسط'
          : p >= 50
            ? 'مقبول'
            : 'راسب — حاول مرة أخرى';

const gradeColor = (p: number) =>
  p >= 90 ? '#107c41' : p >= 70 ? '#2b579a' : p >= 50 ? '#b7791f' : '#dc2626';

const fmtSec = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const escHtml = (s: string) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c,
  );

export function WordApp({
  studentName,
  onStudentNameChange,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
  openExamCatalogOnMount,
}: WordAppProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const selectedImgRef = useRef<HTMLImageElement | null>(null);
  const openFileRef = useRef<HTMLInputElement | null>(null);
  const imgFileRef = useRef<HTMLInputElement | null>(null);

  const [settings, setSettings] = useState<WordPageSettings>(() => {
    const saved = LS_JSON.get<{ h?: string; S?: Partial<WordPageSettings> } | null>('tw_doc', null);
    return { ...DEFAULT_SETTINGS, ...(saved?.S || {}) };
  });
  const [zoom, setZoom] = useState(100);
  const [mobileReflow, setMobileReflow] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 760 : false,
  );
  const [showRuler, setShowRuler] = useState(true);
  const [activeTab, setActiveTab] = useState<WordTabId>(
    openExamCatalogOnMount ? 'exam' : 'home',
  );

  // Formatting toolbar states
  const [fontName, setFontName] = useState('IBM Plex Sans Arabic');
  const [fontSize, setFontSize] = useState(12);
  const [fontColor, setFontColor] = useState('#e00000');
  const [hiliteColor, setHiliteColor] = useState('#ffff00');
  const [cmdState, setCmdState] = useState<Record<string, boolean>>({});
  const [inTable, setInTable] = useState(false);
  const [hasSelImg, setHasSelImg] = useState(false);

  // Status bar stats
  const [wordCount, setWordCount] = useState(0);
  const [pageInfo, setPageInfo] = useState({ cur: 1, total: 1 });
  const [pageHeightPx, setPageHeightPx] = useState(1123);

  // UI overlays
  const [popup, setPopup] = useState<WordPopupType>(null);
  const [tableHover, setTableHover] = useState({ r: 0, c: 0 });
  const [modal, setModal] = useState<WordModalType>(
    openExamCatalogOnMount ? { type: 'catalog' } : null,
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | undefined>(undefined);

  // Modal form local states
  const [renameInput, setRenameInput] = useState('');
  const [tblInput, setTblInput] = useState({ cols: 3, rows: 3 });
  const [linkInput, setLinkInput] = useState({ text: '', url: 'https://' });
  const [findInput, setFindInput] = useState({ q: '', rep: '' });

  // Exam states
  const [examConfig, setExamConfig] = useState<WordExamConfig>(() => {
    const saved = LS_JSON.get<Partial<WordExamConfig>>('tw_cfg', {});
    return {
      name: studentName || saved.name || '',
      timer: Boolean(saved.timer),
      scope: saved.scope === 'exam' ? 'exam' : 'task',
      taskMin: Number(saved.taskMin) || 5,
      examMin: Number(saved.examMin) || 15,
      live: saved.live !== false,
    };
  });

  useEffect(() => {
    setExamConfig((prev) => {
      if (prev.name === studentName) return prev;
      const next = { ...prev, name: studentName };
      LS_JSON.set('tw_cfg', next);
      return next;
    });
  }, [studentName]);

  const [cfgDraft, setCfgDraft] = useState<WordExamConfig>(examConfig);
  const [progress, setProgress] = useState<WordProgressMap>(() =>
    LS_JSON.get<WordProgressMap>('tw_prog', {}),
  );
  const [history, setHistory] = useState<WordHistoryItem[]>(() =>
    LS_JSON.get<WordHistoryItem[]>('tw_hist2', []),
  );
  const [examRun, setExamRun] = useState<WordExamRun>({
    active: false,
    exam: null,
    idx: 0,
    mode: 'single',
    scores: [],
    submitted: false,
    timeUp: false,
    timed: false,
    endAt: 0,
    taskStart: 0,
    runStart: 0,
    leftSec: 0,
  });
  const [examPanelCollapsed, setExamPanelCollapsed] = useState(false);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [docRev, setDocRev] = useState(0);

  const toast = useCallback((msg: string, ms = 2500) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), ms);
  }, []);

  const dims = useMemo(() => {
    const [baseW, baseH] = WORD_SIZES[settings.size];
    return settings.orientation === 'landscape' ? [baseH, baseW] : [baseW, baseH];
  }, [settings.orientation, settings.size]);

  // Initialize editor content on mount
  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand('styleWithCSS', false, 'true');
    } catch {
      // ignore
    }
    const saved = LS_JSON.get<{ h?: string } | null>('tw_doc', null);
    ed.innerHTML = saved?.h ? sanitizeWordHtml(saved.h) : BLANK_WORD_HTML;
    setDocRev((v) => v + 1);
  }, []);

  // Auto-save doc when not in exam mode
  const saveTimeoutRef = useRef<number | undefined>(undefined);
  const scheduleSave = useCallback(() => {
    if (examRun.active) return;
    window.clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = window.setTimeout(() => {
      const ed = editorRef.current;
      if (!ed) return;
      LS_JSON.set('tw_doc', { h: ed.innerHTML, S: settings });
    }, 500);
  }, [examRun.active, settings]);

  useEffect(() => {
    scheduleSave();
  }, [settings, scheduleSave]);

  // Responsive check
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const onChange = () => {
      setMobileReflow(mq.matches);
      if (mq.matches) {
        setZoom(100);
      } else if (workspaceRef.current) {
        const fit = Math.floor(((workspaceRef.current.clientWidth - 36) / dims[0]) * 20) * 5;
        setZoom(Math.max(40, Math.min(100, fit)));
      }
    };
    if (!mq.matches && workspaceRef.current) {
      const fit = Math.floor(((workspaceRef.current.clientWidth - 36) / dims[0]) * 20) * 5;
      if (fit < 100) setZoom(Math.max(40, fit));
    }
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [dims]);

  const inEditor = useCallback((node: Node | null): boolean => {
    const ed = editorRef.current;
    if (!ed || !node) return false;
    const el = node.nodeType === 1 ? node : node.parentNode;
    return Boolean(el && ed.contains(el));
  }, []);

  const getCurrentCell = useCallback((): HTMLTableCellElement | null => {
    const ed = editorRef.current;
    const r = savedRangeRef.current;
    if (!ed || !r) return null;
    const n = r.startContainer;
    const el = (n.nodeType === 1 ? n : n.parentElement) as HTMLElement | null;
    if (!el || !ed.contains(el)) return null;
    return el.closest('td,th');
  }, []);

  const updateToolbarState = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return;
    const s = window.getSelection();
    if (s && s.rangeCount && inEditor(s.anchorNode)) {
      const cmds = [
        'bold',
        'italic',
        'underline',
        'strikeThrough',
        'subscript',
        'superscript',
        'insertUnorderedList',
        'insertOrderedList',
        'justifyRight',
        'justifyCenter',
        'justifyLeft',
        'justifyFull',
      ];
      const next: Record<string, boolean> = {};
      cmds.forEach((c) => {
        try {
          next[c] = Boolean(document.queryCommandState(c));
        } catch {
          next[c] = false;
        }
      });
      setCmdState(next);

      try {
        const fn = (document.queryCommandValue('fontName') || '')
          .split(',')[0]
          .replace(/["']/g, '')
          .trim()
          .toLowerCase();
        const found = WORD_FONTS.find((f) => f.toLowerCase() === fn);
        if (found) setFontName(found);
        const anchorEl = (
          s.anchorNode?.nodeType === 1 ? s.anchorNode : s.anchorNode?.parentElement
        ) as HTMLElement | null;
        if (anchorEl) {
          const pt = Math.round(parseFloat(getComputedStyle(anchorEl).fontSize) * 0.75);
          const closest = WORD_FONT_SIZES.reduce((a, b) =>
            Math.abs(b - pt) < Math.abs(a - pt) ? b : a,
          );
          setFontSize(closest);
        }
      } catch {
        // ignore
      }
    }

    const inT = Boolean(getCurrentCell());
    const inI = Boolean(selectedImgRef.current && ed.contains(selectedImgRef.current));
    setInTable(inT);
    setHasSelImg(inI);
    setActiveTab((prev) => {
      if (prev === 'table' && !inT) return 'home';
      if (prev === 'pic' && !inI) return 'home';
      return prev;
    });
  }, [getCurrentCell, inEditor]);

  const updateStatus = useCallback(() => {
    const ed = editorRef.current;
    const pg = pageRef.current;
    if (!ed || !pg) return;
    const words = (ed.innerText || '').trim().split(/\s+/).filter(Boolean).length;
    setWordCount(words);

    if (mobileReflow) {
      setPageInfo({ cur: 1, total: 1 });
      return;
    }

    const h = dims[1];
    const prevMin = pg.style.minHeight;
    pg.style.minHeight = '0px';
    const contentH = pg.offsetHeight;
    pg.style.minHeight = prevMin;
    const total = Math.max(1, Math.ceil(contentH / h));
    setPageHeightPx(total * h);

    let cur = 1;
    try {
      const r = savedRangeRef.current;
      if (r) {
        let rc = r.getClientRects()[0];
        if (!rc) {
          const el = (
            r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement
          ) as HTMLElement | null;
          if (el) rc = el.getBoundingClientRect();
        }
        if (rc) {
          const top = pg.getBoundingClientRect().top;
          const sc = zoom / 100;
          cur = Math.min(total, Math.max(1, Math.floor((rc.top - top) / sc / h) + 1));
        }
      }
    } catch {
      // ignore
    }
    setPageInfo({ cur, total });
  }, [dims, mobileReflow, zoom]);

  useEffect(() => {
    const onSel = () => {
      const s = window.getSelection();
      if (!s || !s.rangeCount) return;
      const r = s.getRangeAt(0);
      if (inEditor(r.commonAncestorContainer)) {
        savedRangeRef.current = r.cloneRange();
        updateToolbarState();
        updateStatus();
      }
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, [inEditor, updateStatus, updateToolbarState]);

  useEffect(() => {
    updateStatus();
  }, [dims, mobileReflow, zoom, docRev, updateStatus]);

  const restoreSelection = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.focus();
    if (savedRangeRef.current) {
      const s = window.getSelection();
      if (s) {
        s.removeAllRanges();
        s.addRange(savedRangeRef.current);
      }
    }
  }, []);

  const afterChange = useCallback(() => {
    updateStatus();
    updateToolbarState();
    scheduleSave();
    setDocRev((v) => v + 1);
  }, [scheduleSave, updateStatus, updateToolbarState]);

  const pendingPtRef = useRef(12);
  const convertFont7ToPt = useCallback((pt: number) => {
    const ed = editorRef.current;
    if (!ed) return [];
    const made: HTMLSpanElement[] = [];
    ed.querySelectorAll('font[size="7"]').forEach((f) => {
      const sp = document.createElement('span');
      sp.style.fontSize = `${pt}pt`;
      while (f.firstChild) sp.appendChild(f.firstChild);
      f.replaceWith(sp);
      made.push(sp);
    });
    return made;
  }, []);

  const ensureNotEmpty = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return;
    if (!ed.firstChild) {
      ed.innerHTML = BLANK_WORD_HTML;
      return;
    }
    if (ed.children.length === 0 && (ed.textContent || '').length > 0) {
      const txt = ed.textContent || '';
      ed.innerHTML = '<p></p>';
      const p = ed.firstChild as HTMLElement;
      p.textContent = txt;
      const r = document.createRange();
      r.selectNodeContents(p);
      r.collapse(false);
      const s = window.getSelection();
      s?.removeAllRanges();
      s?.addRange(r);
    }
  }, []);

  const execCmd = useCallback(
    (command: string, value?: string) => {
      restoreSelection();
      try {
        document.execCommand(command, false, value);
      } catch {
        // ignore
      }
      afterChange();
    },
    [afterChange, restoreSelection],
  );

  const applyFontSizePt = useCallback(
    (pt: number) => {
      pendingPtRef.current = pt;
      setFontSize(pt);
      restoreSelection();
      try {
        document.execCommand('styleWithCSS', false, 'false');
        document.execCommand('fontSize', false, '7');
        document.execCommand('styleWithCSS', false, 'true');
      } catch {
        // ignore
      }
      const made = convertFont7ToPt(pt);
      if (made.length) {
        const r = document.createRange();
        r.setStartBefore(made[0]);
        r.setEndAfter(made[made.length - 1]);
        const s = window.getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
        savedRangeRef.current = r.cloneRange();
      }
      afterChange();
    },
    [afterChange, convertFont7ToPt, restoreSelection],
  );

  const stepFontSize = useCallback(
    (delta: 1 | -1) => {
      const c = fontSize;
      let i = WORD_FONT_SIZES.findIndex((x) => x >= c);
      if (i < 0) i = WORD_FONT_SIZES.length - 1;
      i = delta > 0 ? (WORD_FONT_SIZES[i] > c ? i : i + 1) : i - 1;
      i = Math.max(0, Math.min(WORD_FONT_SIZES.length - 1, i));
      applyFontSizePt(WORD_FONT_SIZES[i]);
    },
    [applyFontSizePt, fontSize],
  );

  const getBlocks = useCallback((): HTMLElement[] => {
    const ed = editorRef.current;
    if (!ed) return [];
    const s = window.getSelection();
    let r: Range | null = null;
    if (s && s.rangeCount && inEditor(s.getRangeAt(0).commonAncestorContainer)) {
      r = s.getRangeAt(0);
    } else {
      r = savedRangeRef.current;
    }
    if (!r) return [];
    const BLOCK_SEL = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,div,td,th';
    const out: HTMLElement[] = [];
    ed.querySelectorAll<HTMLElement>(BLOCK_SEL).forEach((b) => {
      if (
        b.classList.contains('word-page-break') ||
        b.classList.contains('page-break') ||
        b.querySelector(`${BLOCK_SEL},table`)
      ) {
        return;
      }
      if (!r!.intersectsNode(b)) return;
      if (!r!.collapsed) {
        const pre = document.createRange();
        pre.selectNodeContents(b);
        if (r!.compareBoundaryPoints(Range.START_TO_END, pre) <= 0) return;
        if (r!.compareBoundaryPoints(Range.END_TO_START, pre) >= 0) return;
      }
      out.push(b);
    });
    return out;
  }, [inEditor]);

  const applyBlockStyle = useCallback(
    (fn: (el: HTMLElement) => void) => {
      restoreSelection();
      const blocks = getBlocks();
      if (!blocks.length) {
        toast('ضع المؤشر داخل فقرة أولاً');
        return;
      }
      blocks.forEach(fn);
      afterChange();
    },
    [afterChange, getBlocks, restoreSelection, toast],
  );

  const insertHtml = useCallback(
    (html: string) => {
      restoreSelection();
      document.execCommand('insertHTML', false, html);
      afterChange();
    },
    [afterChange, restoreSelection],
  );

  const insertTable = useCallback(
    (rows: number, cols: number) => {
      let h = '<table style="border-collapse:collapse;width:100%"><tbody>';
      for (let i = 0; i < rows; i++) {
        h += '<tr>';
        for (let j = 0; j < cols; j++) {
          h += '<td style="border:1px solid #333;padding:6px;vertical-align:top"><br></td>';
        }
        h += '</tr>';
      }
      h += '</tbody></table><p><br></p>';
      insertHtml(h);
    },
    [insertHtml],
  );

  const tblOp = useCallback(
    (fn: (cell: HTMLTableCellElement, row: HTMLTableRowElement, tbl: HTMLTableElement) => void) => {
      const c = getCurrentCell();
      const r = c?.parentElement as HTMLTableRowElement | null;
      const t = c?.closest('table') as HTMLTableElement | null;
      if (!c || !r || !t) {
        toast('ضع المؤشر داخل خلية في الجدول');
        return;
      }
      fn(c, r, t);
      afterChange();
    },
    [afterChange, getCurrentCell, toast],
  );

  const mkCellLike = (like: HTMLTableCellElement) => {
    const c = document.createElement(like.tagName) as HTMLTableCellElement;
    c.setAttribute('style', like.getAttribute('style') || '');
    c.innerHTML = '<br>';
    c.style.backgroundColor = '';
    return c;
  };

  // Find / Replace helpers
  const getTextNodes = (): Text[] => {
    const ed = editorRef.current;
    if (!ed) return [];
    const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
    const arr: Text[] = [];
    while (w.nextNode()) arr.push(w.currentNode as Text);
    return arr;
  };

  const findNext = useCallback((q: string) => {
    const ed = editorRef.current;
    if (!ed || !q) return false;
    const nodes = getTextNodes();
    const full = nodes.map((n) => n.data).join('').toLowerCase();
    const needle = q.toLowerCase();
    let from = 0;
    if (savedRangeRef.current && ed.contains(savedRangeRef.current.endContainer)) {
      const pre = document.createRange();
      pre.selectNodeContents(ed);
      pre.setEnd(savedRangeRef.current.endContainer, savedRangeRef.current.endOffset);
      from = pre.toString().length;
    }
    let idx = full.indexOf(needle, from);
    if (idx < 0) idx = full.indexOf(needle, 0);
    if (idx < 0) return false;

    let acc = 0;
    let sN: Text | undefined;
    let sO = 0;
    let eN: Text | undefined;
    let eO = 0;
    for (const n of nodes) {
      const L = n.data.length;
      if (!sN && idx < acc + L) {
        sN = n;
        sO = idx - acc;
      }
      if (sN && idx + needle.length <= acc + L) {
        eN = n;
        eO = idx + needle.length - acc;
        break;
      }
      acc += L;
    }
    if (!sN || !eN) return false;
    const r = document.createRange();
    r.setStart(sN, sO);
    r.setEnd(eN, eO);
    const s = window.getSelection();
    s?.removeAllRanges();
    s?.addRange(r);
    savedRangeRef.current = r.cloneRange();
    sN.parentElement?.scrollIntoView({ block: 'center' });
    return true;
  }, []);

  const replaceOne = useCallback(
    (q: string, rep: string) => {
      if (
        q &&
        savedRangeRef.current &&
        savedRangeRef.current.toString().toLowerCase() === q.toLowerCase()
      ) {
        const r = savedRangeRef.current;
        r.deleteContents();
        const t = document.createTextNode(rep);
        r.insertNode(t);
        const nr = document.createRange();
        nr.setStartAfter(t);
        nr.collapse(true);
        savedRangeRef.current = nr;
        afterChange();
      }
      return findNext(q);
    },
    [afterChange, findNext],
  );

  const replaceAll = useCallback(
    (q: string, rep: string) => {
      if (!q) return 0;
      let cnt = 0;
      const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      getTextNodes().forEach((n) => {
        const m = n.data.match(re);
        if (m) {
          cnt += m.length;
          n.data = n.data.replace(re, () => rep);
        }
      });
      afterChange();
      return cnt;
    },
    [afterChange],
  );

  // Export & Open
  const wrapDocHtml = useCallback(
    (forWord: boolean) => {
      const ed = editorRef.current;
      const bodyHtml = ed ? ed.innerHTML : '';
      return `<!DOCTYPE html><html dir="rtl" lang="ar"${
        forWord
          ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
          : ''
      }><head><meta charset="utf-8"><title>${escHtml(settings.name)}</title><style>body{font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;font-size:12pt;direction:rtl;line-height:1.5}table{border-collapse:collapse}img{max-width:100%}</style></head><body dir="rtl">${bodyHtml}</body></html>`;
    },
    [settings.name],
  );

  const downloadFile = useCallback((ext: 'html' | 'doc') => {
    const content = wrapDocHtml(ext === 'doc');
    const mime = ext === 'doc' ? 'application/msword' : 'text/html';
    const base = (settings.name || 'document').replace(/[\\/:*?"<>|]/g, '_');
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${base}.${ext}`;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast(ext === 'doc' ? 'تم حفظ المستند بصيغة Word (.doc)' : 'تم حفظ المستند (HTML)');
  }, [settings.name, toast, wrapDocHtml]);

  const resetDocument = useCallback(
    (html: string, customName?: string) => {
      if (editorRef.current) {
        editorRef.current.innerHTML = html;
      }
      selectedImgRef.current = null;
      savedRangeRef.current = null;
      setHasSelImg(false);
      setInTable(false);
      setSettings({
        orientation: 'portrait',
        margin: 'normal',
        size: 'A4',
        columns: 1,
        name: customName ?? 'مستند1',
      });
      setDocRev((v) => v + 1);
    },
    [],
  );

  const handleOpenDocFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const raw = String(rd.result || '');
      const html = /\.txt$/i.test(f.name)
        ? raw
            .split(/\r?\n/)
            .map((l) => `<p>${escHtml(l) || '<br>'}</p>`)
            .join('')
        : sanitizeWordHtml(raw);
      if (editorRef.current) editorRef.current.innerHTML = html || BLANK_WORD_HTML;
      setSettings((s) => ({ ...s, name: f.name.replace(/\.[^.]+$/, '') }));
      afterChange();
      toast('تم فتح الملف');
    };
    rd.readAsText(f, 'utf-8');
  };

  const handleInsertImgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      insertHtml(`<img src="${rd.result}" style="width:300px">`);
    };
    rd.readAsDataURL(f);
  };

  // Exam Engine
  const liveEval = useMemo(() => {
    const ed = editorRef.current;
    if (!examRun.active || !examRun.exam || !ed) {
      return { score: 0, passed: [] as boolean[] };
    }
    const task = examRun.exam.tasks[examRun.idx];
    let score = 0;
    const passed = task.crit.map((cr) => {
      let ok = false;
      try {
        ok = Boolean(cr.check(ed, settings));
      } catch {
        ok = false;
      }
      if (ok) score += cr.pts;
      return ok;
    });
    return { score, passed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examRun.active, examRun.exam, examRun.idx, settings, docRev]);

  const loadExamTask = useCallback(
    (
      exam: WordExam,
      idx: number,
      mode: 'single' | 'full',
      scores: (number | null)[],
      first: boolean,
      prevRunStart?: number,
      prevEndAt?: number,
    ) => {
      const task = exam.tasks[idx];
      resetDocument(task.start, `اختبار - ${exam.title}`);
      const now = Date.now();
      let timed = false;
      let endAt = 0;
      if (examConfig.timer) {
        if (examConfig.scope === 'task') {
          timed = true;
          endAt = now + examConfig.taskMin * 60000;
        } else if (mode === 'full') {
          timed = true;
          endAt = first ? now + examConfig.examMin * 60000 : prevEndAt || now + examConfig.examMin * 60000;
        }
      }
      setExamRun({
        active: true,
        exam,
        idx,
        mode,
        scores,
        submitted: false,
        timeUp: false,
        timed,
        endAt,
        taskStart: now,
        runStart: first ? now : prevRunStart || now,
        leftSec: timed ? Math.max(0, Math.round((endAt - now) / 1000)) : 0,
      });
      setExamPanelCollapsed(false);
      setOpenHints({});
      setActiveTab('home');
      if (workspaceRef.current) workspaceRef.current.scrollTop = 0;
      toast(`بدأت المهمة: ${task.title}`);
    },
    [examConfig.examMin, examConfig.scope, examConfig.taskMin, examConfig.timer, resetDocument, toast],
  );

  const playExamTask = useCallback(
    (eid: string, idx: number, mode: 'single' | 'full') => {
      const target = WORD_EXAMS.find((e) => e.id === eid);
      if (!target) return;
      if (!examConfig.name.trim()) {
        setCfgDraft(examConfig);
        setModal({
          type: 'settings',
          onSaved: () => playExamTask(eid, idx, mode),
        });
        return;
      }
      const hasDocText = Boolean((editorRef.current?.innerText || '').trim());
      if (examRun.active && !examRun.submitted) {
        setModal({
          type: 'confirm',
          title: 'توجد مهمة جارية. هل تريد إلغاءها وبدء المهمة الجديدة؟',
          onConfirm: () => {
            setModal(null);
            loadExamTask(target, idx, mode, target.tasks.map(() => null), true);
          },
        });
        return;
      }
      if (!examRun.active && hasDocText) {
        setModal({
          type: 'confirm',
          title: 'سيتم استبدال المستند الحالي بمستند المهمة. هل تريد المتابعة؟',
          onConfirm: () => {
            setModal(null);
            loadExamTask(target, idx, mode, target.tasks.map(() => null), true);
          },
        });
        return;
      }
      setModal(null);
      loadExamTask(target, idx, mode, target.tasks.map(() => null), true);
    },
    [examConfig, examRun.active, examRun.submitted, loadExamTask],
  );

  const endExamRun = useCallback(() => {
    setExamRun((prev) => ({ ...prev, active: false, submitted: false, exam: null }));
    const saved = LS_JSON.get<{ h?: string; S?: Partial<WordPageSettings> } | null>('tw_doc', null);
    if (editorRef.current) {
      editorRef.current.innerHTML = saved?.h ? sanitizeWordHtml(saved.h) : BLANK_WORD_HTML;
    }
    setSettings({ ...DEFAULT_SETTINGS, ...(saved?.S || {}) });
    setDocRev((v) => v + 1);
  }, []);

  const submitTaskRef = useRef<(force: boolean, isTimeUp?: boolean) => void>(() => {});
  submitTaskRef.current = (force: boolean, isTimeUp = false) => {
    if (!examRun.active || !examRun.exam) {
      toast('لا توجد مهمة جارية — اختر مهمة من قائمة الاختبارات');
      return;
    }
    const exam = examRun.exam;
    if (examRun.submitted) {
      const sc = examRun.scores[examRun.idx] ?? liveEval.score;
      setModal({
        type: 'taskResult',
        exam,
        taskIdx: examRun.idx,
        mode: examRun.mode,
        score: sc,
        passed: liveEval.passed,
        usedSec: Math.round((Date.now() - examRun.taskStart) / 1000),
        timeUp: examRun.timeUp,
        scores: examRun.scores,
      });
      return;
    }

    const doSubmit = () => {
      const task = exam.tasks[examRun.idx];
      const ed = editorRef.current;
      let score = 0;
      const passed = task.crit.map((cr) => {
        let ok = false;
        try {
          ok = ed ? Boolean(cr.check(ed, settings)) : false;
        } catch {
          ok = false;
        }
        if (ok) score += cr.pts;
        return ok;
      });
      const usedSec = Math.round((Date.now() - examRun.taskStart) / 1000);
      const nextScores = [...examRun.scores];
      nextScores[examRun.idx] = score;

      setExamRun((prev) => ({
        ...prev,
        submitted: true,
        timeUp: isTimeUp,
        scores: nextScores,
      }));

      setProgress((prev) => {
        const ep = { ...(prev[exam.id] || {}) };
        const oldBest = ep[task.id]?.best || 0;
        ep[task.id] = { best: Math.max(score, oldBest), last: score, date: Date.now() };
        const next = { ...prev, [exam.id]: ep };
        LS_JSON.set('tw_prog', next);
        return next;
      });

      const entry: WordHistoryItem = {
        type: 'task',
        name: examConfig.name,
        exam: exam.title,
        task: task.title,
        score,
        date: Date.now(),
        used: usedSec,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 80);
        LS_JSON.set('tw_hist2', next);
        return next;
      });
      onProgressChange?.();

      setModal({
        type: 'taskResult',
        exam,
        taskIdx: examRun.idx,
        mode: examRun.mode,
        score,
        passed,
        usedSec,
        timeUp: isTimeUp,
        scores: nextScores,
      });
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

  // Timer tick
  useEffect(() => {
    if (!examRun.active || examRun.submitted || !examRun.timed) return;
    const iv = window.setInterval(() => {
      const left = Math.max(0, Math.round((examRun.endAt - Date.now()) / 1000));
      setExamRun((prev) => ({ ...prev, leftSec: left }));
      if (left <= 0) {
        toast('انتهى الوقت — تم تسليم المهمة تلقائياً');
        submitTaskRef.current(true, true);
      }
    }, 500);
    return () => window.clearInterval(iv);
  }, [examRun.active, examRun.endAt, examRun.submitted, examRun.timed, toast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopup(null);
        setModal(null);
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 's') {
          e.preventDefault();
          downloadFile('html');
        } else if (k === 'p') {
          e.preventDefault();
          window.print();
        } else if (k === 'f') {
          e.preventDefault();
          setModal({ type: 'findReplace', withReplace: false });
        } else if (k === 'h') {
          e.preventDefault();
          setModal({ type: 'findReplace', withReplace: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [downloadFile]);

  // Close popup on outside mousedown
  useEffect(() => {
    if (!popup) return;
    const close = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('[data-word-pop]') || t?.closest('[data-pop-trigger]')) return;
      setPopup(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [popup]);

  const togglePopup = (type: NonNullable<WordPopupType>['type'], btn: HTMLElement) => {
    const rect = btn.getBoundingClientRect();
    setPopup((prev) => (prev && prev.type === type ? null : ({ type, rect } as WordPopupType)));
  };

  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  const scale = mobileReflow ? 1 : zoom / 100;
  const scaledW = Math.round(dims[0] * scale);
  const scaledH = Math.round(pageHeightPx * scale);

  const examStats = (ex: WordExam) => {
    const p = progress[ex.id] || {};
    let sum = 0;
    let done = 0;
    ex.tasks.forEach((t) => {
      if (p[t.id]) {
        sum += p[t.id].best;
        done++;
      }
    });
    return { done, n: ex.tasks.length, score: Math.round(sum / ex.tasks.length) };
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-200 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Titlebar */}
      <header className="no-print safe-top-header flex min-h-11 shrink-0 items-center justify-between gap-1.5 bg-[#2b579a] text-white select-none dark:bg-[#1b3a6b]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onGoHome}
            title="العودة إلى الرئيسية (office_lab)"
            className="flex h-8 items-center gap-1.5 rounded bg-white/15 px-2 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-white/25"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden md:inline">الرئيسية</span>
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: 'backstage' })}
            title="قائمة ملف"
            className="flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-white/15"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="mx-1 hidden h-6 w-6 items-center justify-center rounded bg-white font-serif text-xs font-extrabold text-[#2b579a] sm:flex">
            W
          </span>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => execCmd('undo')}
            title="تراجع (Ctrl+Z)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => execCmd('redo')}
            title="إعادة (Ctrl+Y)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => downloadFile('html')}
            title="حفظ (Ctrl+S)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <Save className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setRenameInput(settings.name);
            setModal({ type: 'renameDoc' });
          }}
          className="min-w-0 truncate rounded px-2 py-1 text-xs font-semibold hover:bg-white/15 sm:text-[13px]"
          title="انقر لتغيير اسم المستند"
        >
          {settings.name} - Word
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('exam');
              if (!examRun.active) setModal({ type: 'catalog' });
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded bg-[#107c41] px-2.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-[#0d6a37]"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">الاختبار العملي</span>
            <span className="sm:hidden">اختبار</span>
          </button>
          <button
            type="button"
            onClick={onToggleDark}
            title={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Ribbon Tabs */}
      <nav className="no-print flex h-8 shrink-0 items-end gap-0.5 overflow-x-auto bg-[#244a85] px-2 text-xs text-white select-none dark:bg-[#152e56]">
        <button
          type="button"
          onClick={() => setModal({ type: 'backstage' })}
          className="ml-1 rounded-t bg-[#183666] px-3.5 py-1.5 font-semibold whitespace-nowrap hover:bg-[#11284d]"
        >
          ملف
        </button>
        {(
          [
            ['home', 'الصفحة الرئيسية'],
            ['insert', 'إدراج'],
            ['layout', 'تخطيط الصفحة'],
            ['view', 'عرض'],
          ] as [WordTabId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setActiveTab(id)}
            className={`rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
              activeTab === id
                ? 'bg-slate-50 font-bold text-[#2b579a] dark:bg-slate-900 dark:text-blue-400'
                : 'hover:bg-white/15'
            }`}
          >
            {label}
          </button>
        ))}

        {inTable && (
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setActiveTab('table')}
            className={`rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'table'
                ? 'bg-slate-50 font-bold text-amber-700 dark:bg-slate-900 dark:text-amber-400'
                : 'bg-amber-600/90 hover:bg-amber-600'
            }`}
          >
            تصميم الجدول
          </button>
        )}

        {hasSelImg && (
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setActiveTab('pic')}
            className={`rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'pic'
                ? 'bg-slate-50 font-bold text-amber-700 dark:bg-slate-900 dark:text-amber-400'
                : 'bg-amber-600/90 hover:bg-amber-600'
            }`}
          >
            تنسيق الصورة
          </button>
        )}

        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => {
            setActiveTab('exam');
            if (!examRun.active) setModal({ type: 'catalog' });
          }}
          className={`inline-flex items-center gap-1 rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'exam'
              ? 'bg-slate-50 font-bold text-[#107c41] dark:bg-slate-900 dark:text-emerald-400'
              : 'bg-[#107c41] hover:bg-[#0d6a37]'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>الاختبار العملي</span>
        </button>
      </nav>

      {/* Ribbon Toolbar */}
      <div className="no-print xl-ribbon-scroll flex min-h-[82px] shrink-0 items-stretch overflow-x-auto border-b border-slate-300 bg-slate-50 px-1.5 py-1 select-none dark:border-slate-700 dark:bg-slate-900">
        {activeTab === 'home' && (
          <div className="flex items-stretch gap-1">
            {/* Clipboard */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={async () => {
                    try {
                      const t = await navigator.clipboard.readText();
                      restoreSelection();
                      document.execCommand('insertText', false, t);
                      afterChange();
                    } catch {
                      toast('استخدم Ctrl+V للصق من الحافظة');
                    }
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2 text-[11px] hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <ClipboardPaste className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>لصق</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('cut')}
                    className="flex items-center gap-1 rounded px-2 py-1 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>قص</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('copy')}
                    className="flex items-center gap-1 rounded px-2 py-1 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ</span>
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الحافظة</span>
            </div>

            {/* Font */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 flex-col justify-center gap-1">
                <div className="flex items-center gap-1">
                  <select
                    value={fontName}
                    onChange={(e) => {
                      setFontName(e.target.value);
                      execCmd('fontName', e.target.value);
                    }}
                    className="h-6 w-32 rounded border border-slate-300 bg-white px-1 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    aria-label="نوع الخط"
                  >
                    {WORD_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={fontSize}
                    onChange={(e) => applyFontSizePt(Number(e.target.value))}
                    className="font-mono-num h-6 w-14 rounded border border-slate-300 bg-white px-1 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                    aria-label="حجم الخط"
                  >
                    {WORD_FONT_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => stepFontSize(1)}
                    title="تكبير الخط"
                    className="flex h-6 items-center rounded px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    A▲
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => stepFontSize(-1)}
                    title="تصغير الخط"
                    className="flex h-6 items-center rounded px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    A▼
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('removeFormat')}
                    title="مسح التنسيق"
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  {(
                    [
                      ['bold', Bold, 'غامق (Ctrl+B)'],
                      ['italic', Italic, 'مائل (Ctrl+I)'],
                      ['underline', Underline, 'تسطير (Ctrl+U)'],
                      ['strikeThrough', Strikethrough, 'يتوسطه خط'],
                      ['subscript', Subscript, 'نص منخفض'],
                      ['superscript', Superscript, 'نص مرتفع'],
                    ] as const
                  ).map(([cmd, Icon, title]) => (
                    <button
                      key={cmd}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => execCmd(cmd)}
                      title={title}
                      className={`flex h-6 w-7 items-center justify-center rounded border ${
                        cmdState[cmd]
                          ? 'border-blue-400 bg-blue-100 text-blue-900 dark:border-blue-500 dark:bg-blue-900/50 dark:text-blue-200'
                          : 'border-transparent hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}

                  <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" />

                  <button
                    type="button"
                    data-pop-trigger
                    onMouseDown={keepFocus}
                    onClick={(e) => togglePopup('fontColor', e.currentTarget)}
                    title="لون الخط"
                    className="flex h-6 flex-col items-center justify-center rounded px-1.5 hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="text-xs font-extrabold leading-none">A</span>
                    <span className="mt-0.5 h-1 w-3.5 rounded-sm" style={{ background: fontColor }} />
                  </button>
                  <button
                    type="button"
                    data-pop-trigger
                    onMouseDown={keepFocus}
                    onClick={(e) => togglePopup('hilite', e.currentTarget)}
                    title="تمييز النص"
                    className="flex h-6 flex-col items-center justify-center rounded px-1.5 hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Highlighter className="h-3 w-3" />
                    <span className="mt-0.5 h-1 w-3.5 rounded-sm" style={{ background: hiliteColor }} />
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الخط</span>
            </div>

            {/* Paragraph */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 flex-col justify-center gap-1">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('insertUnorderedList')}
                    title="تعداد نقطي"
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      cmdState.insertUnorderedList
                        ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/50 dark:text-blue-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('insertOrderedList')}
                    title="تعداد رقمي"
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      cmdState.insertOrderedList
                        ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/50 dark:text-blue-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyBlockStyle((b) => {
                        const cur = parseFloat(getComputedStyle(b).paddingInlineStart) || 0;
                        b.style.paddingInlineStart = `${Math.max(0, cur - 40)}px`;
                      })
                    }
                    title="تقليل المسافة البادئة"
                    className="flex h-6 w-7 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <IndentDecrease className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyBlockStyle((b) => {
                        const cur = parseFloat(getComputedStyle(b).paddingInlineStart) || 0;
                        b.style.paddingInlineStart = `${Math.min(240, cur + 40)}px`;
                      })
                    }
                    title="زيادة المسافة البادئة"
                    className="flex h-6 w-7 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <IndentIncrease className="h-3.5 w-3.5" />
                  </button>
                  <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" />
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyBlockStyle((b) => {
                        b.setAttribute('dir', 'rtl');
                        b.style.direction = 'rtl';
                      })
                    }
                    title="اتجاه من اليمين لليسار"
                    className="h-6 rounded px-1.5 text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    RTL
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyBlockStyle((b) => {
                        b.setAttribute('dir', 'ltr');
                        b.style.direction = 'ltr';
                      })
                    }
                    title="اتجاه من اليسار لليمين"
                    className="h-6 rounded px-1.5 text-[11px] font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    LTR
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  {(
                    [
                      ['justifyRight', AlignRight, 'محاذاة لليمين'],
                      ['justifyCenter', AlignCenter, 'توسيط'],
                      ['justifyLeft', AlignLeft, 'محاذاة لليسار'],
                      ['justifyFull', AlignJustify, 'ضبط'],
                    ] as const
                  ).map(([cmd, Icon, title]) => (
                    <button
                      key={cmd}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => execCmd(cmd)}
                      title={title}
                      className={`flex h-6 w-7 items-center justify-center rounded ${
                        cmdState[cmd]
                          ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/50 dark:text-blue-200'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                  <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" />
                  <button
                    type="button"
                    data-pop-trigger
                    onMouseDown={keepFocus}
                    onClick={(e) => togglePopup('lineSpace', e.currentTarget)}
                    className="h-6 rounded px-2 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    ↕ تباعد الأسطر ▾
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الفقرة</span>
            </div>

            {/* Styles */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                {(
                  [
                    ['P', 'عادي', 'Normal', 'text-xs text-slate-800 dark:text-slate-100'],
                    ['H1', 'عنوان 1', 'Heading 1', 'text-sm font-bold text-[#2f5496] dark:text-blue-400'],
                    ['H2', 'عنوان 2', 'Heading 2', 'text-xs font-bold text-[#2f5496] dark:text-blue-400'],
                    ['H3', 'عنوان 3', 'Heading 3', 'text-[11px] font-semibold text-[#1f3763] dark:text-blue-300'],
                    ['BLOCKQUOTE', 'اقتباس', 'Quote', 'text-xs italic text-slate-600 dark:text-slate-300'],
                  ] as const
                ).map(([tag, title, sub, cls]) => (
                  <button
                    key={tag}
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execCmd('formatBlock', tag)}
                    className="flex h-12 w-16 flex-col items-center justify-center rounded border border-slate-300 bg-white px-1 hover:border-[#2b579a] hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <span className={`leading-tight ${cls}`}>{title}</span>
                    <span className="text-[9px] text-slate-400">{sub}</span>
                  </button>
                ))}
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الأنماط</span>
            </div>

            {/* Editing */}
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setModal({ type: 'findReplace', withReplace: false })}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Search className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>بحث</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ type: 'findReplace', withReplace: true })}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Replace className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>استبدال</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => execCmd('selectAll')}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>تحديد الكل</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">التحرير</span>
            </div>
          </div>
        )}

        {activeTab === 'insert' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pop-trigger
                  onMouseDown={keepFocus}
                  onClick={(e) => {
                    setTableHover({ r: 0, c: 0 });
                    togglePopup('tableGrid', e.currentTarget);
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Table2 className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>جدول ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">جداول</span>
            </div>

            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pop-trigger
                  onMouseDown={keepFocus}
                  onClick={(e) => togglePopup('picMenu', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <ImageIcon className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>صورة ▾</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const selTxt = savedRangeRef.current?.toString() || '';
                    setLinkInput({ text: selTxt, url: 'https://' });
                    setModal({ type: 'insertLink', initialText: selTxt });
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Link2 className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>رابط</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">صور وروابط</span>
            </div>

            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    insertHtml('<div class="word-page-break" contenteditable="false"></div><p><br></p>')
                  }
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <SeparatorHorizontal className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>فاصل صفحة</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => insertHtml('<hr><p><br></p>')}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Minus className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>خط أفقي</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">صفحات</span>
            </div>

            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    restoreSelection();
                    document.execCommand(
                      'insertText',
                      false,
                      new Date().toLocaleString('ar-IQ', { dateStyle: 'full', timeStyle: 'short' }),
                    );
                    afterChange();
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Calendar className="h-5 w-5 text-[#2b579a] dark:text-blue-400" />
                  <span>التاريخ والوقت</span>
                </button>
                <button
                  type="button"
                  data-pop-trigger
                  onMouseDown={keepFocus}
                  onClick={(e) => togglePopup('symbols', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="text-lg font-bold leading-none text-[#2b579a] dark:text-blue-400">Ω</span>
                  <span>رمز ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">نص ورموز</span>
            </div>
          </div>
        )}

        {activeTab === 'layout' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pop-trigger
                  onClick={(e) => togglePopup('margin', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>الهوامش ▾</span>
                </button>
                <button
                  type="button"
                  data-pop-trigger
                  onClick={(e) => togglePopup('orient', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>الاتجاه ▾</span>
                </button>
                <button
                  type="button"
                  data-pop-trigger
                  onClick={(e) => togglePopup('size', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <FilePlus className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>الحجم ▾</span>
                </button>
                <button
                  type="button"
                  data-pop-trigger
                  onClick={(e) => togglePopup('columns', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Columns className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>أعمدة ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">إعداد الصفحة</span>
            </div>
            <div className="flex flex-col px-3">
              <div className="flex flex-1 items-center text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                الاتجاه: {settings.orientation === 'landscape' ? 'أفقي' : 'عمودي'} · الهوامش:{' '}
                {WORD_MARGIN_NAMES[settings.margin]} · الحجم: {settings.size} · الأعمدة:{' '}
                {settings.columns}
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الإعداد الحالي</span>
            </div>
          </div>
        )}

        {activeTab === 'view' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 10))}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>تكبير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(30, z - 10))}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Minus className="h-4 w-4 text-[#2b579a] dark:text-blue-400" />
                  <span>تصغير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="font-mono-num text-xs font-bold text-[#2b579a] dark:text-blue-400">100%</span>
                  <span>حجم طبيعي</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">التكبير/التصغير</span>
            </div>
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowRuler((r) => !r)}
                  className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap ${
                    showRuler
                      ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Ruler className="h-4 w-4" />
                  <span>المسطرة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileReflow((v) => {
                      const next = !v;
                      toast(next ? 'عرض الهاتف (انسيابي)' : 'عرض الصفحة (A4)');
                      return next;
                    });
                  }}
                  className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap ${
                    mobileReflow
                      ? 'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                  <span>{mobileReflow ? 'عرض الصفحة' : 'عرض انسيابي'}</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">إظهار</span>
            </div>
          </div>
        )}

        {activeTab === 'table' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((_c, r) => {
                      const n = document.createElement('tr');
                      Array.from(r.cells).forEach((x) => n.appendChild(mkCellLike(x)));
                      r.before(n);
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  ↑ صف أعلى
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((_c, r) => {
                      const n = document.createElement('tr');
                      Array.from(r.cells).forEach((x) => n.appendChild(mkCellLike(x)));
                      r.after(n);
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  ↓ صف أسفل
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((c, _r, t) => {
                      const i = c.cellIndex;
                      Array.from(t.rows).forEach((row) => {
                        const ref = row.cells[i] || row.cells[row.cells.length - 1];
                        if (ref) ref.before(mkCellLike(ref));
                      });
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  → عمود يمين
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((c, _r, t) => {
                      const i = c.cellIndex;
                      Array.from(t.rows).forEach((row) => {
                        const ref = row.cells[i] || row.cells[row.cells.length - 1];
                        if (ref) ref.after(mkCellLike(ref));
                      });
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  ← عمود يسار
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">إدراج</span>
            </div>

            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((_c, r, t) => {
                      if (t.rows.length <= 1) t.remove();
                      else r.remove();
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs text-red-600 whitespace-nowrap hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  حذف الصف
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((c, r, t) => {
                      const i = c.cellIndex;
                      if (r.cells.length <= 1) {
                        t.remove();
                        return;
                      }
                      Array.from(t.rows).forEach((row) => row.cells[i]?.remove());
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs text-red-600 whitespace-nowrap hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  حذف العمود
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => tblOp((_c, _r, t) => t.remove())}
                  className="flex h-12 items-center rounded px-2.5 text-xs text-red-600 whitespace-nowrap hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  حذف الجدول
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">حذف</span>
            </div>

            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pop-trigger
                  onMouseDown={keepFocus}
                  onClick={(e) => togglePopup('cellShade', e.currentTarget)}
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  🎨 تظليل الخلية
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((_c, _r, t) => {
                      const row = t.rows[0];
                      const on = row.cells[0]?.style.backgroundColor === '';
                      Array.from(row.cells).forEach((x) => {
                        x.style.backgroundColor = on ? '#dce6f2' : '';
                        x.style.fontWeight = on ? '700' : '';
                      });
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  تظليل الصف الأول
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() =>
                    tblOp((_c, _r, t) => {
                      const cells = Array.from(t.querySelectorAll<HTMLElement>('td,th'));
                      const isNone =
                        cells[0]?.style.border.includes('none') ||
                        cells[0]?.style.borderStyle === 'none';
                      cells.forEach((x) => {
                        x.style.border = isNone ? '1px solid #333' : 'none';
                      });
                    })
                  }
                  className="flex h-12 items-center rounded px-2.5 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  إظهار/إخفاء الحدود
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">أنماط الجدول</span>
            </div>
          </div>
        )}

        {activeTab === 'pic' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const img = selectedImgRef.current;
                    const pg = pageRef.current;
                    if (!img || !pg) return;
                    const curW = img.getBoundingClientRect().width / scale;
                    img.style.width = `${Math.min(pg.clientWidth, Math.round(curW * 1.2))}px`;
                    afterChange();
                  }}
                  className="flex h-12 items-center gap-1 rounded px-3 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>تكبير</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const img = selectedImgRef.current;
                    if (!img) return;
                    const curW = img.getBoundingClientRect().width / scale;
                    img.style.width = `${Math.max(24, Math.round(curW / 1.2))}px`;
                    afterChange();
                  }}
                  className="flex h-12 items-center gap-1 rounded px-3 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Minus className="h-4 w-4" />
                  <span>تصغير</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الحجم</span>
            </div>

            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const img = selectedImgRef.current;
                    if (!img) return;
                    img.style.cssText += ';float:right;display:inline;margin:4px 0 4px 12px';
                    afterChange();
                  }}
                  className="h-12 rounded px-3 text-xs hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  يمين
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const img = selectedImgRef.current;
                    if (!img) return;
                    img.style.cssText += ';float:none;display:block;margin:8px auto';
                    afterChange();
                  }}
                  className="h-12 rounded px-3 text-xs hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  وسط
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    const img = selectedImgRef.current;
                    if (!img) return;
                    img.style.cssText += ';float:left;display:inline;margin:4px 12px 4px 0';
                    afterChange();
                  }}
                  className="h-12 rounded px-3 text-xs hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  يسار
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الموضع</span>
            </div>

            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    if (!selectedImgRef.current) return;
                    selectedImgRef.current.remove();
                    selectedImgRef.current = null;
                    setHasSelImg(false);
                    afterChange();
                  }}
                  className="flex h-12 items-center gap-1 rounded px-3 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>حذف الصورة</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">إجراءات</span>
            </div>
          </div>
        )}

        {activeTab === 'exam' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setModal({ type: 'catalog' })}
                  className="flex h-12 items-center gap-1.5 rounded bg-[#107c41] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0d6a37]"
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>الاختبارات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCfgDraft(examConfig);
                    setModal({ type: 'settings' });
                  }}
                  className="flex h-12 items-center gap-1.5 rounded px-3 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4" />
                  <span>الإعدادات</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ type: 'history' })}
                  className="flex h-12 items-center gap-1.5 rounded px-3 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span>النتائج</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الاختبار العملي</span>
            </div>

            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-2">
                <span className="max-w-[180px] truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                  {examRun.active && examRun.exam
                    ? `${examRun.exam.title} › ${examRun.exam.tasks[examRun.idx].title}`
                    : 'لا توجد مهمة جارية'}
                </span>
                <span
                  className={`font-mono-num min-w-[54px] text-center text-base font-bold ${
                    examRun.timed && examRun.leftSec < 60
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-[#107c41] dark:text-emerald-400'
                  }`}
                >
                  {examRun.active ? (examRun.timed ? fmtSec(examRun.leftSec) : '∞') : '--:--'}
                </span>
                <button
                  type="button"
                  onClick={() => submitTaskRef.current(false)}
                  className="flex h-9 items-center gap-1 rounded bg-[#107c41] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#0d6a37]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>تسليم</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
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
                      title: 'هل تريد الخروج؟ لن تُحتسب درجة هذه المهمة.',
                      onConfirm: endExamRun,
                    });
                  }}
                  className="flex h-9 items-center gap-1 rounded px-2.5 text-xs text-red-600 whitespace-nowrap hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>خروج</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">المهمة الحالية</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Workspace + Exam Panel */}
      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div
          ref={workspaceRef}
          onMouseDown={(e) => {
            if (e.target === workspaceRef.current || e.target === pageRef.current) {
              e.preventDefault();
              const ed = editorRef.current;
              if (!ed) return;
              ed.focus();
              const r = document.createRange();
              r.selectNodeContents(ed);
              r.collapse(false);
              const s = window.getSelection();
              s?.removeAllRanges();
              s?.addRange(r);
            }
          }}
          className="xl-scroll flex-1 overflow-auto bg-slate-300/80 p-3 sm:p-6 dark:bg-slate-900/90"
        >
          <div
            className="mx-auto"
            style={
              mobileReflow
                ? { width: 'min(100%, 880px)' }
                : { width: `${scaledW}px`, minHeight: `${scaledH + (showRuler ? 24 : 0)}px` }
            }
          >
            <div
              style={
                mobileReflow
                  ? undefined
                  : {
                      width: `${dims[0]}px`,
                      transform: `scale(${scale})`,
                      transformOrigin: 'top right',
                    }
              }
            >
              {showRuler && !mobileReflow && (
                <div
                  className="no-print mb-1.5 h-4 rounded-sm border border-slate-300 bg-white shadow-sm"
                  style={{
                    width: `${dims[0]}px`,
                    backgroundImage:
                      'repeating-linear-gradient(to left, #94a3b8 0, #94a3b8 1px, transparent 1px, transparent 37.795px)',
                    backgroundSize: '100% 6px',
                    backgroundRepeat: 'repeat-x',
                    backgroundPosition: 'right bottom',
                  }}
                />
              )}

              {/* Always crisp white paper sheet */}
              <div
                ref={pageRef}
                className="bg-white text-slate-900 shadow-lg ring-1 ring-black/10"
                style={
                  mobileReflow
                    ? { width: '100%', padding: '20px 18px 100px' }
                    : {
                        width: `${dims[0]}px`,
                        minHeight: `${pageHeightPx}px`,
                        padding: WORD_MARGINS[settings.margin],
                        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${dims[1] - 2}px, #cbd5e1 ${dims[1] - 2}px, #cbd5e1 ${dims[1]}px)`,
                      }
                }
              >
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  spellCheck={false}
                  dir="rtl"
                  lang="ar"
                  onInput={() => {
                    ensureNotEmpty();
                    convertFont7ToPt(pendingPtRef.current);
                    afterChange();
                  }}
                  onKeyUp={() => updateStatus()}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      document.execCommand('insertText', false, '\u00a0\u00a0\u00a0\u00a0');
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (selectedImgRef.current && selectedImgRef.current !== target) {
                      selectedImgRef.current.classList.remove('sel');
                      selectedImgRef.current = null;
                    }
                    if (target.tagName === 'IMG') {
                      selectedImgRef.current = target as HTMLImageElement;
                      selectedImgRef.current.classList.add('sel');
                    }
                    updateToolbarState();
                  }}
                  className="word-editor min-h-[240px] text-[12pt] leading-relaxed break-words outline-none"
                  style={{
                    columnCount: settings.columns > 1 ? settings.columns : 'auto',
                    columnGap: '36px',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Side Exam Panel */}
        {examRun.active && examRun.exam && (
          <aside className="no-print flex max-h-[42vh] w-full shrink-0 flex-col border-t border-slate-300 bg-white md:max-h-none md:w-[340px] md:border-t-0 md:border-r dark:border-slate-700 dark:bg-slate-900">
            <div
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                setExamPanelCollapsed((c) => !c);
              }}
              className="flex cursor-pointer items-center justify-between gap-2 bg-[#107c41] px-3 py-2.5 text-white"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-bold sm:text-sm">
                  {examRun.exam.icon} {examRun.exam.title} › {examRun.exam.tasks[examRun.idx].title}
                </div>
                <div className="mt-0.5 text-[11px] opacity-90">
                  {examConfig.name} ·{' '}
                  {examRun.mode === 'full'
                    ? `المهمة ${examRun.idx + 1} من ${examRun.exam.tasks.length}`
                    : 'مهمة منفردة'}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono-num text-base font-bold">
                  {examRun.submitted
                    ? `✓ ${examRun.scores[examRun.idx] ?? liveEval.score}`
                    : examRun.timed
                      ? fmtSec(examRun.leftSec)
                      : '∞'}
                </span>
                <button
                  type="button"
                  onClick={() => submitTaskRef.current(false)}
                  className="rounded bg-white px-2.5 py-1 text-xs font-bold text-[#107c41] hover:bg-emerald-50"
                >
                  {examRun.submitted ? 'النتيجة' : 'تسليم'}
                </button>
              </div>
            </div>

            {!examPanelCollapsed && (
              <>
                <div className="xl-scroll flex-1 overflow-y-auto p-3">
                  <div className="mb-2.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-100">
                    🎯 {examRun.exam.tasks[examRun.idx].goal}
                  </div>

                  <div className="mb-3">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full bg-[#107c41] transition-all duration-300"
                        style={{
                          width: `${
                            examConfig.live || examRun.submitted
                              ? examRun.submitted
                                ? examRun.scores[examRun.idx] ?? liveEval.score
                                : liveEval.score
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {examConfig.live || examRun.submitted
                        ? `الدرجة الحالية: ${
                            examRun.submitted
                              ? examRun.scores[examRun.idx] ?? liveEval.score
                              : liveEval.score
                          } / 100`
                        : 'ستظهر الدرجة بعد التسليم'}
                    </div>
                  </div>

                  <ol className="space-y-2">
                    {examRun.exam.tasks[examRun.idx].crit.map((cr, idx) => {
                      const ok = (examConfig.live || examRun.submitted) && liveEval.passed[idx];
                      return (
                        <li
                          key={idx}
                          className={`flex gap-2 rounded-lg border p-2.5 text-xs leading-relaxed transition-colors ${
                            ok
                              ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                              ok ? 'bg-[#107c41]' : 'bg-slate-400 dark:bg-slate-600'
                            }`}
                          >
                            {ok ? '✓' : idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div>
                              <span>{cr.t}</span>
                              <span className="mr-1.5 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900 dark:bg-blue-900/50 dark:text-blue-200">
                                {cr.pts} درجة
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenHints((h) => ({ ...h, [idx]: !h[idx] }))
                              }
                              className="mt-1 text-[11px] font-medium text-[#2b579a] hover:underline dark:text-blue-400"
                            >
                              💡 تلميح
                            </button>
                            {openHints[idx] && (
                              <div className="mt-1 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                                {cr.hint}
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="flex gap-2 border-t border-slate-200 p-2.5 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => submitTaskRef.current(false)}
                    className="flex-1 rounded-lg bg-[#107c41] py-2 text-xs font-bold text-white hover:bg-[#0d6a37]"
                  >
                    {examRun.submitted ? '📋 عرض نتيجة المهمة' : '✔ تسليم المهمة وعرض الدرجة'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (examRun.submitted) endExamRun();
                      else {
                        setModal({
                          type: 'confirm',
                          title: 'هل تريد الخروج؟ لن تُحتسب درجة هذه المهمة.',
                          onConfirm: endExamRun,
                        });
                      }
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
                  >
                    خروج
                  </button>
                </div>
              </>
            )}
          </aside>
        )}
      </main>

      {/* Status Bar */}
      <footer className="no-print safe-bottom-bar flex min-h-7 shrink-0 items-center justify-between gap-3 bg-[#2b579a] text-[11px] text-white select-none dark:bg-[#1b3a6b]">
        <div className="tabular-nums flex items-center gap-4">
          <span>
            صفحة {pageInfo.cur} من {pageInfo.total}
          </span>
          <span>{wordCount} كلمة</span>
          <span className="hidden sm:inline opacity-85">العربية</span>
        </div>
        {!mobileReflow && (
          <div className="font-mono-num flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(30, z - 10))}
              className="rounded px-1.5 hover:bg-white/20"
            >
              −
            </button>
            <input
              type="range"
              min={30}
              max={200}
              step={5}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-24 accent-white"
              aria-label="مستوى التكبير"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(200, z + 10))}
              className="rounded px-1.5 hover:bg-white/20"
            >
              +
            </button>
            <span className="min-w-[36px] text-left">{zoom}%</span>
          </div>
        )}
      </footer>

      {/* Popovers */}
      {popup && (
        <div
          data-word-pop
          style={{
            left: Math.max(8, Math.min(popup.rect.left, window.innerWidth - 270)),
            top: Math.min(popup.rect.bottom + 4, window.innerHeight - 280),
          }}
          className="fixed z-50 max-h-[65vh] overflow-auto rounded-lg border border-slate-300 bg-white p-2 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {(popup.type === 'fontColor' || popup.type === 'hilite' || popup.type === 'cellShade') && (
            <div className="w-56">
              <div className="grid grid-cols-10 gap-1">
                {WORD_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      setPopup(null);
                      if (popup.type === 'fontColor') {
                        setFontColor(c);
                        execCmd('foreColor', c);
                      } else if (popup.type === 'hilite') {
                        setHiliteColor(c);
                        restoreSelection();
                        if (!document.execCommand('hiliteColor', false, c)) {
                          document.execCommand('backColor', false, c);
                        }
                        afterChange();
                      } else {
                        tblOp((cell) => {
                          cell.style.backgroundColor = c;
                        });
                      }
                    }}
                    title={c}
                    className="h-4 w-4 rounded-sm border border-slate-300 hover:scale-125 dark:border-slate-600"
                    style={{ background: c }}
                  />
                ))}
              </div>
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => {
                  setPopup(null);
                  if (popup.type === 'fontColor') {
                    setFontColor('#000000');
                    execCmd('foreColor', '#000000');
                  } else if (popup.type === 'hilite') {
                    restoreSelection();
                    if (!document.execCommand('hiliteColor', false, 'transparent')) {
                      document.execCommand('backColor', false, 'transparent');
                    }
                    afterChange();
                  } else {
                    tblOp((cell) => {
                      cell.style.backgroundColor = '';
                    });
                  }
                }}
                className="mt-2 w-full rounded py-1 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {popup.type === 'fontColor'
                  ? 'تلقائي (أسود)'
                  : popup.type === 'hilite'
                    ? 'بدون تمييز'
                    : 'بدون تظليل'}
              </button>
            </div>
          )}

          {popup.type === 'lineSpace' && (
            <div className="w-32 space-y-0.5">
              {WORD_LINE_SPACINGS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    setPopup(null);
                    applyBlockStyle((b) => {
                      b.style.lineHeight = v;
                    });
                  }}
                  className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {v}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'tableGrid' && (
            <div>
              <div className="mb-1.5 text-xs font-bold">
                {tableHover.r ? `${tableHover.r} صف × ${tableHover.c} عمود` : 'اختر حجم الجدول'}
              </div>
              <div className="grid grid-cols-10 gap-0.5">
                {Array.from({ length: 8 }).map((_, ri) =>
                  Array.from({ length: 10 }).map((__, ci) => {
                    const r = ri + 1;
                    const c = ci + 1;
                    const active = r <= tableHover.r && c <= tableHover.c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onMouseDown={keepFocus}
                        onMouseEnter={() => setTableHover({ r, c })}
                        onClick={() => {
                          setPopup(null);
                          insertTable(r, c);
                        }}
                        className={`h-4 w-4 border ${
                          active
                            ? 'border-[#2b579a] bg-blue-200 dark:bg-blue-700'
                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                        }`}
                      />
                    );
                  }),
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPopup(null);
                  setTblInput({ cols: 3, rows: 3 });
                  setModal({ type: 'customTable' });
                }}
                className="mt-2 w-full rounded border-t border-slate-200 pt-1.5 text-right text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                ▦ جدول مخصص…
              </button>
            </div>
          )}

          {popup.type === 'picMenu' && (
            <div className="w-44 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setPopup(null);
                  imgFileRef.current?.click();
                }}
                className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                🖼 صورة من الجهاز…
              </button>
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => {
                  setPopup(null);
                  insertHtml(`<img src="${SAMPLE_WORD_IMG}" style="width:300px">`);
                }}
                className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                🏞 صورة تجريبية
              </button>
            </div>
          )}

          {popup.type === 'symbols' && (
            <div className="grid grid-cols-10 gap-1">
              {WORD_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    setPopup(null);
                    restoreSelection();
                    document.execCommand('insertText', false, sym);
                    afterChange();
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-sm hover:bg-blue-100 dark:border-slate-700 dark:hover:bg-blue-900/50"
                >
                  {sym}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'margin' && (
            <div className="w-36 space-y-0.5">
              {(['normal', 'narrow', 'moderate', 'wide'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    setSettings((s) => ({ ...s, margin: k }));
                    setDocRev((v) => v + 1);
                  }}
                  className={`block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    settings.margin === k ? 'bg-blue-50 font-bold text-[#2b579a] dark:bg-blue-950/40 dark:text-blue-300' : ''
                  }`}
                >
                  {settings.margin === k ? '✓ ' : ''}
                  {WORD_MARGIN_NAMES[k]}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'orient' && (
            <div className="w-32 space-y-0.5">
              {(
                [
                  ['portrait', 'عمودي'],
                  ['landscape', 'أفقي'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    setSettings((s) => ({ ...s, orientation: k }));
                    setDocRev((v) => v + 1);
                  }}
                  className={`block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    settings.orientation === k ? 'bg-blue-50 font-bold text-[#2b579a] dark:bg-blue-950/40 dark:text-blue-300' : ''
                  }`}
                >
                  {settings.orientation === k ? '✓ ' : ''}
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'size' && (
            <div className="w-28 space-y-0.5">
              {(['A4', 'A5', 'Letter'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    setSettings((s) => ({ ...s, size: k }));
                    setDocRev((v) => v + 1);
                  }}
                  className={`block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    settings.size === k ? 'bg-blue-50 font-bold text-[#2b579a] dark:bg-blue-950/40 dark:text-blue-300' : ''
                  }`}
                >
                  {settings.size === k ? '✓ ' : ''}
                  {k}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'columns' && (
            <div className="w-36 space-y-0.5">
              {(
                [
                  [1, 'عمود واحد'],
                  [2, 'عمودان'],
                  [3, 'ثلاثة أعمدة'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    setSettings((s) => ({ ...s, columns: k }));
                    setDocRev((v) => v + 1);
                  }}
                  className={`block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800 ${
                    settings.columns === k ? 'bg-blue-50 font-bold text-[#2b579a] dark:bg-blue-950/40 dark:text-blue-300' : ''
                  }`}
                >
                  {settings.columns === k ? '✓ ' : ''}
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Backstage / Modals */}
      {modal?.type === 'backstage' && (
        <div className="no-print fixed inset-0 z-50 flex flex-col bg-white text-slate-900 md:flex-row dark:bg-slate-900 dark:text-slate-100">
          <div className="flex w-full shrink-0 flex-row flex-wrap gap-1 bg-[#2b579a] p-2 text-white md:w-60 md:flex-col md:p-3 dark:bg-[#1b3a6b]">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs font-bold hover:bg-white/15"
            >
              <span>⮕ عودة للمستند</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const hasTxt = Boolean((editorRef.current?.innerText || '').trim());
                if (!hasTxt) {
                  resetDocument(BLANK_WORD_HTML);
                  setModal(null);
                } else {
                  setModal({
                    type: 'confirm',
                    title: 'إنشاء مستند جديد؟',
                    message: 'سيتم استبدال المستند الحالي بمستند فارغ.',
                    onConfirm: () => {
                      resetDocument(BLANK_WORD_HTML);
                      setModal(null);
                    },
                  });
                }
              }}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <FilePlus className="h-4 w-4" />
              <span>مستند جديد</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                openFileRef.current?.click();
              }}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <FolderOpen className="h-4 w-4" />
              <span>فتح ملف (HTML / TXT)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                downloadFile('html');
              }}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <FileCode className="h-4 w-4" />
              <span>حفظ (HTML)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                downloadFile('doc');
              }}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <Save className="h-4 w-4" />
              <span>حفظ بصيغة Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                window.setTimeout(() => window.print(), 80);
              }}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={() => setModal({ type: 'history' })}
              className="flex items-center gap-2 rounded px-3 py-2.5 text-right text-xs hover:bg-white/15"
            >
              <Trophy className="h-4 w-4" />
              <span>سجل نتائج الاختبارات</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModal(null);
                onGoHome();
              }}
              className="mt-auto flex items-center gap-2 rounded bg-white/15 px-3 py-2.5 text-right text-xs font-semibold hover:bg-white/25"
            >
              <Home className="h-4 w-4" />
              <span>العودة إلى office_lab</span>
            </button>
          </div>
          <div className="flex-1 overflow-auto p-6 sm:p-10">
            <h2 className="mb-3 text-xl font-bold text-[#2b579a] dark:text-blue-400">
              معالج النصوص Word — مختبر office_lab
            </h2>
            <p className="max-w-2xl text-sm leading-loose text-slate-600 dark:text-slate-300">
              محاكاة تعليمية شاملة لبرنامج Microsoft Word تتضمن تنسيق الخط والفقرات والأنماط،
              الجداول والصور والروابط، إعداد الصفحة للطباعة، وقسم الاختبار العملي مع التصحيح
              التلقائي الفوري.
            </p>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-loose dark:border-slate-700 dark:bg-slate-800/60">
              <div className="font-bold text-slate-800 dark:text-slate-100">أبرز الاختصارات:</div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">
                Ctrl+B غامق · Ctrl+I مائل · Ctrl+U تسطير · Ctrl+S حفظ · Ctrl+P طباعة · Ctrl+F بحث ·
                Ctrl+H استبدال · Ctrl+Z تراجع · Ctrl+Y إعادة
              </div>
            </div>
          </div>
        </div>
      )}

      {modal && modal.type !== 'backstage' && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && modal.type !== 'findReplace') setModal(null);
          }}
          className={`no-print fixed inset-0 z-50 flex items-center justify-center p-4 ${
            modal.type === 'findReplace'
              ? 'pointer-events-none items-start justify-start bg-transparent pt-28'
              : 'bg-black/45'
          }`}
        >
          <div
            className={`pointer-events-auto max-h-[90vh] overflow-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
              modal.type === 'catalog' || modal.type === 'history' || modal.type === 'examResult'
                ? 'w-full max-w-3xl'
                : 'w-full max-w-md'
            }`}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between bg-[#2b579a] px-4 py-3 text-sm font-bold text-white dark:bg-[#1b3a6b]">
              <span>
                {modal.type === 'renameDoc' && 'تسمية المستند'}
                {modal.type === 'customTable' && 'إدراج جدول مخصص'}
                {modal.type === 'insertLink' && 'إدراج رابط تشعبي'}
                {modal.type === 'findReplace' && (modal.withReplace ? 'بحث واستبدال' : 'بحث')}
                {modal.type === 'confirm' && 'تأكيد'}
                {modal.type === 'catalog' && '🎓 الاختبار العملي — Word'}
                {modal.type === 'settings' && '⚙ إعدادات الاختبار'}
                {modal.type === 'history' && '📊 سجل نتائج Word'}
                {modal.type === 'taskResult' && 'نتيجة المهمة'}
                {modal.type === 'examResult' && '🏁 نتيجة الاختبار'}
              </span>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded p-1 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 text-xs sm:text-sm">
              {modal.type === 'renameDoc' && (
                <div className="space-y-3">
                  <label className="block font-semibold">اسم المستند</label>
                  <input
                    autoFocus
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && renameInput.trim()) {
                        setSettings((s) => ({ ...s, name: renameInput.trim() }));
                        setModal(null);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (renameInput.trim()) {
                          setSettings((s) => ({ ...s, name: renameInput.trim() }));
                        }
                        setModal(null);
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      حفظ
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'customTable' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold">عدد الأعمدة</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={tblInput.cols}
                      onChange={(e) =>
                        setTblInput((t) => ({ ...t, cols: Number(e.target.value) || 1 }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">عدد الصفوف</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={tblInput.rows}
                      onChange={(e) =>
                        setTblInput((t) => ({ ...t, rows: Number(e.target.value) || 1 }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const c = Math.max(1, Math.min(20, tblInput.cols));
                        const r = Math.max(1, Math.min(50, tblInput.rows));
                        setModal(null);
                        insertTable(r, c);
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      إدراج
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'insertLink' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold">النص المعروض</label>
                    <input
                      value={linkInput.text}
                      onChange={(e) => setLinkInput((l) => ({ ...l, text: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">العنوان (URL)</label>
                    <input
                      dir="ltr"
                      value={linkInput.url}
                      onChange={(e) => setLinkInput((l) => ({ ...l, url: e.target.value }))}
                      placeholder="https://example.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        let u = linkInput.url.trim();
                        if (!u || u === 'https://') {
                          toast('أدخل عنوان الرابط');
                          return;
                        }
                        if (!/^(https?:|mailto:)/i.test(u)) u = `https://${u}`;
                        const t = linkInput.text.trim() || u;
                        setModal(null);
                        if (modal.initialText && t === modal.initialText) {
                          execCmd('createLink', u);
                        } else {
                          insertHtml(
                            `<a href="${escHtml(u)}" target="_blank" rel="noopener noreferrer">${escHtml(t)}</a>&nbsp;`,
                          );
                        }
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      إدراج
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'findReplace' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold">البحث عن</label>
                    <input
                      autoFocus
                      value={findInput.q}
                      onChange={(e) => setFindInput((f) => ({ ...f, q: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  {modal.withReplace && (
                    <div>
                      <label className="mb-1 block font-semibold">استبدال بـ</label>
                      <input
                        value={findInput.rep}
                        onChange={(e) => setFindInput((f) => ({ ...f, rep: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!findNext(findInput.q)) toast('لم يتم العثور على النص');
                      }}
                      className="rounded-lg bg-[#2b579a] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      بحث عن التالي
                    </button>
                    {modal.withReplace && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (!replaceOne(findInput.q, findInput.rep)) toast('لم يتم العثور على المزيد');
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                        >
                          استبدال
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const n = replaceAll(findInput.q, findInput.rep);
                            toast(n ? `تم استبدال ${n} موضع` : 'لم يتم العثور على النص');
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                        >
                          استبدال الكل
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="mr-auto rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'confirm' && (
                <div className="space-y-4">
                  <p className="font-semibold">{modal.title}</p>
                  {modal.message && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{modal.message}</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const fn = modal.onConfirm;
                        setModal(null);
                        fn();
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      موافق
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'catalog' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
                    <span>👤 {examConfig.name || 'لم يُحدَّد الاسم بعد'}</span>
                    <span>
                      ⏱{' '}
                      {examConfig.timer
                        ? examConfig.scope === 'task'
                          ? `${examConfig.taskMin} د لكل مهمة`
                          : `${examConfig.examMin} د لكل اختبار`
                        : 'بدون مؤقت'}
                    </span>
                  </div>

                  {WORD_EXAMS.map((ex) => {
                    const st = examStats(ex);
                    const p = progress[ex.id] || {};
                    return (
                      <div
                        key={ex.id}
                        className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                      >
                        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                          <span className="text-2xl">{ex.icon}</span>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold">{ex.title}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{ex.desc}</div>
                          </div>
                          <div
                            className="font-mono-num text-xl font-extrabold"
                            style={{ color: st.done ? gradeColor(st.score) : '#94a3b8' }}
                          >
                            {st.done ? st.score : '—'}
                            <span className="text-[11px] font-normal text-slate-400">/100</span>
                          </div>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {ex.tasks.map((t, ti) => {
                            const best = p[t.id]?.best;
                            return (
                              <div key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => playExamTask(ex.id, ti, 'single')}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#107c41] text-sm text-white shadow hover:scale-105"
                                  title="ابدأ المهمة"
                                >
                                  ▶
                                </button>
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold">
                                    {ti + 1}. {t.title}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {t.goal}
                                  </div>
                                </div>
                                <span
                                  className="font-mono-num min-w-[42px] rounded-full px-2.5 py-0.5 text-center text-xs font-bold"
                                  style={
                                    best != null
                                      ? { background: gradeColor(best), color: '#fff' }
                                      : { background: 'rgba(148,163,184,0.2)' }
                                  }
                                >
                                  {best != null ? best : '—'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                          <span className="text-slate-500 dark:text-slate-400">
                            أُنجزت {st.done} من {st.n} مهام
                          </span>
                          <button
                            type="button"
                            onClick={() => playExamTask(ex.id, 0, 'full')}
                            className="rounded-lg bg-[#107c41] px-3 py-1.5 font-semibold text-white hover:bg-[#0d6a37]"
                          >
                            ▶ بدء الاختبار كاملاً
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCfgDraft(examConfig);
                        setModal({ type: 'settings' });
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      ⚙ الإعدادات
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'history' })}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      📊 النتائج
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="mr-auto rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'settings' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold">اسم الطالب</label>
                    <input
                      autoFocus
                      value={cfgDraft.name}
                      onChange={(e) => setCfgDraft((c) => ({ ...c, name: e.target.value }))}
                      placeholder="الاسم الثلاثي"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={cfgDraft.timer}
                      onChange={(e) => setCfgDraft((c) => ({ ...c, timer: e.target.checked }))}
                    />
                    <span>تفعيل المؤقت</span>
                  </label>
                  {cfgDraft.timer && (
                    <div className="space-y-2 rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-800">
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={cfgDraft.scope === 'task'}
                          onChange={() => setCfgDraft((c) => ({ ...c, scope: 'task' }))}
                        />
                        <span>وقت لكل مهمة (دقائق):</span>
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={cfgDraft.taskMin}
                          onChange={(e) =>
                            setCfgDraft((c) => ({
                              ...c,
                              taskMin: Math.max(1, Number(e.target.value) || 5),
                            }))
                          }
                          className="w-16 rounded border border-slate-300 bg-white px-2 py-0.5 dark:border-slate-600 dark:bg-slate-900"
                        />
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={cfgDraft.scope === 'exam'}
                          onChange={() => setCfgDraft((c) => ({ ...c, scope: 'exam' }))}
                        />
                        <span>وقت لكل اختبار كامل (دقائق):</span>
                        <input
                          type="number"
                          min={1}
                          max={300}
                          value={cfgDraft.examMin}
                          onChange={(e) =>
                            setCfgDraft((c) => ({
                              ...c,
                              examMin: Math.max(1, Number(e.target.value) || 15),
                            }))
                          }
                          className="w-16 rounded border border-slate-300 bg-white px-2 py-0.5 dark:border-slate-600 dark:bg-slate-900"
                        />
                      </label>
                    </div>
                  )}
                  <label className="flex cursor-pointer items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={cfgDraft.live}
                      onChange={(e) => setCfgDraft((c) => ({ ...c, live: e.target.checked }))}
                    />
                    <span>إظهار تقدّم المعايير والدرجة أثناء الحل</span>
                  </label>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'catalog' })}
                      className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cleanName = cfgDraft.name.trim();
                        if (!cleanName) {
                          toast('اكتب اسمك أولاً');
                          return;
                        }
                        const saved = { ...cfgDraft, name: cleanName };
                        setExamConfig(saved);
                        LS_JSON.set('tw_cfg', saved);
                        onStudentNameChange(cleanName);
                        const cb = modal.onSaved;
                        setModal(null);
                        if (cb) cb();
                        else setModal({ type: 'catalog' });
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      حفظ
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'history' && (
                <div className="space-y-3">
                  {history.length ? (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800">
                            <th className="border border-slate-200 px-2.5 py-2 text-right dark:border-slate-700">
                              الطالب
                            </th>
                            <th className="border border-slate-200 px-2.5 py-2 text-right dark:border-slate-700">
                              الاختبار / المهمة
                            </th>
                            <th className="border border-slate-200 px-2.5 py-2 text-right dark:border-slate-700">
                              الدرجة
                            </th>
                            <th className="border border-slate-200 px-2.5 py-2 text-right dark:border-slate-700">
                              التاريخ
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {history.map((r, idx) => (
                            <tr key={idx}>
                              <td className="border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                                {r.name}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                                {r.exam}
                                {r.task ? ` › ${r.task}` : ' (اختبار كامل)'}
                              </td>
                              <td
                                className="font-mono-num border border-slate-200 px-2.5 py-1.5 font-bold dark:border-slate-700"
                                style={{ color: gradeColor(r.score) }}
                              >
                                {r.score}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 text-slate-500 dark:border-slate-700">
                                {new Date(r.date).toLocaleString('ar-IQ')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="py-6 text-center text-slate-500">لا توجد نتائج محفوظة بعد.</p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModal({
                          type: 'confirm',
                          title: 'مسح كل النتائج والتقدّم؟',
                          onConfirm: () => {
                            setHistory([]);
                            setProgress({});
                            LS_JSON.set('tw_hist2', []);
                            LS_JSON.set('tw_prog', {});
                            onProgressChange?.();
                            toast('تم مسح السجل');
                          },
                        })
                      }
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs text-red-600 dark:border-red-800 dark:text-red-400"
                    >
                      مسح السجل
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'catalog' })}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      🎓 الاختبارات
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="mr-auto rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'taskResult' && (
                <div className="space-y-3">
                  <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <div>
                      <b>الطالب:</b> {examConfig.name}
                    </div>
                    <div>
                      <b>الاختبار:</b> {modal.exam.title} › {modal.exam.tasks[modal.taskIdx].title}
                    </div>
                    <div>
                      <b>الزمن المستغرق:</b> {fmtSec(modal.usedSec)}
                    </div>
                  </div>
                  <div className="py-2 text-center">
                    <div
                      className="font-mono-num text-4xl font-extrabold"
                      style={{ color: gradeColor(modal.score) }}
                    >
                      {modal.score} / 100
                    </div>
                    <div
                      className="mt-1 text-base font-bold"
                      style={{ color: gradeColor(modal.score) }}
                    >
                      {gradeLabel(modal.score)}
                    </div>
                  </div>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800">
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          #
                        </th>
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          المعيار
                        </th>
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          الدرجة
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {modal.exam.tasks[modal.taskIdx].crit.map((cr, idx) => (
                        <tr key={idx}>
                          <td className="border border-slate-200 px-2 py-1.5 dark:border-slate-700">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 dark:border-slate-700">
                            {cr.t}
                          </td>
                          <td className="font-mono-num border border-slate-200 px-2 py-1.5 font-bold dark:border-slate-700">
                            <span className={modal.passed[idx] ? 'text-[#107c41]' : 'text-red-600'}>
                              {modal.passed[idx] ? `✓ ${cr.pts}` : '✗ 0'}
                            </span>{' '}
                            / {cr.pts}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {modal.mode === 'full' ? (
                      modal.taskIdx >= modal.exam.tasks.length - 1 ||
                      (modal.timeUp && examConfig.scope === 'exam') ? (
                        <button
                          type="button"
                          onClick={() => {
                            const sc = modal.exam.tasks.map((_t, i) => modal.scores[i] ?? 0);
                            const tot = Math.round(sc.reduce((a, b) => a + b, 0) / sc.length);
                            const usedTotal = Math.round((Date.now() - examRun.runStart) / 1000);
                            const entry: WordHistoryItem = {
                              type: 'exam',
                              name: examConfig.name,
                              exam: modal.exam.title,
                              task: '',
                              score: tot,
                              date: Date.now(),
                              used: usedTotal,
                            };
                            setHistory((prev) => {
                              const next = [entry, ...prev].slice(0, 80);
                              LS_JSON.set('tw_hist2', next);
                              return next;
                            });
                            onProgressChange?.();
                            setModal({
                              type: 'examResult',
                              exam: modal.exam,
                              scores: sc,
                              total: tot,
                              usedSec: usedTotal,
                            });
                          }}
                          className="rounded-lg bg-[#107c41] px-4 py-1.5 text-xs font-bold text-white"
                        >
                          📋 نتيجة الاختبار
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setModal(null);
                            loadExamTask(
                              modal.exam,
                              modal.taskIdx + 1,
                              'full',
                              modal.scores,
                              false,
                              examRun.runStart,
                              examRun.endAt,
                            );
                          }}
                          className="rounded-lg bg-[#107c41] px-4 py-1.5 text-xs font-bold text-white"
                        >
                          المهمة التالية ▶
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const ex = modal.exam;
                            const ti = modal.taskIdx;
                            setModal(null);
                            loadExamTask(ex, ti, 'single', ex.tasks.map(() => null), true);
                          }}
                          className="rounded-lg bg-[#107c41] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          ↻ إعادة المحاولة
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            endExamRun();
                            setModal({ type: 'catalog' });
                          }}
                          className="rounded-lg bg-[#2b579a] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          📋 الاختبارات
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setModal(null)}
                      className="mr-auto rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      عرض المستند
                    </button>
                  </div>
                </div>
              )}

              {modal.type === 'examResult' && (
                <div className="space-y-3">
                  <div className="py-2 text-center">
                    <div
                      className="font-mono-num text-5xl font-extrabold"
                      style={{ color: gradeColor(modal.total) }}
                    >
                      {modal.total} / 100
                    </div>
                    <div
                      className="mt-1 text-lg font-bold"
                      style={{ color: gradeColor(modal.total) }}
                    >
                      {gradeLabel(modal.total)}
                    </div>
                  </div>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800">
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          #
                        </th>
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          المهمة
                        </th>
                        <th className="border border-slate-200 px-2 py-1.5 text-right dark:border-slate-700">
                          الدرجة
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {modal.exam.tasks.map((t, i) => (
                        <tr key={t.id}>
                          <td className="border border-slate-200 px-2 py-1.5 dark:border-slate-700">
                            {i + 1}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 dark:border-slate-700">
                            {t.title}
                          </td>
                          <td
                            className="font-mono-num border border-slate-200 px-2 py-1.5 font-bold dark:border-slate-700"
                            style={{ color: gradeColor(modal.scores[i]) }}
                          >
                            {modal.scores[i]} / 100
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        endExamRun();
                        setModal({ type: 'catalog' });
                      }}
                      className="rounded-lg bg-[#2b579a] px-4 py-1.5 text-xs font-bold text-white"
                    >
                      📋 الاختبارات
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModal(null);
                        endExamRun();
                      }}
                      className="mr-auto rounded-lg border border-slate-300 px-4 py-1.5 text-xs dark:border-slate-700"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={openFileRef}
        type="file"
        accept=".html,.htm,.txt"
        hidden
        onChange={handleOpenDocFile}
      />
      <input
        ref={imgFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleInsertImgFile}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="no-print fixed bottom-10 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          <Sparkles className="ml-1.5 inline h-3.5 w-3.5 text-blue-300" />
          {toastMsg}
        </div>
      )}
    </div>
  );
}
