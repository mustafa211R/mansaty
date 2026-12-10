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
  Copy,
  Eraser,
  FilePlus,
  FolderOpen,
  GraduationCap,
  Home,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutGrid,
  List,
  ListOrdered,
  Menu,
  Minus,
  MonitorPlay,
  Moon,
  PaintBucket,
  Palette,
  Play,
  Plus,
  Presentation,
  Redo2,
  Save,
  Scissors,
  Settings,
  Shapes,
  Sparkles,
  StickyNote,
  Strikethrough,
  Sun,
  Table2,
  Trash2,
  Trophy,
  Type,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { LS_JSON } from '../data/officeMeta';
import {
  buildPpTableHtml,
  createLayoutElements,
  createPpDeck,
  createPpSlide,
  createTemplateDeck,
  mkPpElement,
  plainPpText,
  PP_ACCENT,
  PP_ANIMATIONS,
  PP_COLORS,
  PP_EXAMS,
  PP_FONT_SIZES,
  PP_FONTS,
  PP_HEIGHT,
  PP_LAYOUTS,
  PP_SAMPLE_IMG,
  PP_SHAPE_NAMES,
  PP_STROKE,
  PP_TEMPLATES,
  PP_THEMES,
  PP_TRANSITIONS,
  PpDeck,
  PpElement,
  PpExam,
  PpExamConfig,
  PpFlags,
  PpHistoryItem,
  PpShapeKind,
  PpSlide,
} from '../data/ppExams';

export interface PowerPointAppProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  onGoHome: () => void;
  onProgressChange?: () => void;
  openExamCatalogOnMount?: boolean;
}

type PpTabId = 'home' | 'ins' | 'des' | 'tra' | 'ani' | 'sho' | 'vw' | 'ex';

type PpPopupType =
  | null
  | { type: 'newSlide'; rect: DOMRect }
  | { type: 'layout'; rect: DOMRect }
  | { type: 'fontColor'; rect: DOMRect }
  | { type: 'shape'; rect: DOMRect }
  | { type: 'fill'; rect: DOMRect }
  | { type: 'outline'; rect: DOMRect }
  | { type: 'arrange'; rect: DOMRect }
  | { type: 'table'; rect: DOMRect }
  | { type: 'pic'; rect: DOMRect }
  | { type: 'theme'; rect: DOMRect }
  | { type: 'size'; rect: DOMRect }
  | { type: 'bg'; rect: DOMRect }
  | { type: 'trans'; rect: DOMRect }
  | { type: 'anim'; rect: DOMRect };

type PpModalType =
  | null
  | { type: 'file' }
  | { type: 'templates' }
  | { type: 'confirm'; title: string; message?: string; onConfirm: () => void }
  | { type: 'catalog' }
  | { type: 'settings'; onSaved?: () => void }
  | { type: 'history' }
  | {
      type: 'taskResult';
      exam: PpExam;
      taskIdx: number;
      mode: 'single' | 'full';
      score: number;
      passed: boolean[];
      usedSec: number;
      scores: number[];
    }
  | {
      type: 'examResult';
      exam: PpExam;
      scores: number[];
      total: number;
    };

interface PpExamRun {
  active: boolean;
  exam: PpExam | null;
  idx: number;
  mode: 'single' | 'full';
  scores: number[];
  submitted: boolean;
  t0: number;
  elapsedSec: number;
}

interface SlideshowState {
  active: boolean;
  slideIdx: number;
  pendingAnimIds: number[];
  revealedAnimIds: number[];
  animTrigger: number;
  slideAnimKey: number;
}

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
  p >= 90 ? '#107c41' : p >= 70 ? '#2b79d6' : p >= 50 ? '#b7791f' : '#d13438';

const fmtSec = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function ShapeSvg({ el }: { el: PpElement }) {
  const fill = el.fill || PP_ACCENT;
  const stroke = el.stroke || PP_STROKE;
  const sw = el.sw ?? 2;
  const k = el.kind || 'rect';
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      fill={fill}
      stroke={stroke}
      strokeWidth={sw}
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      {k === 'rect' && <rect width="100" height="100" vectorEffect="non-scaling-stroke" />}
      {k === 'round' && (
        <rect width="100" height="100" rx="14" vectorEffect="non-scaling-stroke" />
      )}
      {k === 'ellipse' && (
        <ellipse cx="50" cy="50" rx="50" ry="50" vectorEffect="non-scaling-stroke" />
      )}
      {k === 'tri' && <polygon points="50,0 100,100 0,100" vectorEffect="non-scaling-stroke" />}
      {k === 'diamond' && (
        <polygon points="50,0 100,50 50,100 0,50" vectorEffect="non-scaling-stroke" />
      )}
      {k === 'star' && (
        <polygon
          points="50,2 61,36 97,36 68,57 79,92 50,71 21,92 32,57 3,36 39,36"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {k === 'arrow' && (
        <polygon
          points="0,30 60,30 60,5 100,50 60,95 60,70 0,70"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {k === 'line' && (
        <line x1="0" y1="50" x2="100" y2="50" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

function SlideThumbnail({
  slide,
  widthPx,
  slideWidth,
}: {
  slide: PpSlide;
  widthPx: number;
  slideWidth: number;
}) {
  const k = widthPx / slideWidth;
  return (
    <div
      className="relative shrink-0 overflow-hidden border border-slate-300 bg-white dark:border-slate-600"
      style={{ width: `${widthPx}px`, height: `${Math.round(PP_HEIGHT * k)}px`, direction: 'ltr' }}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden"
        style={{
          width: `${slideWidth}px`,
          height: `${PP_HEIGHT}px`,
          background: slide.bg,
          transform: `scale(${k})`,
        }}
      >
        {slide.els.map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.w,
              height: el.h,
            }}
          >
            {el.t === 'shape' && <ShapeSvg el={el} />}
            {el.t === 'img' && el.src && (
              <img src={el.src} alt="" className="h-full w-full object-fill" />
            )}
            {el.t !== 'img' && (
              <div
                dir="rtl"
                className={
                  el.t === 'shape'
                    ? 'relative flex h-full w-full items-center justify-center overflow-hidden p-1 text-center'
                    : 'h-full w-full overflow-hidden p-1'
                }
                style={{
                  fontSize: `${el.fs}px`,
                  color: el.c,
                  textAlign: el.al,
                  fontWeight: el.b ? 700 : 400,
                  fontStyle: el.i ? 'italic' : 'normal',
                  textDecoration: [el.u ? 'underline' : '', el.s ? 'line-through' : '']
                    .filter(Boolean)
                    .join(' '),
                  fontFamily: `'${el.ff}', sans-serif`,
                }}
                dangerouslySetInnerHTML={{ __html: el.html }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface CanvasElementProps {
  el: PpElement;
  selected: boolean;
  scale: number;
  onSelect: () => void;
  onDragCommit: (id: number, patch: Partial<PpElement>, snap: boolean) => void;
  onHtmlChange: (id: number, html: string) => void;
  onStartDragSnapshot: () => void;
}

function CanvasElement({
  el,
  selected,
  scale,
  onSelect,
  onDragCommit,
  onHtmlChange,
  onStartDragSnapshot,
}: CanvasElementProps) {
  const txRef = useRef<HTMLDivElement | null>(null);
  const elBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = txRef.current;
    if (!node) return;
    if (document.activeElement === node) return;
    if (node.innerHTML !== el.html) {
      node.innerHTML = el.html;
    }
  }, [el.html, el.id]);

  const startPointerDrag = (mode: 'mv' | 'rs', e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    onStartDragSnapshot();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = el.x;
    const oy = el.y;
    const ow = el.w;
    const oh = el.h;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / scale;
      const dy = (ev.clientY - sy) / scale;
      if (mode === 'mv') {
        onDragCommit(el.id, { x: Math.round(ox + dx), y: Math.round(oy + dy) }, false);
      } else {
        onDragCommit(
          el.id,
          { w: Math.max(30, Math.round(ow + dx)), h: Math.max(20, Math.round(oh + dy)) },
          false,
        );
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      ref={elBoxRef}
      data-pp-el={el.id}
      onPointerDown={(e) => {
        onSelect();
        const target = e.target as HTMLElement;
        if (target.closest('[data-pp-handle]')) return;
        if (el.t === 'img' || (el.t === 'shape' && !target.closest('[data-pp-tx]'))) {
          startPointerDrag('mv', e);
        }
      }}
      style={{
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.w}px`,
        height: `${el.h}px`,
      }}
      className={`group absolute select-none ${
        selected
          ? 'ring-2 ring-[#c43e1c]'
          : 'hover:ring-1 hover:ring-slate-400'
      }`}
    >
      {el.t === 'shape' && <ShapeSvg el={el} />}
      {el.t === 'img' && el.src && (
        <img
          src={el.src}
          alt=""
          draggable={false}
          className="pointer-events-none block h-full w-full object-fill"
        />
      )}

      {el.t !== 'img' && (
        <div
          className={
            el.t === 'shape'
              ? 'relative flex h-full w-full items-center justify-center overflow-hidden p-1.5'
              : 'h-full w-full overflow-visible'
          }
        >
          <div
            ref={txRef}
            data-pp-tx={el.id}
            contentEditable
            suppressContentEditableWarning
            dir="rtl"
            onFocus={() => {
              const node = txRef.current;
              if (!node || !el.ph) return;
              if (plainPpText(node.innerHTML) === el.ph) {
                node.innerHTML = '';
              }
            }}
            onBlur={() => {
              const node = txRef.current;
              if (!node) return;
              if (el.ph && plainPpText(node.innerHTML) === '') {
                node.innerHTML = el.ph;
              }
              onHtmlChange(el.id, node.innerHTML);
            }}
            onInput={() => {
              const node = txRef.current;
              if (!node) return;
              onHtmlChange(el.id, node.innerHTML);
            }}
            style={{
              fontSize: `${el.fs}px`,
              color: el.c,
              textAlign: el.al,
              fontWeight: el.b ? 700 : 400,
              fontStyle: el.i ? 'italic' : 'normal',
              textDecoration: [el.u ? 'underline' : '', el.s ? 'line-through' : '']
                .filter(Boolean)
                .join(' '),
              fontFamily: `'${el.ff}', sans-serif`,
            }}
            className="w-full break-words px-2 py-1 outline-none select-text [&_ol]:my-0 [&_ol]:list-decimal [&_ol]:pr-7 [&_ol]:text-right [&_ul]:my-0 [&_ul]:list-disc [&_ul]:pr-7 [&_ul]:text-right"
          />
        </div>
      )}

      {selected && (
        <>
          <div
            data-pp-handle="mv"
            onPointerDown={(e) => startPointerDrag('mv', e)}
            title="اسحب لتحريك العنصر"
            className="absolute -top-2 -left-2 z-10 h-3.5 w-3.5 cursor-move rounded-full border-2 border-[#c43e1c] bg-white shadow"
          />
          <div
            data-pp-handle="rs"
            onPointerDown={(e) => startPointerDrag('rs', e)}
            title="اسحب لتغيير الحجم"
            className="absolute -right-2 -bottom-2 z-10 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border-2 border-[#c43e1c] bg-white shadow"
          />
        </>
      )}
    </div>
  );
}

export function PowerPointApp({
  studentName,
  onStudentNameChange,
  dark,
  onToggleDark,
  onGoHome,
  onProgressChange,
  openExamCatalogOnMount,
}: PowerPointAppProps) {
  const uidRef = useRef<number>(100);
  const nextId = useCallback(() => uidRef.current++, []);

  const [deck, setDeck] = useState<PpDeck>(() => {
    const saved = LS_JSON.get<PpDeck | null>('pp2_doc', null);
    if (saved && Array.isArray(saved.slides) && saved.slides.length > 0) {
      const maxId = Math.max(1, ...saved.slides.flatMap((s) => s.els.map((e) => e.id)));
      uidRef.current = maxId + 1;
      return saved;
    }
    return createPpDeck(['title'], () => uidRef.current++);
  });

  const [curIdx, setCurIdx] = useState(0);
  const [selElId, setSelElId] = useState<number | null>(null);
  const [hist, setHist] = useState<PpDeck[]>([]);
  const [redo, setRedo] = useState<PpDeck[]>([]);
  const [clip, setClip] = useState<PpElement | null>(null);
  const [flags, setFlags] = useState<PpFlags>({});

  const [activeTab, setActiveTab] = useState<PpTabId>(openExamCatalogOnMount ? 'ex' : 'home');
  const [viewMode, setViewMode] = useState<'normal' | 'sorter'>('normal');
  const [showNotes, setShowNotes] = useState(true);
  const [userZoom, setUserZoom] = useState(100);
  const [baseScale, setBaseScale] = useState(0.75);

  const [popup, setPopup] = useState<PpPopupType>(null);
  const [tableHover, setTableHover] = useState({ r: 0, c: 0 });
  const [modal, setModal] = useState<PpModalType>(
    openExamCatalogOnMount ? { type: 'catalog' } : null,
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | undefined>(undefined);

  // Exam states
  const [examConfig, setExamConfig] = useState<PpExamConfig>(() => {
    const saved = LS_JSON.get<Partial<PpExamConfig>>('pp2_cfg', {});
    return {
      name: studentName || saved.name || '',
      min: Number(saved.min) || 0,
    };
  });

  useEffect(() => {
    setExamConfig((prev) => {
      if (prev.name === studentName) return prev;
      const next = { ...prev, name: studentName };
      LS_JSON.set('pp2_cfg', next);
      return next;
    });
  }, [studentName]);

  const [cfgDraft, setCfgDraft] = useState<PpExamConfig>(examConfig);
  const [progress, setProgress] = useState<Record<string, Record<string, number>>>(() =>
    LS_JSON.get('pp2_prog', {}),
  );
  const [history, setHistory] = useState<PpHistoryItem[]>(() =>
    LS_JSON.get('pp2_hist', []),
  );
  const [examRun, setExamRun] = useState<PpExamRun>({
    active: false,
    exam: null,
    idx: 0,
    mode: 'single',
    scores: [],
    submitted: false,
    t0: 0,
    elapsedSec: 0,
  });
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [examPanelCollapsed, setExamPanelCollapsed] = useState(false);

  // Slideshow state
  const [slideshow, setSlideshow] = useState<SlideshowState>({
    active: false,
    slideIdx: 0,
    pendingAnimIds: [],
    revealedAnimIds: [],
    animTrigger: 0,
    slideAnimKey: 0,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const openFileRef = useRef<HTMLInputElement | null>(null);
  const imgFileRef = useRef<HTMLInputElement | null>(null);

  const slideW = deck.size === '4:3' ? 720 : 960;
  const curSlide = deck.slides[curIdx] || deck.slides[0];
  const selEl = curSlide?.els.find((e) => e.id === selElId) || null;
  const scale = baseScale * (userZoom / 100);

  const toast = useCallback((msg: string, ms = 2400) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), ms);
  }, []);

  // Auto-save deck when not in exam mode
  useEffect(() => {
    if (!examRun.active) {
      LS_JSON.set('pp2_doc', deck);
    }
  }, [deck, examRun.active]);

  // Fit stage resize observer
  useEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const recalc = () => {
      const b = Math.max(
        0.15,
        Math.min((st.clientWidth - 28) / slideW, (st.clientHeight - 28) / PP_HEIGHT),
      );
      setBaseScale(b);
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(st);
    window.addEventListener('resize', recalc);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, [slideW, showNotes, examRun.active]);

  const pushSnapshot = useCallback(() => {
    setHist((h) => [...h.slice(-29), structuredClone(deck)]);
    setRedo([]);
  }, [deck]);

  const mutateDeck = useCallback(
    (fn: (d: PpDeck) => PpDeck, recordSnap = true) => {
      setDeck((prev) => {
        if (recordSnap) {
          setHist((h) => [...h.slice(-29), structuredClone(prev)]);
          setRedo([]);
        }
        return fn(structuredClone(prev));
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    if (!hist.length) return;
    setRedo((r) => [...r, structuredClone(deck)]);
    const prev = hist[hist.length - 1];
    setHist((h) => h.slice(0, -1));
    setDeck(prev);
    setCurIdx((c) => Math.min(c, prev.slides.length - 1));
    setSelElId(null);
  }, [deck, hist]);

  const handleRedo = useCallback(() => {
    if (!redo.length) return;
    setHist((h) => [...h, structuredClone(deck)]);
    const next = redo[redo.length - 1];
    setRedo((r) => r.slice(0, -1));
    setDeck(next);
    setCurIdx((c) => Math.min(c, next.slides.length - 1));
    setSelElId(null);
  }, [deck, redo]);

  const applyInlineOrEl = useCallback(
    (cmd: string, val: string | undefined, elProp: keyof PpElement, elVal: unknown) => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount && !sel.isCollapsed && sel.anchorNode) {
        const node = (
          sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement
        ) as HTMLElement | null;
        const tx = node?.closest<HTMLElement>('[data-pp-tx]');
        if (tx && stageRef.current?.contains(tx)) {
          const eid = Number(tx.getAttribute('data-pp-tx'));
          pushSnapshot();
          try {
            document.execCommand('styleWithCSS', false, 'true');
            document.execCommand(cmd, false, val);
          } catch {
            // ignore
          }
          const updatedHtml = tx.innerHTML;
          mutateDeck((d) => {
            const target = d.slides[curIdx]?.els.find((x) => x.id === eid);
            if (target) target.html = updatedHtml;
            return d;
          }, false);
          return;
        }
      }

      if (!selEl || selEl.t === 'img' || selEl.t === 'table') {
        toast('حدد مربع نص أو شكلاً أولاً');
        return;
      }
      mutateDeck((d) => {
        const target = d.slides[curIdx]?.els.find((x) => x.id === selEl.id);
        if (target) (target as unknown as Record<string, unknown>)[elProp] = elVal;
        return d;
      });
    },
    [curIdx, mutateDeck, pushSnapshot, selEl, toast],
  );

  const execListCmd = useCallback(
    (cmd: 'insertUnorderedList' | 'insertOrderedList') => {
      const sel = window.getSelection();
      const node = (
        sel?.anchorNode?.nodeType === 1 ? sel.anchorNode : sel?.anchorNode?.parentElement
      ) as HTMLElement | null;
      const tx = node?.closest<HTMLElement>('[data-pp-tx]');
      if (!tx || !stageRef.current?.contains(tx)) {
        toast('انقر داخل مربع النص أولاً');
        return;
      }
      const eid = Number(tx.getAttribute('data-pp-tx'));
      pushSnapshot();
      try {
        document.execCommand(cmd, false);
      } catch {
        // ignore
      }
      const updatedHtml = tx.innerHTML;
      mutateDeck((d) => {
        const target = d.slides[curIdx]?.els.find((x) => x.id === eid);
        if (target) target.html = updatedHtml;
        return d;
      }, false);
    },
    [curIdx, mutateDeck, pushSnapshot, toast],
  );

  const addElement = useCallback(
    (el: PpElement) => {
      mutateDeck((d) => {
        d.slides[curIdx].els.push(el);
        return d;
      });
      setSelElId(el.id);
    },
    [curIdx, mutateDeck],
  );

  const addShape = useCallback(
    (kind: PpShapeKind) => {
      addElement(
        mkPpElement(nextId, 'shape', {
          kind,
          x: (slideW - 200) / 2,
          y: 200,
          w: kind === 'line' ? 240 : 200,
          h: kind === 'line' ? 10 : 140,
          fill: PP_ACCENT,
          stroke: PP_STROKE,
          sw: 2,
          c: '#ffffff',
          al: 'center',
        }),
      );
    },
    [addElement, nextId, slideW],
  );

  const startSlideshow = useCallback(
    (fromIdx: number) => {
      const s = deck.slides[fromIdx];
      if (!s) return;
      setFlags((f) => ({ ...f, played: true }));
      const pend = s.els.filter((e) => e.anim && e.anim !== 'none').map((e) => e.id);
      setSlideshow({
        active: true,
        slideIdx: fromIdx,
        pendingAnimIds: pend,
        revealedAnimIds: [],
        animTrigger: 0,
        slideAnimKey: 1,
      });
    },
    [deck.slides],
  );

  const advanceSlideshow = useCallback(() => {
    setSlideshow((prev) => {
      if (!prev.active) return prev;
      if (prev.pendingAnimIds.length > 0) {
        const [nextIdAnim, ...rest] = prev.pendingAnimIds;
        return {
          ...prev,
          pendingAnimIds: rest,
          revealedAnimIds: [...prev.revealedAnimIds, nextIdAnim],
          animTrigger: prev.animTrigger + 1,
        };
      }
      if (prev.slideIdx < deck.slides.length - 1) {
        const ni = prev.slideIdx + 1;
        const ns = deck.slides[ni];
        return {
          active: true,
          slideIdx: ni,
          pendingAnimIds: ns.els.filter((e) => e.anim && e.anim !== 'none').map((e) => e.id),
          revealedAnimIds: [],
          animTrigger: 0,
          slideAnimKey: prev.slideAnimKey + 1,
        };
      }
      return { ...prev, active: false };
    });
  }, [deck.slides]);

  const prevSlideshowSlide = useCallback(() => {
    setSlideshow((prev) => {
      if (!prev.active || prev.slideIdx <= 0) return prev;
      const ni = prev.slideIdx - 1;
      const ns = deck.slides[ni];
      return {
        active: true,
        slideIdx: ni,
        pendingAnimIds: ns.els.filter((e) => e.anim && e.anim !== 'none').map((e) => e.id),
        revealedAnimIds: [],
        animTrigger: 0,
        slideAnimKey: prev.slideAnimKey + 1,
      };
    });
  }, [deck.slides]);

  // Export & Open
  const saveJsonDeck = useCallback(() => {
    const blob = new Blob([JSON.stringify(deck)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'presentation.json';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast('تم حفظ العرض التقديمي (presentation.json)');
  }, [deck, toast]);

  // Keyboard shortcuts & Slideshow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (slideshow.active) {
        if (e.key === 'Escape') {
          setSlideshow((s) => ({ ...s, active: false }));
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          advanceSlideshow();
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          prevSlideshowSlide();
          return;
        }
        return;
      }

      if (e.key === 'Escape') {
        setPopup(null);
        setModal(null);
        return;
      }
      if (e.key === 'F5') {
        e.preventDefault();
        startSlideshow(0);
        return;
      }
      if (modal) return;
      const t = e.target as HTMLElement | null;
      const isEd = Boolean(
        t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'),
      );
      if ((e.ctrlKey || e.metaKey) && !isEd) {
        const k = e.key.toLowerCase();
        if (k === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (k === 'y') {
          e.preventDefault();
          handleRedo();
        } else if (k === 'c' && selEl) {
          e.preventDefault();
          setClip(structuredClone(selEl));
          toast('تم نسخ العنصر');
        } else if (k === 'x' && selEl) {
          e.preventDefault();
          setClip(structuredClone(selEl));
          mutateDeck((d) => {
            d.slides[curIdx].els = d.slides[curIdx].els.filter((x) => x.id !== selEl.id);
            return d;
          });
          setSelElId(null);
        } else if (k === 'v' && clip) {
          e.preventDefault();
          const clone = structuredClone(clip);
          clone.id = nextId();
          clone.x += 20;
          clone.y += 20;
          addElement(clone);
        } else if (k === 's') {
          e.preventDefault();
          saveJsonDeck();
        }
      }
      if (e.key === 'Delete' && selElId != null && !isEd) {
        mutateDeck((d) => {
          d.slides[curIdx].els = d.slides[curIdx].els.filter((x) => x.id !== selElId);
          return d;
        });
        setSelElId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    addElement,
    advanceSlideshow,
    clip,
    curIdx,
    handleRedo,
    handleUndo,
    modal,
    mutateDeck,
    nextId,
    prevSlideshowSlide,
    saveJsonDeck,
    selEl,
    selElId,
    slideshow.active,
    startSlideshow,
    toast,
  ]);

  // Close popups on outside click
  useEffect(() => {
    if (!popup) return;
    const close = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('[data-pp-pop]') || t?.closest('[data-pp-trigger]')) return;
      setPopup(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [popup]);

  const togglePopup = (type: NonNullable<PpPopupType>['type'], btn: HTMLElement) => {
    const rect = btn.getBoundingClientRect();
    setPopup((prev) => (prev && prev.type === type ? null : ({ type, rect } as PpPopupType)));
  };

  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  // Exam Engine
  const liveEval = useMemo(() => {
    if (!examRun.active || !examRun.exam) {
      return { score: 0, passed: [] as boolean[] };
    }
    const task = examRun.exam.tasks[examRun.idx];
    let score = 0;
    const passed = task.crit.map((cr) => {
      let ok = false;
      try {
        ok = Boolean(cr.k(deck, flags));
      } catch {
        ok = false;
      }
      if (ok) score += cr.p;
      return ok;
    });
    return { score, passed };
  }, [deck, examRun.active, examRun.exam, examRun.idx, flags]);

  const loadExamTask = useCallback(
    (exam: PpExam, idx: number, mode: 'single' | 'full', prevScores: number[]) => {
      const task = exam.tasks[idx];
      const freshDeck = createPpDeck(task.start, nextId);
      setDeck(freshDeck);
      setCurIdx(0);
      setSelElId(null);
      setFlags({});
      setHist([]);
      setRedo([]);
      setViewMode('normal');
      setOpenHints({});
      setExamPanelCollapsed(false);
      setExamRun({
        active: true,
        exam,
        idx,
        mode,
        scores: prevScores,
        submitted: false,
        t0: Date.now(),
        elapsedSec: 0,
      });
      setActiveTab('home');
    },
    [nextId],
  );

  const startExam = useCallback(
    (eid: string, idx: number, mode: 'single' | 'full') => {
      const ex = PP_EXAMS.find((e) => e.id === eid);
      if (!ex) return;
      if (!examConfig.name.trim()) {
        setCfgDraft(examConfig);
        setModal({
          type: 'settings',
          onSaved: () => startExam(eid, idx, mode),
        });
        return;
      }
      if (examRun.active && !examRun.submitted) {
        setModal({
          type: 'confirm',
          title: 'توجد مهمة جارية. هل تريد إلغاءها وبدء المهمة الجديدة؟',
          onConfirm: () => {
            setModal(null);
            loadExamTask(ex, idx, mode, []);
          },
        });
        return;
      }
      setModal(null);
      loadExamTask(ex, idx, mode, []);
    },
    [examConfig, examRun.active, examRun.submitted, loadExamTask],
  );

  const endExamRun = useCallback(() => {
    setExamRun({
      active: false,
      exam: null,
      idx: 0,
      mode: 'single',
      scores: [],
      submitted: false,
      t0: 0,
      elapsedSec: 0,
    });
    const saved = LS_JSON.get<PpDeck | null>('pp2_doc', null);
    setDeck(
      saved && Array.isArray(saved.slides) && saved.slides.length > 0
        ? saved
        : createPpDeck(['title'], nextId),
    );
    setCurIdx(0);
    setSelElId(null);
    setFlags({});
    setHist([]);
    setRedo([]);
  }, [nextId]);

  const submitExamRef = useRef<(force: boolean) => void>(() => {});
  submitExamRef.current = (force: boolean) => {
    if (!examRun.active || !examRun.exam) {
      toast('لا توجد مهمة جارية — اختر مهمة من الاختبارات');
      return;
    }
    const exam = examRun.exam;
    if (examRun.submitted) {
      setModal({
        type: 'taskResult',
        exam,
        taskIdx: examRun.idx,
        mode: examRun.mode,
        score: examRun.scores[examRun.idx] ?? liveEval.score,
        passed: liveEval.passed,
        usedSec: examRun.elapsedSec,
        scores: examRun.scores,
      });
      return;
    }

    const doSubmit = () => {
      const task = exam.tasks[examRun.idx];
      const usedSec = Math.round((Date.now() - examRun.t0) / 1000);
      const { score, passed } = liveEval;
      const nextScores = [...examRun.scores];
      nextScores[examRun.idx] = score;

      setExamRun((prev) => ({
        ...prev,
        submitted: true,
        elapsedSec: usedSec,
        scores: nextScores,
      }));

      setProgress((prev) => {
        const ep = { ...(prev[exam.id] || {}) };
        ep[task.id] = Math.max(score, ep[task.id] || 0);
        const next = { ...prev, [exam.id]: ep };
        LS_JSON.set('pp2_prog', next);
        return next;
      });

      const entry: PpHistoryItem = {
        name: examConfig.name,
        exam: exam.title,
        task: task.title,
        score,
        date: Date.now(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 80);
        LS_JSON.set('pp2_hist', next);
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

  const examStats = (ex: PpExam) => {
    const p = progress[ex.id] || {};
    let sum = 0;
    let done = 0;
    ex.tasks.forEach((t) => {
      if (p[t.id] != null) {
        sum += p[t.id];
        done++;
      }
    });
    return { done, n: ex.tasks.length, s: Math.round(sum / ex.tasks.length) };
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-200 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="safe-top-header flex min-h-11 shrink-0 items-center justify-between gap-1.5 bg-[#c43e1c] text-white select-none dark:bg-[#992d12]">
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
            onClick={() => setModal({ type: 'file' })}
            title="قائمة ملف"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="mx-1 hidden h-6 w-6 items-center justify-center rounded bg-white font-serif text-xs font-extrabold text-[#c43e1c] sm:flex">
            P
          </span>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={handleUndo}
            disabled={!hist.length}
            title="تراجع (Ctrl+Z)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15 disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={handleRedo}
            disabled={!redo.length}
            title="إعادة (Ctrl+Y)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15 disabled:opacity-40"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={saveJsonDeck}
            title="حفظ (Ctrl+S)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <Save className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => startSlideshow(0)}
            title="بدء العرض (F5)"
            className="flex h-8 w-8 items-center justify-center rounded hover:bg-white/15"
          >
            <MonitorPlay className="h-4 w-4" />
          </button>
        </div>

        <div className="min-w-0 truncate text-xs font-semibold sm:text-[13px]">
          {examRun.active ? 'وضع الاختبار العملي' : 'عرض تقديمي1'} · {curIdx + 1}/{deck.slides.length}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setModal({ type: 'templates' })}
            className="hidden h-7 items-center gap-1.5 rounded bg-white/15 px-2.5 text-xs font-medium whitespace-nowrap hover:bg-white/25 md:inline-flex"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>قوالب جاهزة</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ex');
              if (!examRun.active) setModal({ type: 'catalog' });
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded bg-[#107c41] px-2.5 text-xs font-semibold whitespace-nowrap hover:bg-[#0d6a37]"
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
      <nav className="flex h-8 shrink-0 items-end gap-0.5 overflow-x-auto bg-[#a5330f] px-2 text-xs text-white select-none dark:bg-[#7b2309]">
        <button
          type="button"
          onClick={() => setModal({ type: 'file' })}
          className="ml-1 rounded-t bg-[#7b2309] px-3.5 py-1.5 font-semibold whitespace-nowrap hover:bg-[#5e1a06]"
        >
          ملف
        </button>
        {(
          [
            ['home', 'الصفحة الرئيسية'],
            ['ins', 'إدراج'],
            ['des', 'تصميم'],
            ['tra', 'انتقالات'],
            ['ani', 'حركات'],
            ['sho', 'عرض الشرائح'],
            ['vw', 'عرض'],
          ] as [PpTabId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onMouseDown={keepFocus}
            onClick={() => setActiveTab(id)}
            className={`rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
              activeTab === id
                ? 'bg-slate-50 font-bold text-[#c43e1c] dark:bg-slate-900 dark:text-orange-400'
                : 'hover:bg-white/15'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => {
            setActiveTab('ex');
            if (!examRun.active) setModal({ type: 'catalog' });
          }}
          className={`inline-flex items-center gap-1 rounded-t px-3.5 py-1.5 whitespace-nowrap transition-colors ${
            activeTab === 'ex'
              ? 'bg-slate-50 font-bold text-[#107c41] dark:bg-slate-900 dark:text-emerald-400'
              : 'bg-[#107c41] hover:bg-[#0d6a37]'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>الاختبار العملي</span>
        </button>
      </nav>

      {/* Ribbon Toolbar */}
      <div className="xl-ribbon-scroll flex min-h-[82px] shrink-0 items-stretch overflow-x-auto border-b border-slate-300 bg-slate-50 px-1.5 py-1 select-none dark:border-slate-700 dark:bg-slate-900">
        {activeTab === 'home' && (
          <div className="flex items-stretch gap-1">
            {/* Clipboard */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    if (!clip) {
                      toast('لا يوجد عنصر للصق');
                      return;
                    }
                    const clone = structuredClone(clip);
                    clone.id = nextId();
                    clone.x += 20;
                    clone.y += 20;
                    addElement(clone);
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2 text-[11px] hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <ClipboardPaste className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>لصق</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      if (!selEl) return;
                      setClip(structuredClone(selEl));
                      mutateDeck((d) => {
                        d.slides[curIdx].els = d.slides[curIdx].els.filter((x) => x.id !== selEl.id);
                        return d;
                      });
                      setSelElId(null);
                    }}
                    className="flex items-center gap-1 rounded px-2 py-1 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>قص</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      if (!selEl) return;
                      setClip(structuredClone(selEl));
                      toast('تم نسخ العنصر');
                    }}
                    className="flex items-center gap-1 rounded px-2 py-1 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>نسخ</span>
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الحافظة</span>
            </div>

            {/* Slides */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('newSlide', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Presentation className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>شريحة جديدة ▾</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    data-pp-trigger
                    onClick={(e) => togglePopup('layout', e.currentTarget)}
                    className="rounded px-2 py-0.5 text-right text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    ▦ تخطيط ▾
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      mutateDeck((d) => {
                        const clone = structuredClone(d.slides[curIdx]);
                        clone.els.forEach((el) => {
                          el.id = nextId();
                        });
                        d.slides.splice(curIdx + 1, 0, clone);
                        return d;
                      });
                      setCurIdx((i) => i + 1);
                      setSelElId(null);
                    }}
                    className="rounded px-2 py-0.5 text-right text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    ⧉ تكرار
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (deck.slides.length < 2) {
                        toast('لا يمكن حذف الشريحة الوحيدة');
                        return;
                      }
                      mutateDeck((d) => {
                        d.slides.splice(curIdx, 1);
                        return d;
                      });
                      setCurIdx((i) => Math.max(0, i - 1));
                      setSelElId(null);
                    }}
                    className="rounded px-2 py-0.5 text-right text-[11px] text-red-600 whitespace-nowrap hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    🗑 حذف
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الشرائح</span>
            </div>

            {/* Font */}
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 flex-col justify-center gap-1">
                <div className="flex items-center gap-1">
                  <select
                    value={selEl?.ff || 'IBM Plex Sans Arabic'}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!selEl || selEl.t === 'img' || selEl.t === 'table') {
                        toast('حدد مربع نص أو شكلاً أولاً');
                        return;
                      }
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.ff = v;
                        return d;
                      });
                    }}
                    className="h-6 w-32 rounded border border-slate-300 bg-white px-1 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {PP_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selEl?.fs || 24}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!selEl || selEl.t === 'img' || selEl.t === 'table') {
                        toast('حدد مربع نص أو شكلاً أولاً');
                        return;
                      }
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.fs = v;
                        return d;
                      });
                    }}
                    className="font-mono-num h-6 w-14 rounded border border-slate-300 bg-white px-1 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {PP_FONT_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      if (!selEl || (selEl.t !== 'text' && selEl.t !== 'shape')) {
                        toast('حدد مربع نص');
                        return;
                      }
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.fs = Math.min(120, x.fs + 4);
                        return d;
                      });
                    }}
                    title="تكبير الخط"
                    className="h-6 rounded px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    A▲
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      if (!selEl || (selEl.t !== 'text' && selEl.t !== 'shape')) {
                        toast('حدد مربع نص');
                        return;
                      }
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.fs = Math.max(8, x.fs - 4);
                        return d;
                      });
                    }}
                    title="تصغير الخط"
                    className="h-6 rounded px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    A▼
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => {
                      if (!selEl || selEl.t !== 'text') return;
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) {
                          x.b = x.i = x.u = x.s = 0;
                          x.c = '#222222';
                          x.html = x.html.replace(
                            /<\/?(b|i|u|strike|font|span|strong|em)[^>]*>/gi,
                            '',
                          );
                        }
                        return d;
                      });
                    }}
                    title="مسح التنسيق"
                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyInlineOrEl('bold', undefined, 'b', selEl?.b ? 0 : 1)
                    }
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      selEl?.b
                        ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                    title="غامق"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyInlineOrEl('italic', undefined, 'i', selEl?.i ? 0 : 1)
                    }
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      selEl?.i
                        ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                    title="مائل"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyInlineOrEl('underline', undefined, 'u', selEl?.u ? 0 : 1)
                    }
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      selEl?.u
                        ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                    title="تسطير"
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      applyInlineOrEl('strikeThrough', undefined, 's', selEl?.s ? 0 : 1)
                    }
                    className={`flex h-6 w-7 items-center justify-center rounded ${
                      selEl?.s
                        ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200'
                        : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                    title="يتوسطه خط"
                  >
                    <Strikethrough className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    data-pp-trigger
                    onMouseDown={keepFocus}
                    onClick={(e) => togglePopup('fontColor', e.currentTarget)}
                    title="لون الخط"
                    className="flex h-6 items-center justify-center rounded px-2 font-extrabold text-red-600 hover:bg-slate-200 dark:text-red-400 dark:hover:bg-slate-800"
                  >
                    A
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
                    onClick={() => execListCmd('insertUnorderedList')}
                    title="تعداد نقطي"
                    className="flex h-6 w-7 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => execListCmd('insertOrderedList')}
                    title="تعداد رقمي"
                    className="flex h-6 w-7 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-0.5">
                  {(
                    [
                      ['right', AlignRight, 'يمين'],
                      ['center', AlignCenter, 'وسط'],
                      ['left', AlignLeft, 'يسار'],
                      ['justify', AlignJustify, 'ضبط'],
                    ] as const
                  ).map(([al, Icon, title]) => (
                    <button
                      key={al}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => {
                        if (!selEl || selEl.t === 'img' || selEl.t === 'table') {
                          toast('حدد مربع نص أو شكلاً أولاً');
                          return;
                        }
                        mutateDeck((d) => {
                          const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                          if (x) x.al = al;
                          return d;
                        });
                      }}
                      title={title}
                      className={`flex h-6 w-7 items-center justify-center rounded ${
                        selEl?.al === al
                          ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/50 dark:text-orange-200'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الفقرة</span>
            </div>

            {/* Drawing */}
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <div className="grid grid-cols-4 gap-0.5">
                  {(
                    [
                      ['rect', '▭'],
                      ['round', '▢'],
                      ['ellipse', '⬭'],
                      ['tri', '△'],
                      ['diamond', '◇'],
                      ['star', '★'],
                      ['arrow', '➜'],
                      ['line', '╱'],
                    ] as [PpShapeKind, string][]
                  ).map(([kind, sym]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => addShape(kind)}
                      title={PP_SHAPE_NAMES[kind]}
                      className="flex h-6 w-6 items-center justify-center rounded text-xs hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('arrange', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Layers className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>ترتيب ▾</span>
                </button>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    data-pp-trigger
                    onClick={(e) => {
                      if (!selEl || selEl.t !== 'shape') {
                        toast('حدد شكلاً أولاً');
                        return;
                      }
                      togglePopup('fill', e.currentTarget);
                    }}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <PaintBucket className="h-3.5 w-3.5" />
                    <span>تعبئة</span>
                  </button>
                  <button
                    type="button"
                    data-pp-trigger
                    onClick={(e) => {
                      if (!selEl || selEl.t !== 'shape') {
                        toast('حدد شكلاً أولاً');
                        return;
                      }
                      togglePopup('outline', e.currentTarget);
                    }}
                    className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                  >
                    <span>▢ مخطط</span>
                  </button>
                </div>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الرسم</span>
            </div>
          </div>
        )}

        {activeTab === 'ins' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('newSlide', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Presentation className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>شريحة جديدة</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">شرائح</span>
            </div>
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => {
                    setTableHover({ r: 0, c: 0 });
                    togglePopup('table', e.currentTarget);
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Table2 className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>جدول ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">جداول</span>
            </div>
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('pic', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <ImageIcon className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>صورة ▾</span>
                </button>
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('shape', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Shapes className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>أشكال ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">صور ورسوم</span>
            </div>
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    addElement(
                      mkPpElement(nextId, 'text', {
                        x: (slideW - 300) / 2,
                        y: 230,
                        w: 300,
                        h: 60,
                        html: 'نص جديد',
                      }),
                    )
                  }
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Type className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>مربع نص</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addElement(
                      mkPpElement(nextId, 'text', {
                        x: 60,
                        y: 470,
                        w: 320,
                        h: 44,
                        fs: 18,
                        html: new Date().toLocaleDateString('ar-IQ', { dateStyle: 'full' }),
                      }),
                    )
                  }
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Calendar className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>التاريخ</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">نص</span>
            </div>
          </div>
        )}

        {activeTab === 'des' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('theme', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Palette className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>السمات ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">السمات</span>
            </div>
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('size', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="font-mono-num text-xs font-bold text-[#c43e1c] dark:text-orange-400">
                    {deck.size}
                  </span>
                  <span>حجم الشريحة ▾</span>
                </button>
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('bg', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <PaintBucket className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>تنسيق الخلفية</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">تخصيص</span>
            </div>
          </div>
        )}

        {activeTab === 'tra' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => togglePopup('trans', e.currentTarget)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>الانتقال إلى الشريحة ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الانتقال</span>
            </div>
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  onClick={() => {
                    const tr = curSlide.trans;
                    if (tr === 'none') {
                      toast('اختر انتقالاً للشريحة الحالية أولاً');
                      return;
                    }
                    mutateDeck((d) => {
                      d.slides.forEach((s) => {
                        s.trans = tr;
                      });
                      return d;
                    });
                    toast('تم التطبيق على كل الشرائح');
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Copy className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>تطبيق على الكل</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">توقيت</span>
            </div>
          </div>
        )}

        {activeTab === 'ani' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center">
                <button
                  type="button"
                  data-pp-trigger
                  onClick={(e) => {
                    if (!selEl) {
                      toast('حدد عنصراً أولاً');
                      return;
                    }
                    togglePopup('anim', e.currentTarget);
                  }}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>إضافة حركة ▾</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">الحركة للعنصر</span>
            </div>
            <div className="flex items-center px-3 text-xs text-slate-600 dark:text-slate-300">
              حدد عنصراً ثم اختر حركة. تظهر العناصر المتحركة بالنقر أثناء عرض الشرائح.
            </div>
          </div>
        )}

        {activeTab === 'sho' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => startSlideshow(0)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Play className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>من البداية (F5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => startSlideshow(curIdx)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <MonitorPlay className="h-4 w-4 text-[#c43e1c] dark:text-orange-400" />
                  <span>من الشريحة الحالية</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">بدء عرض الشرائح</span>
            </div>
          </div>
        )}

        {activeTab === 'vw' && (
          <div className="flex items-stretch gap-1">
            <div className="flex flex-col border-l border-slate-300 px-2 dark:border-slate-700">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('normal')}
                  className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap ${
                    viewMode === 'normal'
                      ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-200'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Presentation className="h-4 w-4" />
                  <span>عادي</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('sorter');
                    setFlags((f) => ({ ...f, sorter: true }));
                  }}
                  className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap ${
                    viewMode === 'sorter'
                      ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-200'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>فارز الشرائح</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotes((n) => !n)}
                  className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded px-3 text-[11px] whitespace-nowrap ${
                    showNotes
                      ? 'bg-orange-100 text-orange-900 dark:bg-orange-900/40 dark:text-orange-200'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <StickyNote className="h-4 w-4" />
                  <span>الملاحظات</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">طرق العرض</span>
            </div>
            <div className="flex flex-col px-2">
              <div className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setUserZoom((z) => Math.min(200, z + 10))}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>تكبير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUserZoom((z) => Math.max(30, z - 10))}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Minus className="h-4 w-4" />
                  <span>تصغير</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUserZoom(100)}
                  className="flex h-12 flex-col items-center justify-center gap-0.5 rounded px-2.5 text-[11px] hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="font-mono-num text-xs font-bold">100%</span>
                  <span>ملاءمة</span>
                </button>
              </div>
              <span className="text-center text-[10px] text-slate-500 dark:text-slate-400">تكبير/تصغير</span>
            </div>
          </div>
        )}

        {activeTab === 'ex' && (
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
                  onClick={() => setModal({ type: 'history' })}
                  className="flex h-12 items-center gap-1.5 rounded px-3 text-xs whitespace-nowrap hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span>النتائج</span>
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
                <button
                  type="button"
                  onClick={() => submitExamRef.current(false)}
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

      {/* Main Workspace */}
      <main className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Slide Thumbnails */}
        <aside className="xl-scroll flex h-24 w-full shrink-0 flex-row items-center gap-2 overflow-x-auto border-b border-slate-300 bg-slate-100 p-2 md:h-auto md:w-48 md:flex-col md:items-stretch md:overflow-y-auto md:border-b-0 md:border-l dark:border-slate-700 dark:bg-slate-900">
          {deck.slides.map((sl, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setCurIdx(i);
                setSelElId(null);
              }}
              className={`flex shrink-0 items-start gap-1.5 rounded-lg p-1.5 text-right transition-colors ${
                i === curIdx
                  ? 'bg-orange-100 ring-2 ring-[#c43e1c] dark:bg-orange-950/50'
                  : 'hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span className="font-mono-num w-4 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {i + 1}
              </span>
              <SlideThumbnail slide={sl} widthPx={136} slideWidth={slideW} />
            </button>
          ))}
        </aside>

        {/* Center Stage + Notes */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              if (e.target === stageRef.current || e.target === e.currentTarget.firstChild) {
                setSelElId(null);
              }
            }}
            className="xl-scroll flex flex-1 overflow-auto bg-slate-300/75 p-4 dark:bg-slate-950"
          >
            <div
              className="relative m-auto shrink-0 shadow-xl ring-1 ring-black/15"
              style={{
                width: `${Math.round(slideW * scale)}px`,
                height: `${Math.round(PP_HEIGHT * scale)}px`,
              }}
            >
              <div
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) setSelElId(null);
                }}
                style={{
                  width: `${slideW}px`,
                  height: `${PP_HEIGHT}px`,
                  background: curSlide.bg,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  direction: 'ltr',
                }}
                className="absolute top-0 left-0 overflow-hidden"
              >
                {curSlide.els.map((el) => (
                  <CanvasElement
                    key={el.id}
                    el={el}
                    selected={el.id === selElId}
                    scale={scale}
                    onSelect={() => setSelElId(el.id)}
                    onStartDragSnapshot={pushSnapshot}
                    onDragCommit={(id, patch, snap) => {
                      mutateDeck((d) => {
                        const target = d.slides[curIdx]?.els.find((x) => x.id === id);
                        if (target) Object.assign(target, patch);
                        return d;
                      }, snap);
                    }}
                    onHtmlChange={(id, html) => {
                      mutateDeck((d) => {
                        const target = d.slides[curIdx]?.els.find((x) => x.id === id);
                        if (target) target.html = html;
                        return d;
                      }, false);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {showNotes && (
            <textarea
              value={curSlide.notes}
              onChange={(e) => {
                const v = e.target.value;
                mutateDeck((d) => {
                  d.slides[curIdx].notes = v;
                  return d;
                }, false);
              }}
              placeholder="انقر لإضافة ملاحظات المتحدث…"
              className="h-16 w-full shrink-0 resize-none border-t border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          )}
        </div>

        {/* Slide Sorter Overlay */}
        {viewMode === 'sorter' && (
          <div className="xl-scroll absolute inset-0 z-20 flex flex-wrap content-start gap-4 overflow-auto bg-slate-200 p-5 dark:bg-slate-950">
            {deck.slides.map((sl, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setCurIdx(i);
                  setSelElId(null);
                }}
                onDoubleClick={() => setViewMode('normal')}
                className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 transition-colors ${
                  i === curIdx
                    ? 'border-[#c43e1c] bg-orange-50 dark:bg-orange-950/30'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                }`}
              >
                <SlideThumbnail slide={sl} widthPx={240} slideWidth={slideW} />
                <span className="font-mono-num text-xs font-bold">{i + 1}</span>
              </button>
            ))}
          </div>
        )}

        {/* Exam Panel */}
        {examRun.active && examRun.exam && (
          <aside className="flex max-h-[42vh] w-full shrink-0 flex-col border-t border-slate-300 bg-white md:max-h-none md:w-[340px] md:border-t-0 md:border-r dark:border-slate-700 dark:bg-slate-900">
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
                  {examConfig.name}
                  {examRun.mode === 'full'
                    ? ` · المهمة ${examRun.idx + 1} من ${examRun.exam.tasks.length}`
                    : ''}
                </div>
              </div>
              <div className="font-mono-num text-sm font-bold">
                ⏱{' '}
                {examConfig.min > 0
                  ? fmtSec(Math.max(0, examConfig.min * 60 - examRun.elapsedSec))
                  : fmtSec(examRun.elapsedSec)}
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
                        style={{ width: `${liveEval.score}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      الدرجة الحالية: {liveEval.score} / 100
                    </div>
                  </div>

                  <ol className="space-y-2">
                    {examRun.exam.tasks[examRun.idx].crit.map((cr, idx) => {
                      const ok = liveEval.passed[idx];
                      return (
                        <li
                          key={idx}
                          className={`flex gap-2 rounded-lg border p-2.5 text-xs leading-relaxed ${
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
                                {cr.p} درجة
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenHints((h) => ({ ...h, [idx]: !h[idx] }))}
                              className="mt-1 text-[11px] font-medium text-[#c43e1c] hover:underline dark:text-orange-400"
                            >
                              💡 تلميح
                            </button>
                            {openHints[idx] && (
                              <div className="mt-1 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                                {cr.h}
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
                    onClick={() => submitExamRef.current(false)}
                    className="flex-1 rounded-lg bg-[#107c41] py-2 text-xs font-bold text-white hover:bg-[#0d6a37]"
                  >
                    {examRun.submitted ? '📋 عرض النتيجة' : '✔ تسليم المهمة'}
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
      <footer className="safe-bottom-bar flex min-h-7 shrink-0 items-center justify-between gap-3 border-t border-slate-300 bg-slate-100 text-[11px] text-slate-600 select-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
        <div className="tabular-nums flex items-center gap-3">
          <span>
            شريحة {curIdx + 1} من {deck.slides.length}
          </span>
          <span className="hidden sm:inline opacity-75">الحجم {deck.size}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((n) => !n)}
            className={`rounded px-2 py-0.5 ${
              showNotes ? 'bg-slate-200 font-semibold dark:bg-slate-800' : ''
            }`}
          >
            📝 ملاحظات
          </button>
          <button
            type="button"
            onClick={() => setViewMode('normal')}
            className={`rounded px-2 py-0.5 ${
              viewMode === 'normal' ? 'bg-slate-200 font-semibold dark:bg-slate-800' : ''
            }`}
          >
            عادي
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('sorter');
              setFlags((f) => ({ ...f, sorter: true }));
            }}
            className={`rounded px-2 py-0.5 ${
              viewMode === 'sorter' ? 'bg-slate-200 font-semibold dark:bg-slate-800' : ''
            }`}
          >
            فارز
          </button>
          <button
            type="button"
            onClick={() => startSlideshow(curIdx)}
            title="عرض الشرائح"
            className="rounded px-2 py-0.5 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            ▶
          </button>
          <div className="font-mono-num hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => setUserZoom((z) => Math.max(30, z - 10))}
              className="rounded px-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              −
            </button>
            <input
              type="range"
              min={30}
              max={200}
              value={userZoom}
              onChange={(e) => setUserZoom(Number(e.target.value))}
              className="w-20 accent-[#c43e1c]"
            />
            <button
              type="button"
              onClick={() => setUserZoom((z) => Math.min(200, z + 10))}
              className="rounded px-1 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              +
            </button>
            <span className="min-w-[34px]">{userZoom}%</span>
          </div>
        </div>
      </footer>

      {/* Popups */}
      {popup && (
        <div
          data-pp-pop
          style={{
            left: Math.max(8, Math.min(popup.rect.left, window.innerWidth - 290)),
            top: Math.min(popup.rect.bottom + 4, window.innerHeight - 280),
          }}
          className="fixed z-50 max-h-[65vh] overflow-auto rounded-lg border border-slate-300 bg-white p-2 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {(popup.type === 'newSlide' || popup.type === 'layout') && (
            <div className="grid w-72 grid-cols-3 gap-2">
              {PP_LAYOUTS.map(([lbl, key, ic]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    if (popup.type === 'newSlide') {
                      mutateDeck((d) => {
                        const s = createPpSlide(key, slideW, nextId);
                        s.bg = d.slides[curIdx].bg;
                        d.slides.splice(curIdx + 1, 0, s);
                        return d;
                      });
                      setCurIdx((i) => i + 1);
                      setSelElId(null);
                    } else {
                      mutateDeck((d) => {
                        const fresh = createLayoutElements(key, slideW, nextId);
                        const custom = d.slides[curIdx].els.filter((el) => !el.ph);
                        d.slides[curIdx].els = [...fresh, ...custom];
                        return d;
                      });
                      setSelElId(null);
                    }
                  }}
                  className="flex h-16 flex-col items-center justify-center gap-1 rounded border border-slate-200 p-1 text-[11px] hover:border-[#c43e1c] dark:border-slate-700"
                >
                  <span className="text-lg">{ic}</span>
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          )}

          {(popup.type === 'fontColor' ||
            popup.type === 'fill' ||
            popup.type === 'outline' ||
            popup.type === 'bg') && (
            <div className="grid w-48 grid-cols-6 gap-1.5">
              {PP_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => {
                    setPopup(null);
                    if (popup.type === 'fontColor') {
                      applyInlineOrEl('foreColor', c, 'c', c);
                    } else if (popup.type === 'fill' && selEl) {
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.fill = c;
                        return d;
                      });
                    } else if (popup.type === 'outline' && selEl) {
                      mutateDeck((d) => {
                        const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                        if (x) x.stroke = c;
                        return d;
                      });
                    } else if (popup.type === 'bg') {
                      mutateDeck((d) => {
                        d.slides[curIdx].bg = c;
                        return d;
                      });
                      setFlags((f) => ({ ...f, bg: true }));
                    }
                  }}
                  className="h-6 w-6 rounded border border-slate-400 hover:scale-110"
                  style={{ background: c }}
                />
              ))}
            </div>
          )}

          {popup.type === 'shape' && (
            <div className="grid w-72 grid-cols-3 gap-2">
              {(Object.keys(PP_SHAPE_NAMES) as PpShapeKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    addShape(k);
                  }}
                  className="flex h-14 flex-col items-center justify-center rounded border border-slate-200 text-xs hover:border-[#c43e1c] dark:border-slate-700"
                >
                  <span>◆</span>
                  <span>{PP_SHAPE_NAMES[k]}</span>
                </button>
              ))}
            </div>
          )}

          {popup.type === 'arrange' && (
            <div className="w-44 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setPopup(null);
                  if (!selEl) {
                    toast('حدد عنصراً أولاً');
                    return;
                  }
                  mutateDeck((d) => {
                    const arr = d.slides[curIdx].els;
                    const idx = arr.findIndex((x) => x.id === selEl.id);
                    if (idx >= 0) {
                      const [item] = arr.splice(idx, 1);
                      arr.push(item);
                    }
                    return d;
                  });
                  setFlags((f) => ({ ...f, z: true }));
                }}
                className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ⬆ إحضار إلى الأمام
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopup(null);
                  if (!selEl) {
                    toast('حدد عنصراً أولاً');
                    return;
                  }
                  mutateDeck((d) => {
                    const arr = d.slides[curIdx].els;
                    const idx = arr.findIndex((x) => x.id === selEl.id);
                    if (idx >= 0) {
                      const [item] = arr.splice(idx, 1);
                      arr.unshift(item);
                    }
                    return d;
                  });
                  setFlags((f) => ({ ...f, z: true }));
                }}
                className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ⬇ إرسال إلى الخلف
              </button>
            </div>
          )}

          {popup.type === 'table' && (
            <div>
              <div className="mb-1.5 text-xs font-bold">
                {tableHover.r ? `${tableHover.r} صف × ${tableHover.c} عمود` : 'اختر حجم الجدول'}
              </div>
              <div className="grid grid-cols-8 gap-0.5">
                {Array.from({ length: 6 }).map((_, ri) =>
                  Array.from({ length: 8 }).map((__, ci) => {
                    const r = ri + 1;
                    const c = ci + 1;
                    const active = r <= tableHover.r && c <= tableHover.c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onMouseEnter={() => setTableHover({ r, c })}
                        onClick={() => {
                          setPopup(null);
                          const w = Math.min(slideW - 160, c * 130);
                          const h = r * 44;
                          addElement(
                            mkPpElement(nextId, 'table', {
                              x: 80,
                              y: 150,
                              w,
                              h,
                              initW: w,
                              initH: h,
                              html: buildPpTableHtml(r, c),
                            }),
                          );
                        }}
                        className={`h-5 w-5 border ${
                          active
                            ? 'border-[#c43e1c] bg-orange-200 dark:bg-orange-700'
                            : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                        }`}
                      />
                    );
                  }),
                )}
              </div>
            </div>
          )}

          {popup.type === 'pic' && (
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
                onClick={() => {
                  setPopup(null);
                  addElement(
                    mkPpElement(nextId, 'img', {
                      src: PP_SAMPLE_IMG,
                      x: 80,
                      y: 80,
                      w: 320,
                      h: 200,
                    }),
                  );
                }}
                className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                🏞 صورة تجريبية
              </button>
            </div>
          )}

          {popup.type === 'theme' && (
            <div className="grid w-72 grid-cols-3 gap-2">
              {PP_THEMES.map(([name, bg, fg]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    mutateDeck((d) => {
                      d.slides.forEach((sl) => {
                        sl.bg = bg;
                        sl.els.forEach((e) => {
                          if (e.t === 'text') e.c = fg;
                        });
                      });
                      d.theme = name;
                      return d;
                    });
                  }}
                  style={{ background: bg, color: fg }}
                  className="flex h-16 flex-col items-center justify-center rounded border border-slate-300 text-xs font-bold hover:ring-2 hover:ring-[#c43e1c]"
                >
                  <span className="text-base">Aa</span>
                  <span>{name}</span>
                </button>
              ))}
            </div>
          )}

          {popup.type === 'size' && (
            <div className="w-40 space-y-0.5">
              {(
                [
                  ['16:9', 'عريض 16:9'],
                  ['4:3', 'قياسي 4:3'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    const nw = k === '4:3' ? 720 : 960;
                    mutateDeck((d) => {
                      d.size = k;
                      d.slides.forEach((s) =>
                        s.els.forEach((el) => {
                          if (el.x + el.w > nw) el.x = Math.max(0, nw - el.w);
                        }),
                      );
                      return d;
                    });
                  }}
                  className="block w-full rounded px-3 py-1.5 text-right text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {deck.size === k ? '✓ ' : ''}
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {popup.type === 'trans' && (
            <div className="grid w-72 grid-cols-3 gap-2">
              {PP_TRANSITIONS.map(([lbl, key, ic]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    mutateDeck((d) => {
                      d.slides[curIdx].trans = key;
                      return d;
                    });
                    toast(`انتقال: ${lbl}`);
                  }}
                  className={`flex h-14 flex-col items-center justify-center rounded border text-xs hover:border-[#c43e1c] ${
                    curSlide.trans === key
                      ? 'border-[#c43e1c] bg-orange-50 font-bold dark:bg-orange-950/30'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className="text-base">{ic}</span>
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          )}

          {popup.type === 'anim' && selEl && (
            <div className="grid w-72 grid-cols-3 gap-2">
              {PP_ANIMATIONS.map(([lbl, key, ic]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPopup(null);
                    mutateDeck((d) => {
                      const x = d.slides[curIdx]?.els.find((el) => el.id === selEl.id);
                      if (x) x.anim = key;
                      return d;
                    });
                    toast(`حركة: ${lbl}`);
                  }}
                  className={`flex h-14 flex-col items-center justify-center rounded border text-xs hover:border-[#c43e1c] ${
                    selEl.anim === key
                      ? 'border-[#c43e1c] bg-orange-50 font-bold dark:bg-orange-950/30'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className="text-base">{ic}</span>
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {modal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div
            className={`max-h-[90vh] overflow-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
              modal.type === 'catalog' || modal.type === 'history' || modal.type === 'examResult'
                ? 'w-full max-w-3xl'
                : 'w-full max-w-md'
            }`}
          >
            <div className="flex items-center justify-between bg-[#c43e1c] px-4 py-3 text-sm font-bold text-white dark:bg-[#992d12]">
              <span>
                {modal.type === 'file' && 'ملف'}
                {modal.type === 'templates' && '🎨 قوالب جاهزة'}
                {modal.type === 'confirm' && 'تأكيد'}
                {modal.type === 'catalog' && '🎓 الاختبار العملي — PowerPoint'}
                {modal.type === 'settings' && '⚙ إعدادات الاختبار'}
                {modal.type === 'history' && '📊 سجل النتائج'}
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

            <div className="p-4 text-xs sm:text-sm">
              {modal.type === 'file' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        type: 'confirm',
                        title: 'سيتم مسح العرض الحالي. متابعة؟',
                        onConfirm: () => {
                          setDeck(createPpDeck(['title'], nextId));
                          setCurIdx(0);
                          setSelElId(null);
                          setHist([]);
                          setRedo([]);
                        },
                      })
                    }
                    className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <FilePlus className="h-4 w-4 text-[#c43e1c]" />
                    <span>عرض جديد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'templates' })}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <Palette className="h-4 w-4 text-[#c43e1c]" />
                    <span>قوالب جاهزة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal(null);
                      openFileRef.current?.click();
                    }}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <FolderOpen className="h-4 w-4 text-[#c43e1c]" />
                    <span>فتح (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModal(null);
                      saveJsonDeck();
                    }}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <Save className="h-4 w-4 text-[#c43e1c]" />
                    <span>حفظ (.json)</span>
                  </button>
                </div>
              )}

              {modal.type === 'templates' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PP_TEMPLATES.map((tp, idx) => (
                    <button
                      key={tp.title}
                      type="button"
                      onClick={() => {
                        setDeck(createTemplateDeck(idx, nextId));
                        setCurIdx(0);
                        setSelElId(null);
                        setHist([]);
                        setRedo([]);
                        setModal(null);
                      }}
                      style={{ background: tp.bg, color: tp.fg }}
                      className="flex h-24 flex-col items-center justify-center gap-1 rounded-xl border border-slate-300 font-bold shadow hover:scale-[1.02]"
                    >
                      <span className="text-2xl">{tp.icon}</span>
                      <span>{tp.title}</span>
                    </button>
                  ))}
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
                      className="rounded-lg bg-[#c43e1c] px-4 py-1.5 text-xs font-semibold text-white"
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
                      ⏱ {examConfig.min ? `${examConfig.min} د لكل مهمة` : 'بدون مؤقت'}
                    </span>
                  </div>

                  {PP_EXAMS.map((ex) => {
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
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {ex.desc}
                            </div>
                          </div>
                          <div
                            className="font-mono-num text-xl font-extrabold"
                            style={{ color: st.done ? gradeColor(st.s) : '#94a3b8' }}
                          >
                            {st.done ? st.s : '—'}
                          </div>
                        </div>

                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {ex.tasks.map((t, ti) => {
                            const val = p[t.id];
                            return (
                              <div key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => startExam(ex.id, ti, 'single')}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#107c41] text-sm text-white shadow hover:scale-105"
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
                                    val != null
                                      ? { background: gradeColor(val), color: '#fff' }
                                      : { background: 'rgba(148,163,184,0.2)' }
                                  }
                                >
                                  {val != null ? val : '—'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40">
                          <span className="text-slate-500 dark:text-slate-400">
                            أُنجزت {st.done} من {st.n}
                          </span>
                          <button
                            type="button"
                            onClick={() => startExam(ex.id, 0, 'full')}
                            className="rounded-lg bg-[#107c41] px-3 py-1.5 font-semibold text-white hover:bg-[#0d6a37]"
                          >
                            ▶ الاختبار كاملاً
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
                      className="mr-auto rounded-lg bg-[#c43e1c] px-4 py-1.5 text-xs font-semibold text-white"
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
                  <div>
                    <label className="mb-1 block font-semibold">
                      مؤقت لكل مهمة (بالدقائق، 0 = بدون)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={cfgDraft.min}
                      onChange={(e) =>
                        setCfgDraft((c) => ({
                          ...c,
                          min: Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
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
                        LS_JSON.set('pp2_cfg', saved);
                        onStudentNameChange(cleanName);
                        const cb = modal.onSaved;
                        setModal(null);
                        if (cb) cb();
                        else setModal({ type: 'catalog' });
                      }}
                      className="rounded-lg bg-[#c43e1c] px-4 py-1.5 text-xs font-semibold text-white"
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
                              الاختبار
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
                          {history.map((r, i) => (
                            <tr key={i}>
                              <td className="border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                                {r.name}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                                {r.exam}
                                {r.task ? ` › ${r.task}` : ' (كامل)'}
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
                    <p className="py-6 text-center text-slate-500">لا توجد نتائج بعد.</p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModal({
                          type: 'confirm',
                          title: 'مسح كل النتائج؟',
                          onConfirm: () => {
                            setHistory([]);
                            setProgress({});
                            LS_JSON.set('pp2_hist', []);
                            LS_JSON.set('pp2_prog', {});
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
                      className="mr-auto rounded-lg bg-[#c43e1c] px-4 py-1.5 text-xs font-semibold text-white"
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
                      <b>الزمن:</b> {fmtSec(modal.usedSec)}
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
                              {modal.passed[idx] ? `✓ ${cr.p}` : '✗ 0'}
                            </span>{' '}
                            / {cr.p}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {modal.mode === 'full' ? (
                      modal.taskIdx >= modal.exam.tasks.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const sc = modal.exam.tasks.map((_t, i) => modal.scores[i] || 0);
                            const tot = Math.round(sc.reduce((a, b) => a + b, 0) / sc.length);
                            const entry: PpHistoryItem = {
                              name: examConfig.name,
                              exam: modal.exam.title,
                              task: '',
                              score: tot,
                              date: Date.now(),
                            };
                            setHistory((prev) => {
                              const next = [entry, ...prev].slice(0, 80);
                              LS_JSON.set('pp2_hist', next);
                              return next;
                            });
                            onProgressChange?.();
                            setModal({
                              type: 'examResult',
                              exam: modal.exam,
                              scores: sc,
                              total: tot,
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
                            loadExamTask(modal.exam, modal.taskIdx + 1, 'full', modal.scores);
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
                            setModal(null);
                            loadExamTask(modal.exam, modal.taskIdx, 'single', []);
                          }}
                          className="rounded-lg bg-[#107c41] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          ↻ إعادة
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            endExamRun();
                            setModal({ type: 'catalog' });
                          }}
                          className="rounded-lg bg-[#c43e1c] px-3 py-1.5 text-xs font-bold text-white"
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
                      عرض العمل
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
                            {modal.scores[i]}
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
                      className="rounded-lg bg-[#c43e1c] px-4 py-1.5 text-xs font-bold text-white"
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

      {/* Fullscreen Interactive Slideshow Overlay */}
      {slideshow.active && deck.slides[slideshow.slideIdx] && (() => {
        const s = deck.slides[slideshow.slideIdx];
        const k = Math.min(window.innerWidth / slideW, window.innerHeight / PP_HEIGHT);
        const transClass = s.trans !== 'none' ? `pp-t-${s.trans}` : '';
        return (
          <div
            onClick={advanceSlideshow}
            className="fixed inset-0 z-[200] flex cursor-pointer items-center justify-center bg-black"
          >
            <div
              key={slideshow.slideAnimKey}
              style={{ width: `${slideW * k}px`, height: `${PP_HEIGHT * k}px` }}
              className={`relative overflow-hidden ${transClass}`}
            >
              <div
                style={{
                  width: `${slideW}px`,
                  height: `${PP_HEIGHT}px`,
                  background: s.bg,
                  transform: `scale(${k})`,
                  transformOrigin: 'top left',
                  direction: 'ltr',
                }}
                className="relative overflow-hidden"
              >
                {s.els.map((el) => {
                  const hasAnim = el.anim && el.anim !== 'none';
                  const revealed = !hasAnim || slideshow.revealedAnimIds.includes(el.id);
                  const animClass =
                    hasAnim && revealed && el.anim !== 'appear' ? `pp-a-${el.anim}` : '';
                  return (
                    <div
                      key={el.id}
                      style={{
                        position: 'absolute',
                        left: el.x,
                        top: el.y,
                        width: el.w,
                        height: el.h,
                        visibility: revealed ? 'visible' : 'hidden',
                      }}
                      className={animClass}
                    >
                      {el.t === 'shape' && <ShapeSvg el={el} />}
                      {el.t === 'img' && el.src && (
                        <img src={el.src} alt="" className="h-full w-full object-fill" />
                      )}
                      {el.t !== 'img' && (
                        <div
                          dir="rtl"
                          className={
                            el.t === 'shape'
                              ? 'relative flex h-full w-full items-center justify-center overflow-hidden p-1.5 text-center'
                              : 'h-full w-full overflow-visible p-1.5'
                          }
                          style={{
                            fontSize: `${el.fs}px`,
                            color: el.c,
                            textAlign: el.al,
                            fontWeight: el.b ? 700 : 400,
                            fontStyle: el.i ? 'italic' : 'normal',
                            textDecoration: [el.u ? 'underline' : '', el.s ? 'line-through' : '']
                              .filter(Boolean)
                              .join(' '),
                            fontFamily: `'${el.ff}', sans-serif`,
                          }}
                          dangerouslySetInnerHTML={{ __html: el.html }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideshow((st) => ({ ...st, active: false }));
              }}
              className="fixed top-4 left-4 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25"
            >
              إنهاء العرض (Esc)
            </button>
          </div>
        );
      })()}

      {/* Hidden inputs */}
      <input
        ref={imgFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const rd = new FileReader();
          rd.onload = () => {
            addElement(
              mkPpElement(nextId, 'img', {
                src: String(rd.result),
                x: 80,
                y: 80,
                w: 320,
                h: 200,
              }),
            );
          };
          rd.readAsDataURL(f);
        }}
      />
      <input
        ref={openFileRef}
        type="file"
        accept=".json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const rd = new FileReader();
          rd.onload = () => {
            try {
              const parsed = JSON.parse(String(rd.result)) as PpDeck;
              if (!parsed || !Array.isArray(parsed.slides) || !parsed.slides.length) {
                toast('ملف غير صالح');
                return;
              }
              setDeck(parsed);
              setCurIdx(0);
              setSelElId(null);
              setHist([]);
              setRedo([]);
              toast('تم فتح العرض');
            } catch {
              toast('ملف غير صالح');
            }
          };
          rd.readAsText(f);
        }}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-10 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
