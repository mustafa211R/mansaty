import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Cpu,
  Maximize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  SlidersHorizontal,
  Trash2,
  Unplug,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

type CompType =
  | 'battery'
  | 'ac'
  | 'solar'
  | 'gencoil'
  | 'res'
  | 'bulb'
  | 'rheo'
  | 'led'
  | 'diode'
  | 'switch'
  | 'fuse'
  | 'cap'
  | 'ind'
  | 'motor'
  | 'ldr'
  | 'ntc'
  | 'photod'
  | 'magnet'
  | 'em'
  | 'compass'
  | 'reed'
  | 'gnd'
  | 'vm'
  | 'am'
  | 'jn';

interface FieldSpec {
  k: string;
  l: string;
  u: string;
  ty?: 's' | 'r' | 'c' | 'b';
  mn?: number;
  mx?: number;
  step?: number;
}

interface CompDef {
  n: string;
  p: Record<string, any>;
  f: FieldSpec[];
  pol?: 1;
}

const RED = '#e5484d';
const BLK = '#15191f';
const BLU = '#3b82f6';
const GRY = '#8a94a3';

const TY: Record<CompType, CompDef> = {
  battery: {
    n: 'بطارية DC',
    p: { v: 9, r: 0.1, maxA: 20 },
    f: [
      { k: 'v', l: 'الجهد', u: 'V', mn: 0.5, mx: 48, step: 0.5 },
      { k: 'r', l: 'المقاومة الداخلية', u: 'Ω', mn: 0.01, mx: 20, step: 0.05 },
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.5, mx: 50, step: 0.5 },
    ],
    pol: 1,
  },
  ac: {
    n: 'مصدر AC',
    p: { v: 12, f: 50, r: 0.1, maxA: 20 },
    f: [
      { k: 'v', l: 'القيمة العظمى', u: 'V', mn: 1, mx: 240, step: 1 },
      { k: 'f', l: 'التردد', u: 'Hz', mn: 1, mx: 200, step: 1 },
      { k: 'r', l: 'المقاومة الداخلية', u: 'Ω', mn: 0.01, mx: 20, step: 0.05 },
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.5, mx: 50, step: 0.5 },
    ],
  },
  solar: {
    n: 'خلية شمسية',
    p: { isc: 0.07, light: 70, maxA: 0.5 },
    f: [
      { k: 'light', l: 'شدة الشمس', u: '%', ty: 's', mn: 0, mx: 100, step: 1 },
      { k: 'isc', l: 'تيار القصر الأعظم', u: 'A', mn: 0.01, mx: 2, step: 0.01 },
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.05, mx: 5, step: 0.05 },
    ],
    pol: 1,
  },
  gencoil: {
    n: 'ملف تحريضي',
    p: { n: 100, r: 10, maxA: 1 },
    f: [
      { k: 'n', l: 'عدد اللفات', u: '', mn: 10, mx: 500, step: 10 },
      { k: 'r', l: 'المقاومة الداخلية', u: 'Ω', mn: 1, mx: 100, step: 1 },
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.1, mx: 10, step: 0.1 },
    ],
    pol: 1,
  },
  res: {
    n: 'مقاومة',
    p: { r: 100, w: 0.5 },
    f: [
      { k: 'r', l: 'المقاومة', u: 'Ω', mn: 1, mx: 2000, step: 1 },
      { k: 'w', l: 'أقصى قدرة', u: 'W', mn: 0.25, mx: 25, step: 0.25 },
    ],
  },
  bulb: {
    n: 'مصباح',
    p: { r: 30, w: 5 },
    f: [
      { k: 'r', l: 'المقاومة', u: 'Ω', mn: 1, mx: 500, step: 1 },
      { k: 'w', l: 'القدرة المقننة', u: 'W', mn: 0.5, mx: 60, step: 0.5 },
    ],
  },
  rheo: {
    n: 'مقاومة متغيرة',
    p: { rmax: 100, pos: 50, w: 5 },
    f: [
      { k: 'rmax', l: 'أقصى مقاومة', u: 'Ω', mn: 10, mx: 1000, step: 10 },
      { k: 'pos', l: 'موضع المزلاق', u: '%', ty: 's', mn: 0, mx: 100, step: 1 },
      { k: 'w', l: 'أقصى قدرة', u: 'W', mn: 0.5, mx: 50, step: 0.5 },
    ],
  },
  led: {
    n: 'LED',
    p: { maxA: 0.03, col: '#ff3b3b' },
    f: [
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.005, mx: 0.2, step: 0.005 },
      { k: 'col', l: 'اللون', u: '', ty: 'c' },
    ],
    pol: 1,
  },
  diode: { n: 'دايود', p: { maxA: 1 }, f: [{ k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.1, mx: 10, step: 0.1 }], pol: 1 },
  switch: { n: 'مفتاح', p: { closed: false }, f: [{ k: 'closed', l: 'مغلق', u: '', ty: 'b' }] },
  fuse: { n: 'فيوز', p: { a: 1 }, f: [{ k: 'a', l: 'تيار القطع', u: 'A', mn: 0.1, mx: 20, step: 0.1 }] },
  cap: {
    n: 'مكثف',
    p: { c: 100, vmax: 25 },
    f: [
      { k: 'c', l: 'السعة', u: 'µF', mn: 1, mx: 2200, step: 5 },
      { k: 'vmax', l: 'أقصى جهد', u: 'V', mn: 5, mx: 100, step: 1 },
    ],
  },
  ind: {
    n: 'ملف (محث)',
    p: { l: 100, maxA: 2 },
    f: [
      { k: 'l', l: 'المحاثة', u: 'mH', mn: 1, mx: 1000, step: 5 },
      { k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.1, mx: 20, step: 0.1 },
    ],
  },
  motor: {
    n: 'محرك DC',
    p: { r: 15, w: 5 },
    f: [
      { k: 'r', l: 'المقاومة', u: 'Ω', mn: 1, mx: 200, step: 1 },
      { k: 'w', l: 'أقصى قدرة', u: 'W', mn: 0.5, mx: 50, step: 0.5 },
    ],
  },
  ldr: {
    n: 'مقاومة ضوئية LDR',
    p: { rdark: 100000, rlight: 200, light: 50, w: 0.25 },
    f: [
      { k: 'light', l: 'شدة الإضاءة', u: '%', ty: 's', mn: 0, mx: 100, step: 1 },
      { k: 'rdark', l: 'مقاومة الظلام', u: 'Ω', mn: 1000, mx: 200000, step: 1000 },
      { k: 'rlight', l: 'مقاومة الضوء', u: 'Ω', mn: 10, mx: 2000, step: 10 },
    ],
  },
  ntc: {
    n: 'ثرمستور NTC',
    p: { r25: 1000, b: 3950, temp: 25, w: 0.5 },
    f: [
      { k: 'temp', l: 'درجة الحرارة', u: '°C', ty: 'r', mn: -20, mx: 150, step: 1 },
      { k: 'r25', l: 'R عند 25°C', u: 'Ω', mn: 50, mx: 10000, step: 50 },
      { k: 'b', l: 'ثابت B', u: 'K', mn: 1500, mx: 6000, step: 50 },
    ],
  },
  photod: {
    n: 'ثنائي ضوئي',
    p: { isc: 0.002, light: 50, maxA: 0.05 },
    f: [
      { k: 'light', l: 'شدة الإضاءة', u: '%', ty: 's', mn: 0, mx: 100, step: 1 },
      { k: 'isc', l: 'أقصى تيار', u: 'A', mn: 0.001, mx: 0.1, step: 0.001 },
    ],
    pol: 1,
  },
  magnet: {
    n: 'مغناطيس',
    p: { s: 1, move: false, f: 1, amp: 60 },
    f: [
      { k: 's', l: 'قوة المغناطيس', u: '', mn: 0.1, mx: 5, step: 0.1 },
      { k: 'move', l: 'تحريك دوري', u: '', ty: 'b' },
      { k: 'f', l: 'التردد', u: 'Hz', mn: 0.2, mx: 5, step: 0.2 },
      { k: 'amp', l: 'السعة', u: 'px', mn: 10, mx: 150, step: 5 },
    ],
  },
  em: {
    n: 'مغناطيس كهربائي',
    p: { r: 20, n: 200, w: 10 },
    f: [
      { k: 'r', l: 'مقاومة الملف', u: 'Ω', mn: 1, mx: 200, step: 1 },
      { k: 'n', l: 'عدد اللفات', u: '', mn: 20, mx: 1000, step: 10 },
      { k: 'w', l: 'أقصى قدرة', u: 'W', mn: 1, mx: 100, step: 1 },
    ],
  },
  compass: { n: 'بوصلة', p: {}, f: [] },
  reed: { n: 'مفتاح قصبي', p: { th: 0.4 }, f: [{ k: 'th', l: 'حساسية المجال', u: '', mn: 0.05, mx: 2, step: 0.05 }] },
  gnd: { n: 'أرضي (0V)', p: {}, f: [] },
  vm: { n: 'فولتميتر', p: { vmax: 50 }, f: [{ k: 'vmax', l: 'أقصى جهد', u: 'V', mn: 5, mx: 250, step: 5 }], pol: 1 },
  am: { n: 'أميتر', p: { maxA: 5 }, f: [{ k: 'maxA', l: 'أقصى تيار', u: 'A', mn: 0.1, mx: 30, step: 0.1 }], pol: 1 },
  jn: { n: 'نقطة وصل', p: {}, f: [] },
};

const INFO: Record<CompType, [string, string]> = {
  battery: ['مصدر جهد مستمر يدفع الشحنات من + إلى −.', 'V = E − I·r'],
  ac: ['مصدر جهد متناوب جيبي بتردد قابل للتعديل.', 'v(t) = Vm·sin(2πft)'],
  solar: ['خلية شمسية تحول الضوء إلى تيار كهربائي.', 'Iph ∝ الضوء'],
  gencoil: ['ملف يتولد فيه جهد تحريضي عند حركة مغناطيس بقربه.', 'ε = −N·dΦ/dt'],
  res: ['مقاومة تحدّ من التيار وتحول الطاقة إلى حرارة.', 'V = I·R , P = I²R'],
  bulb: ['مصباح يتوهج متناسباً مع القدرة المستهلكة.', 'P = V·I = V²/R'],
  rheo: ['مقاومة متغيرة للتحكم بالتيار وسطوع المصباح.', 'R = Rmax × pos%'],
  led: ['ثنائي باعث للضوء يعمل من + إلى − ويحتاج مقاومة حماية.', 'R = (Vs − Vf) / I'],
  diode: ['صمام كهربائي يمرر التيار باتجاه واحد فقط.', 'Vd ≈ 0.7V'],
  switch: ['مفتاح لفتح أو غلق الدائرة.', 'مغلق R≈0 / مفتوح R→∞'],
  fuse: ['قاطع حماية ينصهر إذا تجاوز التيار الحد الأقصى.', 'I > Imax → انصهار'],
  cap: ['مكثف يخزن الشحنة في مجال كهربائي.', 'Q = C·V , τ = R·C'],
  ind: ['ملف يخزن الطاقة في مجال مغناطيسي ويقاوم تغيّر التيار.', 'V = L·dI/dt'],
  motor: ['محرك DC يحول الكهرباء إلى دوران تتناسب سرعته مع التيار.', 'P = V·I'],
  ldr: ['مقاومة ضوئية تقل مقاومتها بزيادة الإضاءة.', 'R ↘ مع الإضاءة ↗'],
  ntc: ['مقاومة حرارية تنخفض مقاومتها بارتفاع الحرارة.', 'R ↘ مع T ↗'],
  photod: ['ثنائي حساس للضوء يستجيب سريعاً للشدة الضوئية.', 'I ≈ k·E'],
  magnet: ['مغناطيس دائم يولّد مجالاً مغناطيسياً من N إلى S.', 'B ∝ 1/r³'],
  em: ['مغناطيس كهربائي تنشط قطبيته عند مرور تيار.', 'B ∝ N·I'],
  compass: ['بوصلة تتبع اتجاه المجال المغناطيسي المحلّي.', 'تشير إلى الشمال'],
  reed: ['مفتاح يغلق تلقائياً عند اقتراب مغناطيس.', '|B| ≥ الحساسية'],
  gnd: ['الأرضي نقطة المرجع (0 فولت).', 'V(gnd) = 0'],
  vm: ['فولتميتر يقيس الجهد ويوصل على التوازي.', 'V = V(+) − V(−)'],
  am: ['أميتر يقيس التيار ويوصل على التوالي.', 'I (+ → −)'],
  jn: ['نقطة وصل لتفريع الأسلاك.', 'KCL: ΣI = 0'],
};

const WIRE_COLORS = [
  ['أحمر (+)', RED],
  ['أسود (−)', BLK],
  ['أزرق (−)', BLU],
  ['رمادي', GRY],
  ['أخضر', '#22a35a'],
  ['أصفر', '#e0b400'],
  ['برتقالي', '#f08c2a'],
] as const;

const DEF_COLOR: Record<CompType, string> = {
  res: '#d9b98a',
  battery: '#2a3a66',
  ac: '#4a5568',
  cap: '#1e5bb8',
  rheo: '#8a5a2b',
  switch: '#cc3a3a',
  diode: '#2b2b2b',
  ind: '#c7792b',
  fuse: '#cfe8ff',
  vm: '#f4f1e8',
  am: '#f4f1e8',
  bulb: '#e8eef5',
  led: '#ff3b3b',
  gnd: '#22aa88',
  ldr: '#c98b4a',
  ntc: '#3b82f6',
  solar: '#1e3f7a',
  photod: '#b8d8ff',
  magnet: '#888888',
  em: '#8a8f99',
  gencoil: '#2f9e6b',
  compass: '#f4f1e8',
  reed: '#d8ecff',
  motor: '#5b6575',
  jn: '#e8edf3',
};

const NOS = new Set<CompType>(['gnd', 'jn', 'magnet', 'compass']);
const DIO = new Set<CompType>(['led', 'diode', 'solar', 'photod']);
const isSrc = (c: CircuitComp) =>
  c.type === 'battery' || c.type === 'ac' || c.type === 'gencoil' || c.type === 'solar';
const isV = (c: CircuitComp) => c.type === 'battery' || c.type === 'ac' || c.type === 'gencoil';

interface CircuitComp {
  id: number;
  type: CompType;
  x: number;
  y: number;
  rot: number;
  p: Record<string, any>;
  tint?: string | null;
  name?: string;
  burnt: boolean;
  heat: number;
  st: { v: number; i: number; vd: number };
  m: { v: number; i: number; v2: number; i2: number; pa: number; vs: number; is: number };
  g: number;
  Is: number;
  fire: number;
  ang: number;
  angm: number;
  vdrag: number;
  auto: number;
  v: number;
  i: number;
  pw: number;
  emf: number;
}

interface CircuitWire {
  a: [number, number];
  b: [number, number];
  i: number;
  ph: number;
  col: string;
}

const DT = 2e-4;
const fmt = (x: number, u: string) => {
  const a = Math.abs(x);
  if (a < 1e-12) return `0 ${u}`;
  if (a >= 1e3) return `${(x / 1e3).toFixed(2)} k${u}`;
  if (a >= 1) return `${x.toFixed(2)} ${u}`;
  if (a >= 1e-3) return `${(x * 1e3).toFixed(2)} m${u}`;
  return `${(x * 1e6).toFixed(1)} µ${u}`;
};

const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) || 0);
const mixCol = (a: string, b: string, t: number) => {
  const x = hx(a);
  const y = hx(b);
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, t)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

const nTerminals = (type: CompType) =>
  type === 'gnd' || type === 'jn' ? 1 : type === 'magnet' || type === 'compass' ? 0 : 2;

const termPos = (c: CircuitComp, t: number): [number, number] => {
  if (c.type === 'jn') return [c.x, c.y];
  const a = (c.rot * Math.PI) / 2;
  const e = t ? 70 : -70;
  return [c.x + e * Math.cos(a), c.y + e * Math.sin(a)];
};

const termDir = (c: CircuitComp, t: number): [number, number] => {
  if (c.type === 'jn') return [0, 0];
  const a = (c.rot * Math.PI) / 2;
  const s = t ? 1 : -1;
  return [s * Math.cos(a), s * Math.sin(a)];
};

const ldrR = (c: CircuitComp) =>
  c.p.rlight + (c.p.rdark - c.p.rlight) * Math.exp(-0.07 * c.p.light);
const ntcR = (c: CircuitComp) =>
  Math.max(0.1, c.p.r25 * Math.exp(c.p.b * (1 / (c.p.temp + 273.15) - 1 / 298.15)));

const resVal = (c: CircuitComp): number | null => {
  switch (c.type) {
    case 'res':
    case 'bulb':
    case 'motor':
    case 'em':
      return c.p.r;
    case 'rheo':
      return Math.max(0.1, (c.p.rmax * c.p.pos) / 100);
    case 'ldr':
      return ldrR(c);
    case 'ntc':
      return ntcR(c);
    default:
      return null;
  }
};

function solveLinear(A: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    }
    [A[i], A[p]] = [A[p], A[i]];
    [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-18;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d;
      if (!f) continue;
      for (let k = i; k < n; k++) A[r][k] -= f * A[i][k];
      b[r] -= f * b[i];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k];
    x[i] = s / (A[i][i] || 1e-18);
  }
  return x;
}

const PRESETS: Record<
  string,
  { name: string; level: 0 | 1 | 2; build: (v?: number[]) => { comps: Array<[CompType, number, number, number, Record<string, any>]>; wires: Array<[number, number, number, number]> } }
> = {
  ohm: {
    name: 'قانون أوم (أميتر + فولتميتر)',
    level: 0,
    build: (v = [12, 20]) => ({
      comps: [
        ['battery', 130, 230, 1, { v: v[0] }],
        ['switch', 310, 110, 0, { closed: true }],
        ['res', 520, 110, 0, { r: v[1], w: 25 }],
        ['am', 680, 230, 1, { maxA: 5 }],
        ['vm', 520, 240, 0, { vmax: 50 }],
        ['gnd', 130, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 3, 0],
        [3, 1, 0, 1],
        [4, 0, 2, 0],
        [4, 1, 2, 1],
        [5, 0, 0, 1],
      ],
    }),
  },
  diode_circuit: {
    name: 'الثنائي الموحّد (Diode) مع مصباح',
    level: 1,
    build: () => ({
      comps: [
        ['battery', 130, 230, 1, { v: 9 }],
        ['diode', 330, 110, 0, { maxA: 1 }],
        ['bulb', 540, 230, 1, { r: 30, w: 5 }],
        ['am', 330, 360, 2, { maxA: 5 }],
        ['gnd', 130, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 3, 0],
        [3, 1, 0, 1],
        [4, 0, 0, 1],
      ],
    }),
  },
  lamp: {
    name: 'مصباح ومفتاح بسيط',
    level: 0,
    build: () => ({
      comps: [
        ['battery', 120, 220, 1, { v: 9 }],
        ['switch', 330, 110, 0, { closed: true }],
        ['bulb', 540, 220, 1, { r: 30, w: 5 }],
        ['gnd', 120, 380, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [3, 0, 0, 1],
      ],
    }),
  },
  led: {
    name: 'LED مع مقاومة حماية',
    level: 0,
    build: () => ({
      comps: [
        ['battery', 120, 220, 1, { v: 9 }],
        ['res', 330, 110, 0, { r: 330, w: 0.5 }],
        ['led', 540, 220, 1, { maxA: 0.03, col: '#ff3b3b' }],
        ['gnd', 120, 380, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [3, 0, 0, 1],
      ],
    }),
  },
  ser3: {
    name: '3 مقاومات توالي + أميتر وفولتميتر',
    level: 0,
    build: (v = [100, 200, 300, 12]) => ({
      comps: [
        ['battery', 120, 230, 1, { v: v[3] }],
        ['res', 310, 110, 0, { r: v[0], w: 2 }],
        ['res', 520, 110, 0, { r: v[1], w: 2 }],
        ['res', 720, 230, 1, { r: v[2], w: 2 }],
        ['am', 420, 360, 2, { maxA: 5 }],
        ['vm', 520, 230, 0, { vmax: 50 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 3, 0],
        [3, 1, 4, 0],
        [4, 1, 0, 1],
        [5, 0, 2, 0],
        [5, 1, 2, 1],
        [6, 0, 0, 1],
      ],
    }),
  },
  bulbs2: {
    name: 'مصباحان على التوازي',
    level: 0,
    build: () => ({
      comps: [
        ['battery', 120, 230, 1, { v: 9 }],
        ['switch', 300, 110, 0, { closed: true }],
        ['bulb', 520, 230, 1, { r: 30, w: 5 }],
        ['bulb', 690, 230, 1, { r: 30, w: 5 }],
        ['am', 330, 360, 2, { maxA: 5 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 0, 3, 0],
        [3, 1, 2, 1],
        [2, 1, 4, 0],
        [4, 1, 0, 1],
        [5, 0, 0, 1],
      ],
    }),
  },
  div: {
    name: 'مقسم الجهد',
    level: 1,
    build: (v = [1000, 1000, 9]) => ({
      comps: [
        ['battery', 120, 230, 1, { v: v[2] }],
        ['res', 330, 110, 0, { r: v[0], w: 1 }],
        ['res', 540, 230, 1, { r: v[1], w: 1 }],
        ['vm', 710, 230, 1, { vmax: 50 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 0, 3, 0],
        [2, 1, 3, 1],
        [2, 1, 0, 1],
        [4, 0, 0, 1],
      ],
    }),
  },
  par3: {
    name: '3 مقاومات على التوازي',
    level: 1,
    build: (v = [100, 200, 300, 12]) => ({
      comps: [
        ['battery', 120, 230, 1, { v: v[3] }],
        ['switch', 300, 110, 0, { closed: true }],
        ['res', 490, 230, 1, { r: v[0], w: 2 }],
        ['res', 640, 230, 1, { r: v[1], w: 2 }],
        ['res', 790, 230, 1, { r: v[2], w: 2 }],
        ['am', 330, 360, 2, { maxA: 5 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 0, 3, 0],
        [3, 0, 4, 0],
        [4, 1, 3, 1],
        [3, 1, 2, 1],
        [2, 1, 5, 0],
        [5, 1, 0, 1],
        [6, 0, 0, 1],
      ],
    }),
  },
  rc: {
    name: 'شحن المكثف RC',
    level: 1,
    build: () => ({
      comps: [
        ['battery', 120, 230, 1, { v: 5 }],
        ['res', 330, 110, 0, { r: 1000, w: 0.5 }],
        ['cap', 540, 230, 1, { c: 1000, vmax: 25 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [3, 0, 0, 1],
      ],
    }),
  },
  ldrLed: {
    name: 'إنذار ضوئي LDR + LED',
    level: 1,
    build: () => ({
      comps: [
        ['battery', 120, 230, 1, { v: 5 }],
        ['res', 310, 110, 0, { r: 100, w: 0.5 }],
        ['ldr', 520, 110, 0, { rdark: 100000, rlight: 200, light: 80, w: 0.5 }],
        ['led', 690, 230, 1, { col: '#3bff7a', maxA: 0.03 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 3, 0],
        [3, 1, 0, 1],
        [4, 0, 0, 1],
      ],
    }),
  },
  solar: {
    name: 'خلية شمسية تضيء LED',
    level: 1,
    build: () => ({
      comps: [
        ['solar', 120, 230, 1, { isc: 0.07, light: 70, maxA: 0.5 }],
        ['res', 330, 110, 0, { r: 220, w: 1 }],
        ['led', 540, 230, 1, { col: '#ffd84a', maxA: 0.03 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [3, 0, 0, 1],
      ],
    }),
  },
  acrl: {
    name: 'تيار متناوب RL',
    level: 2,
    build: () => ({
      comps: [
        ['ac', 120, 230, 1, { v: 12, f: 50, r: 0.1, maxA: 20 }],
        ['res', 330, 110, 0, { r: 100, w: 2 }],
        ['ind', 540, 230, 1, { l: 200, maxA: 2 }],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [3, 0, 0, 1],
      ],
    }),
  },
  emc: {
    name: 'مغناطيس كهربائي وبوصلتان',
    level: 2,
    build: () => ({
      comps: [
        ['battery', 120, 230, 1, { v: 9 }],
        ['switch', 310, 110, 0, { closed: true }],
        ['em', 540, 110, 0, { r: 20, n: 200, w: 10 }],
        ['compass', 540, 260, 0, {}],
        ['compass', 760, 110, 0, {}],
        ['gnd', 120, 390, 1, {}],
      ],
      wires: [
        [0, 0, 1, 0],
        [1, 1, 2, 0],
        [2, 1, 0, 1],
        [5, 0, 0, 1],
      ],
    }),
  },
  ind: {
    name: 'تحريض كهرومغناطيسي (فاراداي)',
    level: 2,
    build: () => ({
      comps: [
        ['magnet', 170, 230, 0, { s: 1, move: true, f: 2, amp: 55 }],
        ['gencoil', 360, 230, 1, { n: 100, r: 10, maxA: 1 }],
        ['bulb', 560, 230, 1, { r: 30, w: 3 }],
        ['gnd', 360, 390, 1, {}],
      ],
      wires: [
        [1, 0, 2, 0],
        [2, 1, 1, 1],
        [3, 0, 1, 1],
      ],
    }),
  },
};

const LAWS = [
  {
    t: 'قانون أوم والقدرة',
    f: 'V = I·R  ،  P = V·I = V²/R',
    inputs: [
      { k: 'V', l: 'الجهد V', d: 12 },
      { k: 'R', l: 'المقاومة Ω', d: 100 },
    ],
    calc: (v: Record<string, number>) => [
      ['التيار I', fmt(v.V / v.R, 'A')],
      ['القدرة P', fmt((v.V * v.V) / v.R, 'W')],
    ],
  },
  {
    t: 'التوالي: 3 مقاومات',
    f: 'Rt = R1 + R2 + R3  |  I = V/Rt',
    pre: 'ser3',
    inputs: [
      { k: 'R1', l: 'R1 (Ω)', d: 100 },
      { k: 'R2', l: 'R2 (Ω)', d: 200 },
      { k: 'R3', l: 'R3 (Ω)', d: 300 },
      { k: 'V', l: 'V (V)', d: 12 },
    ],
    calc: (v: Record<string, number>) => {
      const Rt = v.R1 + v.R2 + v.R3;
      const I = v.V / Rt;
      return [
        ['المكافئة Rt', fmt(Rt, 'Ω')],
        ['التيار I', fmt(I, 'A')],
        ['V1 / V2 / V3', `${fmt(I * v.R1, 'V')} | ${fmt(I * v.R2, 'V')} | ${fmt(I * v.R3, 'V')}`],
      ];
    },
  },
  {
    t: 'التوازي: 3 مقاومات',
    f: '1/Req = 1/R1 + 1/R2 + 1/R3',
    pre: 'par3',
    inputs: [
      { k: 'R1', l: 'R1 (Ω)', d: 100 },
      { k: 'R2', l: 'R2 (Ω)', d: 200 },
      { k: 'R3', l: 'R3 (Ω)', d: 300 },
      { k: 'V', l: 'V (V)', d: 12 },
    ],
    calc: (v: Record<string, number>) => {
      const Req = 1 / (1 / v.R1 + 1 / v.R2 + 1 / v.R3);
      return [
        ['المكافئة Req', fmt(Req, 'Ω')],
        ['التيار الكلي', fmt(v.V / Req, 'A')],
      ];
    },
  },
  {
    t: 'تيار متناوب RL',
    f: 'XL = 2πfL  ،  Z = √(R² + XL²)',
    inputs: [
      { k: 'R', l: 'R (Ω)', d: 100 },
      { k: 'L', l: 'L (mH)', d: 200 },
      { k: 'f', l: 'f (Hz)', d: 50 },
      { k: 'V', l: 'Vrms (V)', d: 12 },
    ],
    calc: (v: Record<string, number>) => {
      const XL = 2 * Math.PI * v.f * v.L * 1e-3;
      const Z = Math.hypot(v.R, XL);
      return [
        ['XL', fmt(XL, 'Ω')],
        ['Z الممانعة', fmt(Z, 'Ω')],
        ['التيار I', fmt(v.V / Z, 'A')],
      ];
    },
  },
  {
    t: 'قانون فاراداي للتحريض',
    f: 'ε = N · ΔΦ / Δt',
    inputs: [
      { k: 'N', l: 'اللفات N', d: 100 },
      { k: 'dp', l: 'ΔΦ (Wb)', d: 0.002 },
      { k: 'dt', l: 'Δt (s)', d: 0.1 },
    ],
    calc: (v: Record<string, number>) => [['القوة الدافعة ε', fmt((v.N * v.dp) / v.dt, 'V')]],
  },
];

export interface CircuitsLabProps {
  onLogObservation?: (text: string) => void;
  initialPreset?: string;
}

export const CircuitsLab: React.FC<CircuitsLabProps> = ({ onLogObservation, initialPreset }) => {
  const compsRef = useRef<CircuitComp[]>([]);
  const wiresRef = useRef<CircuitWire[]>([]);
  const uidRef = useRef<number>(1);
  const simTimeRef = useRef<number>(0);
  const waveBufRef = useRef<Array<{ t: number; v: number; i: number; p: number }>>([]);

  const [run, setRun] = useState<boolean>(true);
  const [wireMode, setWireMode] = useState<boolean>(false);
  const [electronFlow, setElectronFlow] = useState<boolean>(false);
  const [wireCol, setWireCol] = useState<string>('auto');
  const [selId, setSelId] = useState<number | null>(null);
  const [selWireIdx, setSelWireIdx] = useState<number | null>(null);
  const [pendTerm, setPendTerm] = useState<[number, number] | null>(null);
  const [snapTerm, setSnapTerm] = useState<[number, number] | null>(null);
  const [pointerBoard, setPointerBoard] = useState<{ x: number; y: number }>({ x: 300, y: 200 });
  const [sideTab, setSideTab] = useState<'props' | 'meters' | 'laws' | 'check'>('props');
  const [paletteCat, setPaletteCat] = useState<'all' | 'src' | 'load' | 'ctrl' | 'mag'>('all');
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState<boolean>(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [boardZoom, setBoardZoom] = useState<number>(1);
  const [boardPan, setBoardPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [tickRender, setTickRender] = useState<number>(0);
  const [eventsLog, setEventsLog] = useState<string[]>([]);
  const [lawVals, setLawVals] = useState<Record<number, Record<string, number>>>(() => {
    const init: Record<number, Record<string, number>> = {};
    LAWS.forEach((L, idx) => {
      init[idx] = {};
      L.inputs.forEach((inp) => {
        init[idx][inp.k] = inp.d;
      });
    });
    return init;
  });

  const boardRef = useRef<SVGSVGElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const wireDragRef = useRef<{ start: [number, number]; startPt: { x: number; y: number }; moved: boolean } | null>(null);
  const panDragRef = useRef<{ startClientX: number; startClientY: number; origX: number; origY: number } | null>(null);

  const addLog = useCallback(
    (msg: string) => {
      setEventsLog((prev) => [`[${(simTimeRef.current * 1000).toFixed(0)}ms] ${msg}`, ...prev].slice(0, 6));
      onLogObservation?.(msg);
    },
    [onLogObservation],
  );

  const makeComp = useCallback(
    (type: CompType, x: number, y: number, rot = 0, props: Record<string, any> = {}): CircuitComp => ({
      id: uidRef.current++,
      type,
      x,
      y,
      rot,
      p: { ...TY[type].p, ...props },
      burnt: false,
      heat: 0,
      st: { v: 0, i: 0, vd: 0 },
      m: { v: 0, i: 0, v2: 0, i2: 0, pa: 0, vs: 0, is: 0 },
      g: 0,
      Is: 0,
      fire: 0,
      ang: 0,
      angm: 0,
      vdrag: 0,
      auto: 0,
      v: 0,
      i: 0,
      pw: 0,
      emf: 0,
    }),
    [],
  );

  const loadPreset = useCallback(
    (key: string, vals?: number[]) => {
      const pre = PRESETS[key];
      if (!pre) return;
      const data = pre.build(vals);
      uidRef.current = 1;
      simTimeRef.current = 0;
      waveBufRef.current = [];
      const created = data.comps.map(([t, x, y, r, p]) => makeComp(t, x, y, r, p));
      compsRef.current = created;
      wiresRef.current = data.wires.map(([aIdx, ta, bIdx, tb]) => ({
        a: [created[aIdx].id, ta],
        b: [created[bIdx].id, tb],
        i: 0,
        ph: 0,
        col: ta === 0 && TY[created[aIdx].type].pol ? RED : ta === 1 && TY[created[aIdx].type].pol ? BLK : GRY,
      }));
      setSelId(created[0]?.id ?? null);
      setSelWireIdx(null);
      setPendTerm(null);
      setRun(true);
      addLog(`تم تحميل دائرة: ${pre.name}`);
      setTickRender((t) => t + 1);
    },
    [addLog, makeComp],
  );

  useEffect(() => {
    if (initialPreset && PRESETS[initialPreset]) {
      loadPreset(initialPreset);
      return;
    }
    try {
      const saved = localStorage.getItem('ckt2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.c) && parsed.c.length > 0) {
          let maxId = 0;
          compsRef.current = parsed.c.map((item: any) => {
            maxId = Math.max(maxId, item.id || 0);
            return {
              ...makeComp(item.t, item.x, item.y, item.r || 0, item.p || {}),
              id: item.id,
              tint: item.tint ?? null,
              name: item.name ?? undefined,
            };
          });
          uidRef.current = maxId + 1;
          wiresRef.current = (parsed.w || []).map((w: any) => ({
            a: w.a,
            b: w.b,
            i: 0,
            ph: 0,
            col: w.col || GRY,
          }));
          setSelId(compsRef.current[0]?.id ?? null);
          setTickRender((t) => t + 1);
          return;
        }
      }
    } catch {
      // ignore invalid saved state
    }
    loadPreset('ohm');
  }, [initialPreset, loadPreset, makeComp]);

  const saveToStorage = useCallback(() => {
    try {
      const payload = {
        c: compsRef.current.map((c) => ({
          id: c.id,
          t: c.type,
          x: c.x,
          y: c.y,
          r: c.rot,
          p: c.p,
          tint: c.tint,
          name: c.name,
        })),
        w: wiresRef.current.map((w) => ({ a: w.a, b: w.b, col: w.col })),
      };
      localStorage.setItem('ckt2', JSON.stringify(payload));
      addLog('تم حفظ الدائرة الكهربائية في متصفحك (localStorage)');
    } catch {
      addLog('تعذر الحفظ في المتصفح');
    }
  }, [addLog]);

  // Physics + MNA Solver step
  const stepPhysics = useCallback(() => {
    const comps = compsRef.current;
    const wires = wiresRef.current;
    if (!comps.length) return;

    const nid: Record<string, number> = {};
    const keys: string[] = [];
    comps.forEach((c) => {
      for (let t = 0; t < nTerminals(c.type); t++) keys.push(`${c.id}:${t}`);
    });
    const gnd = comps.find((c) => c.type === 'gnd');
    const firstSrc = comps.find(isSrc);
    const refKey = gnd ? `${gnd.id}:0` : firstSrc ? `${firstSrc.id}:1` : null;
    let N = 0;
    keys.forEach((k) => {
      nid[k] = k === refKey ? -1 : N++;
    });
    const srcs = comps.filter((c) => isV(c) && !c.burnt);
    const NN = N + srcs.length;
    if (NN === 0) return;

    const nd = (c: CircuitComp, t: number) => nid[`${c.id}:${t}`] ?? -1;
    const wn = (w: CircuitWire, s: 'a' | 'b') => nid[`${w[s][0]}:${w[s][1]}`] ?? -1;
    const vv = (X: Float64Array, i: number) => (i < 0 ? 0 : X[i]);
    const G = (A: Float64Array[], a: number, z: number, g: number) => {
      if (a >= 0) A[a][a] += g;
      if (z >= 0) A[z][z] += g;
      if (a >= 0 && z >= 0) {
        A[a][z] -= g;
        A[z][a] -= g;
      }
    };
    const Ic = (b: Float64Array, a: number, z: number, i: number) => {
      if (a >= 0) b[a] -= i;
      if (z >= 0) b[z] += i;
    };

    const mpos = (c: CircuitComp) =>
      c.x + (c.p.move ? c.p.amp * Math.sin(2 * Math.PI * c.p.f * simTimeRef.current) : 0);

    const fieldAt = (x: number, y: number, earth: boolean): [number, number] => {
      let bx = 0;
      let by = 0;
      comps.forEach((c) => {
        if (c.type !== 'magnet' && c.type !== 'em') return;
        const a = (c.rot * Math.PI) / 2;
        const s =
          c.type === 'magnet'
            ? c.p.s
            : run && !c.burnt
              ? ((c.i || 0) * c.p.n) / 50
              : 0;
        if (!s) return;
        const mx = Math.cos(a) * s;
        const my = Math.sin(a) * s;
        const px = c.type === 'magnet' ? mpos(c) : c.x;
        const dx = x - px;
        const dy = y - c.y;
        const r = Math.sqrt(dx * dx + dy * dy + 900);
        const ux = dx / r;
        const uy = dy / r;
        const md = mx * ux + my * uy;
        const r3 = r * r * r;
        bx += (5e5 * (3 * md * ux - mx)) / r3;
        by += (5e5 * (3 * md * uy - my)) / r3;
      });
      if (earth) by -= 0.15;
      return [bx, by];
    };

    // Reed switch & Compass update
    comps.forEach((c) => {
      if (c.type === 'reed') {
        const B = fieldAt(c.x, c.y, false);
        c.auto = Math.hypot(B[0], B[1]) >= c.p.th ? 1 : 0;
      } else if (c.type === 'compass') {
        const B = fieldAt(c.x, c.y, true);
        const tg = (Math.atan2(B[0], -B[1]) * 180) / Math.PI;
        c.ang += ((((tg - c.ang) % 360) + 540) % 360 - 180) * 0.25;
      }
    });

    // Faraday EMF on generator coils
    const KE = 0.06;
    const D0 = 120;
    srcs.forEach((c) => {
      if (c.type === 'gencoil') {
        let E = 0;
        comps.forEach((m) => {
          if (m.type !== 'magnet') return;
          const d = mpos(m) - c.x;
          const dy = m.y - c.y;
          const r2 = (d * d + dy * dy) / (D0 * D0);
          const v =
            (m.p.move ? m.p.amp * 2 * Math.PI * m.p.f * Math.cos(2 * Math.PI * m.p.f * simTimeRef.current) : 0) +
            (m.vdrag || 0);
          const co = Math.cos((m.rot * Math.PI) / 2);
          E += ((KE * c.p.n * m.p.s * co * 3 * d) / (D0 * D0) / Math.pow(1 + r2, 2.5)) * v;
        });
        c.emf = Math.max(-50, Math.min(50, E));
      }
    });

    const hasDiodes = comps.some((c) => DIO.has(c.type) && !c.burnt);
    let X: Float64Array = new Float64Array(NN);

    const dpar = (c: CircuitComp): [number, number] =>
      c.type === 'led' ? [0.0517, 1e-18] : c.type === 'solar' ? [0.207, 1e-12] : [0.0259, 1e-12];
    const phOf = (c: CircuitComp) =>
      c.type === 'solar' || c.type === 'photod' ? (c.p.isc * c.p.light) / 100 : 0;

    for (let it = 0; it < (hasDiodes ? 35 : 1); it++) {
      const A = Array.from({ length: NN }, () => new Float64Array(NN));
      const b = new Float64Array(NN);
      for (let i = 0; i < N; i++) A[i][i] = 1e-9;

      comps.forEach((c) => {
        c.g = 0;
        c.Is = 0;
        if (NOS.has(c.type)) return;
        const a = nd(c, 0);
        const z = nd(c, 1);
        const p = c.p;
        if (c.burnt) {
          c.g = 1e-9;
          G(A, a, z, 1e-9);
          return;
        }
        switch (c.type) {
          case 'res':
          case 'bulb':
          case 'motor':
          case 'em':
            c.g = 1 / Math.max(0.05, p.r);
            break;
          case 'ldr':
            c.g = 1 / ldrR(c);
            break;
          case 'ntc':
            c.g = 1 / ntcR(c);
            break;
          case 'fuse':
          case 'am':
            c.g = 100;
            break;
          case 'rheo':
            c.g = 1 / Math.max(0.1, (p.rmax * p.pos) / 100);
            break;
          case 'vm':
            c.g = 1e-7;
            break;
          case 'switch':
            c.g = p.closed ? 1000 : 1e-9;
            break;
          case 'reed':
            c.g = c.auto ? 1000 : 1e-9;
            break;
          case 'cap':
            c.g = (p.c * 1e-6) / DT;
            c.Is = -c.g * c.st.v;
            break;
          case 'ind':
            c.g = DT / (p.l * 1e-3);
            c.Is = c.st.i;
            break;
          case 'led':
          case 'diode':
          case 'solar':
          case 'photod': {
            const [nv, I0] = dpar(c);
            const e = Math.exp(Math.min(40, c.st.vd / nv));
            c.g = (I0 / nv) * e + 1e-9;
            c.Is = I0 * (e - 1) - c.g * c.st.vd - phOf(c);
            break;
          }
        }
        if (c.g) {
          G(A, a, z, c.g);
          Ic(b, a, z, c.Is);
        }
      });

      srcs.forEach((c, k) => {
        const a = nd(c, 0);
        const z = nd(c, 1);
        const r = N + k;
        const p = c.p;
        const E =
          c.type === 'ac'
            ? p.v * Math.sin(2 * Math.PI * p.f * simTimeRef.current)
            : c.type === 'gencoil'
              ? c.emf
              : p.v;
        if (a >= 0) {
          A[a][r] += 1;
          A[r][a] += 1;
        }
        if (z >= 0) {
          A[z][r] -= 1;
          A[r][z] -= 1;
        }
        A[r][r] -= p.r || 0.1;
        b[r] = E;
      });

      wires.forEach((w) => G(A, wn(w, 'a'), wn(w, 'b'), 1000));
      X = solveLinear(A, b);

      let ok = true;
      if (hasDiodes) {
        comps.forEach((c) => {
          if (DIO.has(c.type) && !c.burnt) {
            const [nv, I0] = dpar(c);
            const lim2 = nv * Math.log(100 / I0);
            const v = Math.min(vv(X, nd(c, 0)) - vv(X, nd(c, 1)), lim2);
            if (Math.abs(v - c.st.vd) > 1e-5) ok = false;
            c.st.vd += Math.max(-0.3, Math.min(0.3, v - c.st.vd));
          }
        });
      }
      if (ok) break;
    }

    comps.forEach((c) => {
      if (NOS.has(c.type)) return;
      const v = vv(X, nd(c, 0)) - vv(X, nd(c, 1));
      const k = srcs.indexOf(c);
      const i = isV(c) ? (k < 0 ? 0 : X[N + k]) : c.g * v + c.Is;
      if (c.type === 'cap') c.st.v = v;
      if (c.type === 'ind') c.st.i = i;
      const m = c.m;
      const a = 0.015;
      c.v = v;
      c.i = i;
      c.pw = v * i;
      m.v2 += (v * v - m.v2) * a;
      m.i2 += (i * i - m.i2) * a;
      m.pa += (c.pw - m.pa) * a;
      m.vs += (v - m.vs) * a;
      m.is += (i - m.is) * a;

      if (c.type === 'motor' && !c.burnt) {
        c.angm = (c.angm + Math.max(-28, Math.min(28, i * 400))) % 360;
      }

      if (!c.burnt) {
        let ratio = 0;
        const p = c.p;
        if (['res', 'bulb', 'rheo', 'ldr', 'ntc', 'motor', 'em'].includes(c.type)) {
          ratio = Math.abs(c.pw) / (p.w || 1);
        } else if (c.type === 'fuse') {
          ratio = (i * i) / (p.a * p.a);
        } else if (['led', 'diode', 'battery', 'ac', 'ind', 'am', 'solar', 'photod', 'gencoil'].includes(c.type)) {
          ratio = (i * i) / ((p.maxA || 1) * (p.maxA || 1));
        } else if (c.type === 'cap' || c.type === 'vm') {
          ratio = (v * v) / ((p.vmax || 50) * (p.vmax || 50));
        }
        c.heat = Math.max(0, c.heat + (ratio - 1) * DT * 25);
        if (c.heat >= 1) {
          c.burnt = true;
          c.fire = performance.now();
          addLog(
            c.type === 'fuse'
              ? `انصهر الفيوز (${TY[c.type].n} #${c.id}) عند ${fmt(i, 'A')}`
              : `احترق ${TY[c.type].n} #${c.id} بسبب تجاوز الحد!`,
          );
        }
      }
    });

    wires.forEach((w) => {
      w.i = 1000 * (vv(X, wn(w, 'a')) - vv(X, wn(w, 'b')));
      const a = Math.abs(w.i);
      if (a > 1e-5) {
        w.ph += (w.i > 0 ? 1 : -1) * (electronFlow ? -1 : 1) * Math.min(6, 0.8 + Math.log10(1 + a * 1e3));
      }
    });
    simTimeRef.current += DT;
  }, [addLog, electronFlow, run]);

  useEffect(() => {
    let raf = 0;
    let frame = 0;
    const loop = () => {
      if (run) {
        for (let s = 0; s < 10; s++) stepPhysics();
        const selComp = compsRef.current.find((c) => c.id === selId) || compsRef.current[0];
        if (selComp && frame % 2 === 0) {
          waveBufRef.current.push({
            t: simTimeRef.current * 1000,
            v: selComp.v || 0,
            i: selComp.i || 0,
            p: selComp.pw || 0,
          });
          if (waveBufRef.current.length > 90) waveBufRef.current.shift();
        }
      }
      frame++;
      if (frame % 3 === 0) {
        setTickRender((x) => x + 1);
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [run, selId, stepPhysics]);

  // Draw live waveform canvas (zero Chart.js CDN)
  useEffect(() => {
    const cv = waveCanvasRef.current;
    if (!cv) return;
    const w = (cv.width = Math.max(240, cv.clientWidth));
    const h = (cv.height = 110);
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a1119';
    ctx.fillRect(0, 0, w, h);

    const buf = waveBufRef.current;
    if (buf.length < 2) return;

    const maxV = Math.max(1, ...buf.map((b) => Math.abs(b.v)));
    const maxI = Math.max(0.05, ...buf.map((b) => Math.abs(b.i)));

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const drawSeries = (vals: number[], maxVal: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      vals.forEach((val, idx) => {
        const x = (idx / (buf.length - 1)) * w;
        const y = h / 2 - (val / maxVal) * (h * 0.42);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };

    drawSeries(
      buf.map((b) => b.v),
      maxV,
      '#4ea8ff',
    );
    drawSeries(
      buf.map((b) => b.i),
      maxI,
      '#ff6b6b',
    );
  }, [tickRender]);

  // Board viewBox & pointer coordinate conversion (zoom + pan aware)
  const vbW = 900 / boardZoom;
  const vbH = 520 / boardZoom;
  const vbX = Math.max(0, Math.min(900 - vbW, boardPan.x));
  const vbY = Math.max(0, Math.min(520 - vbH, boardPan.y));

  const toBoardPt = (clientX: number, clientY: number) => {
    const svg = boardRef.current;
    if (!svg) return { x: 450, y: 260 };
    const rect = svg.getBoundingClientRect();
    return {
      x: vbX + ((clientX - rect.left) / rect.width) * vbW,
      y: vbY + ((clientY - rect.top) / rect.height) * vbH,
    };
  };

  const findNearestTerminal = (pt: { x: number; y: number }, exclude: [number, number] | null): [number, number] | null => {
    let best: [number, number] | null = null;
    let bestDist = 42 / Math.sqrt(boardZoom);
    for (const c of compsRef.current) {
      const cnt = nTerminals(c.type);
      for (let t = 0; t < cnt; t++) {
        if (exclude && exclude[0] === c.id && exclude[1] === t) continue;
        const [tx, ty] = termPos(c, t);
        const d = Math.hypot(pt.x - tx, pt.y - ty);
        if (d < bestDist) {
          bestDist = d;
          best = [c.id, t];
        }
      }
    }
    return best;
  };

  const findComp = (id: number) => compsRef.current.find((c) => c.id === id);

  const connectWire = useCallback(
    (aId: number, aTerm: number, bId: number, bTerm: number) => {
      if (aId === bId && aTerm === bTerm) return;
      const exists = wiresRef.current.some(
        (w) =>
          (w.a[0] === aId && w.a[1] === aTerm && w.b[0] === bId && w.b[1] === bTerm) ||
          (w.b[0] === aId && w.b[1] === aTerm && w.a[0] === bId && w.a[1] === bTerm),
      );
      if (exists) return;
      let chosen = wireCol;
      if (chosen === 'auto') {
        const ca = findComp(aId);
        const cb = findComp(bId);
        if ((ca && TY[ca.type].pol && aTerm === 0) || (cb && TY[cb.type].pol && bTerm === 0)) chosen = RED;
        else if ((ca && TY[ca.type].pol && aTerm === 1) || (cb && TY[cb.type].pol && bTerm === 1)) chosen = BLK;
        else chosen = GRY;
      }
      wiresRef.current.push({ a: [aId, aTerm], b: [bId, bTerm], i: 0, ph: 0, col: chosen });
      addLog('تم توصيل سلك بين الطرفين بنجاح');
      setTickRender((t) => t + 1);
    },
    [addLog, wireCol],
  );

  const addComponent = (type: CompType) => {
    const idx = compsRef.current.length;
    const cx = vbX + vbW * 0.5 + ((idx % 4) - 1.5) * 48;
    const cy = vbY + vbH * 0.5 + ((Math.floor(idx / 4) % 3) - 1) * 48;
    const nc = makeComp(
      type,
      Math.max(85, Math.min(815, Math.round(cx / 10) * 10)),
      Math.max(70, Math.min(450, Math.round(cy / 10) * 10)),
    );
    compsRef.current.push(nc);
    setSelId(nc.id);
    setSelWireIdx(null);
    setMobilePaletteOpen(false);
    addLog(`تمت إضافة: ${TY[type].n}`);
    setTickRender((t) => t + 1);
  };

  const deleteSelected = useCallback(() => {
    if (selId !== null) {
      wiresRef.current = wiresRef.current.filter((w) => w.a[0] !== selId && w.b[0] !== selId);
      compsRef.current = compsRef.current.filter((c) => c.id !== selId);
      setSelId(null);
      setTickRender((t) => t + 1);
    } else if (selWireIdx !== null) {
      wiresRef.current.splice(selWireIdx, 1);
      setSelWireIdx(null);
      setTickRender((t) => t + 1);
    }
  }, [selId, selWireIdx]);

  const rotateSelected = useCallback(() => {
    if (selId === null) return;
    const c = findComp(selId);
    if (c) {
      c.rot = (c.rot + 1) % 4;
      setTickRender((t) => t + 1);
    }
  }, [selId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        setRun((r) => !r);
      } else if (e.key.toLowerCase() === 'r') {
        rotateSelected();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      } else if (e.key === 'Escape') {
        setPendTerm(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteSelected, rotateSelected]);

  // Diagnostics & Analysis
  const diagnostics = useMemo(() => {
    void tickRender;
    const comps = compsRef.current;
    const wires = wiresRef.current;
    const msgs: Array<{ t: 'err' | 'warn' | 'tip' | 'ok'; m: string }> = [];
    if (!comps.length) {
      msgs.push({ t: 'warn', m: 'اللوحة فارغة: أضف أجهزة ثم صلها بأسلاك.' });
      return msgs;
    }
    if (!comps.some(isSrc)) msgs.push({ t: 'err', m: 'لا يوجد مصدر طاقة (بطارية أو مصدر AC أو خلية شمسية).' });
    if (!comps.some((c) => c.type === 'gnd')) {
      msgs.push({ t: 'tip', m: 'يُفضّل وضع أرضي (GND) عند القطب السالب كمرجع 0V.' });
    }
    const used = new Set<string>();
    wires.forEach((w) => {
      used.add(`${w.a[0]}:${w.a[1]}`);
      used.add(`${w.b[0]}:${w.b[1]}`);
    });
    comps.forEach((c) => {
      if (NOS.has(c.type)) return;
      for (let t = 0; t < nTerminals(c.type); t++) {
        if (!used.has(`${c.id}:${t}`)) {
          msgs.push({ t: 'warn', m: `${TY[c.type].n} #${c.id}: طرف غير موصول.` });
          break;
        }
      }
    });
    comps
      .filter((c) => c.burnt)
      .forEach((c) => msgs.push({ t: 'err', m: `${TY[c.type].n} #${c.id} محترق — اضغط «إصلاح» بعد معالجة السبب.` }));
    if (!msgs.some((m) => m.t === 'err' || m.t === 'warn')) {
      msgs.push({ t: 'ok', m: 'التوصيل سليم وجاهز للمحاكاة.' });
    }
    return msgs;
  }, [tickRender]);

  const selComp = selId !== null ? compsRef.current.find((c) => c.id === selId) : null;

  const routePoints = (w: CircuitWire): Array<[number, number]> => {
    const ca = findComp(w.a[0]);
    const cb = findComp(w.b[0]);
    if (!ca || !cb) return [[0, 0], [0, 0]];
    const a = termPos(ca, w.a[1]);
    const b = termPos(cb, w.b[1]);
    const oa = termDir(ca, w.a[1]);
    const ob = termDir(cb, w.b[1]);
    const p1: [number, number] = [a[0] + oa[0] * 18, a[1] + oa[1] * 18];
    const p2: [number, number] = [b[0] + ob[0] * 18, b[1] + ob[1] * 18];
    return [a, p1, [p1[0], p2[1]], p2, b];
  };

  let totalGen = 0;
  let totalUse = 0;
  compsRef.current.forEach((c) => {
    if (NOS.has(c.type) || c.burnt) return;
    if (isSrc(c)) totalGen -= c.m.pa;
    else totalUse += c.m.pa;
  });

  const paletteGroups: Array<{ cat: 'src' | 'load' | 'ctrl' | 'mag'; label: string; types: CompType[] }> = [
    { cat: 'src', label: 'مصادر الطاقة', types: ['battery', 'ac', 'solar', 'gencoil'] },
    { cat: 'load', label: 'الأحمال والمكونات', types: ['res', 'bulb', 'rheo', 'led', 'diode', 'cap', 'ind', 'motor'] },
    { cat: 'ctrl', label: 'التحكم والحماية', types: ['switch', 'fuse', 'reed', 'ldr', 'ntc', 'photod'] },
    { cat: 'mag', label: 'المغناطيس والقياس', types: ['magnet', 'em', 'compass', 'vm', 'am', 'gnd'] },
  ];

  const filteredPaletteTypes =
    paletteCat === 'all'
      ? paletteGroups.flatMap((g) => g.types)
      : paletteGroups.find((g) => g.cat === paletteCat)?.types || [];

  const renderPaletteGlyph = (t: CompType) => {
    switch (t) {
      case 'battery':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <rect x="2" y="4" width="10" height="14" rx="2" fill="#d97706" />
            <rect x="12" y="4" width="22" height="14" rx="2" fill="#2563eb" />
            <text x="23" y="14" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">V</text>
          </svg>
        );
      case 'ac':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <rect x="2" y="3" width="32" height="16" rx="4" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
            <path d="M7 11 Q12 4 18 11 T29 11" fill="none" stroke="#34d399" strokeWidth="2" />
          </svg>
        );
      case 'bulb':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <circle cx="18" cy="11" r="8" fill="#fef08a" stroke="#f59e0b" strokeWidth="2" />
            <path d="M14 14 L18 8 L22 14" fill="none" stroke="#d97706" strokeWidth="1.8" />
          </svg>
        );
      case 'res':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <line x1="2" y1="11" x2="34" y2="11" stroke="#94a3b8" strokeWidth="2" />
            <rect x="8" y="6" width="20" height="10" rx="3" fill="#d9b98a" />
            <rect x="12" y="6" width="3" height="10" fill="#b91c1c" />
            <rect x="20" y="6" width="3" height="10" fill="#1e293b" />
          </svg>
        );
      case 'switch':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <circle cx="8" cy="14" r="3" fill="#e2e8f0" />
            <circle cx="28" cy="14" r="3" fill="#e2e8f0" />
            <line x1="8" y1="14" x2="26" y2="5" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case 'magnet':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <rect x="3" y="4" width="15" height="14" rx="2" fill="#2563eb" />
            <rect x="18" y="4" width="15" height="14" rx="2" fill="#dc2626" />
            <text x="10.5" y="14" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">S</text>
            <text x="25.5" y="14" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">N</text>
          </svg>
        );
      case 'compass':
        return (
          <svg viewBox="0 0 36 22" className="w-7 h-5 shrink-0">
            <circle cx="18" cy="11" r="9" fill="#f8fafc" stroke="#475569" strokeWidth="1.8" />
            <polygon points="18,4 21,11 15,11" fill="#dc2626" />
            <polygon points="18,18 21,11 15,11" fill="#334155" />
          </svg>
        );
      default:
        return (
          <span
            className="flex h-6 w-7 items-center justify-center rounded-md text-[10px] font-extrabold text-slate-950 shrink-0"
            style={{ backgroundColor: DEF_COLOR[t] }}
          >
            {t === 'vm' ? 'V' : t === 'am' ? 'A' : t === 'gnd' ? '⏚' : t === 'led' ? 'LED' : t === 'cap' ? 'C' : t === 'ind' ? 'L' : '⚡'}
          </span>
        );
    }
  };

  const renderInspectorContent = () => (
    <>
      <div className="grid grid-cols-4 border-b border-slate-800 p-1 gap-1 text-[11px] font-bold shrink-0">
        {(
          [
            ['props', 'الخصائص', <Cpu className="w-3.5 h-3.5" />],
            ['meters', 'القياسات', <Activity className="w-3.5 h-3.5" />],
            ['laws', 'القوانين', <BookOpen className="w-3.5 h-3.5" />],
            ['check', 'الفحص', <AlertTriangle className="w-3.5 h-3.5" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSideTab(id)}
            className={`flex min-h-[38px] items-center justify-center gap-1 rounded-lg py-1.5 cursor-pointer ${
              sideTab === id ? 'bg-sky-600 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto xl-scroll p-3 space-y-3 text-xs">
        {sideTab === 'props' && (
          <>
            {selComp ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                  <div className="font-extrabold text-sm text-sky-300">
                    {TY[selComp.type].n} #{selComp.id} {selComp.burnt ? '(محترق)' : ''}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300 leading-relaxed">{INFO[selComp.type][0]}</p>
                  <div dir="ltr" className="mt-1 text-[11px] font-mono-num text-amber-300">
                    {INFO[selComp.type][1]}
                  </div>
                </div>

                {TY[selComp.type].f.map((f) => {
                  const val = selComp.p[f.k];
                  if (f.ty === 'b') {
                    return (
                      <label key={f.k} className="flex min-h-[44px] items-center justify-between rounded-lg bg-slate-900 px-3 py-2 border border-slate-800 cursor-pointer">
                        <span>{f.l}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => {
                            selComp.p[f.k] = e.target.checked;
                            setTickRender((t) => t + 1);
                          }}
                          className="h-5 w-5 accent-sky-500"
                        />
                      </label>
                    );
                  }
                  if (f.ty === 'c') {
                    return (
                      <label key={f.k} className="flex min-h-[44px] items-center justify-between rounded-lg bg-slate-900 px-3 py-2 border border-slate-800">
                        <span>{f.l}</span>
                        <input
                          type="color"
                          value={val}
                          onChange={(e) => {
                            selComp.p[f.k] = e.target.value;
                            setTickRender((t) => t + 1);
                          }}
                        />
                      </label>
                    );
                  }
                  const numVal = Number(val);
                  const mn = f.ty === 's' ? 0 : (f.mn ?? 0);
                  const mx = f.ty === 's' ? 100 : (f.mx ?? 100);
                  const step = f.step ?? (mx - mn) / 100;
                  const sliderVal = Math.min(mx, Math.max(mn, Number.isFinite(numVal) ? numVal : mn));
                  return (
                    <div key={f.k} className="rounded-lg bg-slate-900 p-2.5 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">
                          {f.l} {f.u ? `(${f.u})` : ''}
                        </span>
                        <input
                          type="number"
                          dir="ltr"
                          min={mn}
                          step={step}
                          value={Number.isFinite(numVal) ? numVal : 0}
                          onChange={(e) => {
                            const next = parseFloat(e.target.value);
                            if (Number.isFinite(next)) {
                              selComp.p[f.k] = Math.max(mn, next);
                              setTickRender((t) => t + 1);
                            }
                          }}
                          className="w-20 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-left font-mono-num text-xs font-bold text-sky-300 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                      <input
                        type="range"
                        min={mn}
                        max={mx}
                        step={step}
                        value={sliderVal}
                        onChange={(e) => {
                          selComp.p[f.k] = parseFloat(e.target.value);
                          setTickRender((t) => t + 1);
                        }}
                        className="w-full accent-sky-500 touch-manipulation cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3 text-slate-300 leading-relaxed space-y-1.5">
                <div className="font-bold text-sky-300">طريقة الاستخدام والتوصيل السريع:</div>
                <p>• لتوصيل سلك: المس أي دائرة طرف (+ أو −) واسحب بإصبعك للطرف الآخر، أو انقر على طرف ثم انقر على الطرف الثاني.</p>
                <p>• لتحريك عنصر: اسحب جسم العنصر إلى أي موضع على اللوحة.</p>
                <p>• لتعديل القيم: المس أي عنصر لتظهر خصائصه هنا فوراً.</p>
              </div>
            )}
          </>
        )}

        {sideTab === 'meters' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[11px] text-slate-400">القدرة المولّدة</div>
                <div className="font-mono-num text-sm font-bold text-emerald-400">{fmt(totalGen, 'W')}</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[11px] text-slate-400">القدرة المستهلكة</div>
                <div className="font-mono-num text-sm font-bold text-amber-300">{fmt(totalUse, 'W')}</div>
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>راسم الإشارة (V أزرق / I أحمر)</span>
                <span className="font-mono-num">{(simTimeRef.current * 1000).toFixed(0)} ms</span>
              </div>
              <canvas ref={waveCanvasRef} className="h-[110px] w-full rounded-xl border border-slate-800" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1 text-right">الجهاز</th>
                    <th className="py-1">V</th>
                    <th className="py-1">I</th>
                    <th className="py-1">P</th>
                  </tr>
                </thead>
                <tbody>
                  {compsRef.current
                    .filter((c) => !NOS.has(c.type))
                    .map((c) => (
                      <tr key={c.id} className="border-b border-slate-900">
                        <td className="py-1.5 font-semibold">{TY[c.type].n}</td>
                        <td className="py-1.5 text-center font-mono-num">{fmt(Math.sqrt(c.m.v2), 'V')}</td>
                        <td className="py-1.5 text-center font-mono-num">{fmt(Math.sqrt(c.m.i2), 'A')}</td>
                        <td className="py-1.5 text-center font-mono-num">{fmt(Math.abs(c.m.pa), 'W')}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {sideTab === 'laws' && (
          <div className="space-y-2.5">
            {LAWS.map((L, idx) => {
              const vals = lawVals[idx] || {};
              const results = L.calc(vals);
              return (
                <div key={L.t} className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 space-y-2">
                  <div className="font-bold text-sky-300">{L.t}</div>
                  <div dir="ltr" className="rounded bg-slate-950 px-2 py-1 font-mono-num text-[11px] text-amber-300">
                    {L.f}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {L.inputs.map((inp) => (
                      <label key={inp.k} className="text-[11px]">
                        <span className="text-slate-400">{inp.l}</span>
                        <input
                          type="number"
                          step="any"
                          value={vals[inp.k] ?? inp.d}
                          onChange={(e) => {
                            const nv = parseFloat(e.target.value) || 0;
                            setLawVals((prev) => ({
                              ...prev,
                              [idx]: { ...prev[idx], [inp.k]: nv },
                            }));
                          }}
                          className="mt-0.5 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="space-y-0.5 text-[11px] text-emerald-300">
                    {results.map(([label, val]) => (
                      <div key={label}>
                        {label}: <strong className="font-mono-num">{val}</strong>
                      </div>
                    ))}
                  </div>
                  {L.pre && (
                    <button
                      type="button"
                      onClick={() => {
                        const arr = L.inputs.map((inp) => vals[inp.k] || inp.d);
                        loadPreset(L.pre!, arr);
                        setMobileInspectorOpen(false);
                      }}
                      className="w-full min-h-[40px] rounded-lg bg-sky-700 py-1.5 text-[11px] font-bold text-white hover:bg-sky-600 cursor-pointer"
                    >
                      ابْنِ الدائرة بهذه القيم
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {sideTab === 'check' && (
          <div className="space-y-2">
            {diagnostics.map((d, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-2.5 text-xs ${
                  d.t === 'err'
                    ? 'border-rose-700 bg-rose-950/60 text-rose-200'
                    : d.t === 'warn'
                      ? 'border-amber-700 bg-amber-950/60 text-amber-200'
                      : d.t === 'ok'
                        ? 'border-emerald-700 bg-emerald-950/60 text-emerald-200'
                        : 'border-sky-800 bg-sky-950/50 text-sky-200'
                }`}
              >
                {d.m}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-900 text-slate-100">
      {/* Circuit Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRun((r) => !r)}
            className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold cursor-pointer ${
              run ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'
            }`}
          >
            {run ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{run ? 'إيقاف' : 'تشغيل'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWireMode((w) => !w);
              setPendTerm(null);
              setSnapTerm(null);
            }}
            className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 py-1.5 font-bold cursor-pointer ${
              wireMode ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Unplug className="w-4 h-4" />
            <span>{wireMode ? 'التوصيل باللمس مُفعّل' : 'توصيل سلك'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              simTimeRef.current = 0;
              waveBufRef.current = [];
              compsRef.current.forEach((c) => {
                c.burnt = false;
                c.heat = 0;
                c.st = { v: 0, i: 0, vd: 0 };
                c.m = { v: 0, i: 0, v2: 0, i2: 0, pa: 0, vs: 0, is: 0 };
              });
              setTickRender((t) => t + 1);
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 hover:bg-slate-700 cursor-pointer"
            title="إعادة تشغيل"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">إعادة</span>
          </button>

          <select
            value={wireCol}
            onChange={(e) => setWireCol(e.target.value)}
            className="hidden sm:block h-[38px] rounded-lg border border-slate-700 bg-slate-800 px-2 text-xs text-white"
            aria-label="لون السلك"
          >
            <option value="auto">لون السلك: تلقائي</option>
            {WIRE_COLORS.map(([label, hex]) => (
              <option key={hex} value={hex}>
                {label}
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) loadPreset(e.target.value);
              e.target.value = '';
            }}
            className="h-[38px] max-w-[145px] sm:max-w-none rounded-lg border border-slate-700 bg-slate-800 px-2 text-xs text-white"
            aria-label="دوائر جاهزة"
          >
            <option value="">دوائر جاهزة ({Object.keys(PRESETS).length})...</option>
            {Object.entries(PRESETS).map(([k, p]) => (
              <option key={k} value={k}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setElectronFlow((f) => !f)}
            className="hidden md:inline-flex min-h-[38px] items-center rounded-lg bg-slate-800 px-2.5 text-[11px] hover:bg-slate-700 cursor-pointer"
          >
            {electronFlow ? 'الإلكترونات (− → +)' : 'التيار (+ → −)'}
          </button>
          <button
            type="button"
            onClick={saveToStorage}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-sky-700 px-2.5 font-bold hover:bg-sky-600 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline">حفظ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              compsRef.current = [];
              wiresRef.current = [];
              setSelId(null);
              setSelWireIdx(null);
              setPendTerm(null);
              setSnapTerm(null);
              setTickRender((t) => t + 1);
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-rose-800/80 px-2.5 hover:bg-rose-700 cursor-pointer"
            title="تفريغ اللوحة"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">تفريغ</span>
          </button>
        </div>
      </div>

      {/* Quick Presets & Power Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[11px] overflow-x-auto xl-ribbon-scroll shrink-0">
        <div className="flex items-center gap-1 shrink-0">
          {(
            [
              ['ohm', 'قانون أوم'],
              ['ser3', 'التوالي'],
              ['bulbs2', 'التوازي'],
              ['emc', 'مغناطيس وبوصلة'],
              ['ind', 'تحريض فاراداي'],
              ['rc', 'شحن المكثف'],
              ['div', 'مقسم الجهد'],
              ['diode_circuit', 'الثنائي Diode'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => loadPreset(k)}
              className="min-h-[32px] rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 font-bold text-slate-200 hover:border-sky-500 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2.5 shrink-0 font-mono-num text-[11px]">
          <span className="text-emerald-400 font-bold">المولّد: {fmt(totalGen, 'W')}</span>
          <span className="text-amber-300 font-bold">المستهلك: {fmt(totalUse, 'W')}</span>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        {/* Desktop Component Palette Sidebar (Wide, 2-Column Visual Touch Cards) */}
        <div className="hidden lg:flex lg:flex-col w-60 shrink-0 border-l border-slate-800 bg-slate-950 min-h-0">
          <div className="p-2 border-b border-slate-800 space-y-2 shrink-0">
            <div className="text-xs font-extrabold text-sky-300 px-1">لوحة الأجهزة والعناصر</div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', 'الكل'],
                  ['src', 'مصادر'],
                  ['load', 'أحمال'],
                  ['ctrl', 'تحكم'],
                  ['mag', 'مغناطيس/قياس'],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPaletteCat(cat)}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                    paletteCat === cat ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto xl-scroll p-2 grid grid-cols-2 gap-1.5 content-start">
            {filteredPaletteTypes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addComponent(t)}
                className="flex flex-col items-center justify-center gap-1 min-h-[58px] rounded-xl border border-slate-800 bg-slate-900 p-2 text-center hover:border-sky-500 hover:bg-slate-800 cursor-pointer transition-colors"
                title={INFO[t][0]}
              >
                {renderPaletteGlyph(t)}
                <span className="text-[11px] font-bold leading-tight text-slate-200">{TY[t].n}</span>
              </button>
            ))}
          </div>
        </div>

        {/* SVG Circuit Canvas (Spacious on Mobile & Desktop) */}
        <div className="relative flex-1 min-h-[300px] overflow-hidden bg-[#0a1119]">
          <svg
            ref={boardRef}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="h-full w-full select-none touch-none"
            onPointerMove={(e) => {
              const pt = toBoardPt(e.clientX, e.clientY);
              setPointerBoard(pt);
              if (panDragRef.current) {
                const svg = boardRef.current;
                if (svg) {
                  const rect = svg.getBoundingClientRect();
                  const dx = ((e.clientX - panDragRef.current.startClientX) / rect.width) * vbW;
                  const dy = ((e.clientY - panDragRef.current.startClientY) / rect.height) * vbH;
                  setBoardPan({
                    x: Math.max(0, Math.min(900 - vbW, panDragRef.current.origX - dx)),
                    y: Math.max(0, Math.min(520 - vbH, panDragRef.current.origY - dy)),
                  });
                }
                return;
              }
              if (wireDragRef.current) {
                if (Math.hypot(pt.x - wireDragRef.current.startPt.x, pt.y - wireDragRef.current.startPt.y) > 10) {
                  wireDragRef.current.moved = true;
                }
                setSnapTerm(findNearestTerminal(pt, wireDragRef.current.start));
                return;
              }
              if (pendTerm) {
                setSnapTerm(findNearestTerminal(pt, pendTerm));
              }
              if (dragRef.current) {
                const c = findComp(dragRef.current.id);
                if (c) {
                  c.x = Math.max(50, Math.min(850, Math.round((pt.x - dragRef.current.dx) / 10) * 10));
                  c.y = Math.max(45, Math.min(475, Math.round((pt.y - dragRef.current.dy) / 10) * 10));
                  setTickRender((t) => t + 1);
                }
              }
            }}
            onPointerUp={(e) => {
              panDragRef.current = null;
              if (wireDragRef.current) {
                const { start, moved } = wireDragRef.current;
                const pt = toBoardPt(e.clientX, e.clientY);
                const target = findNearestTerminal(pt, start);
                wireDragRef.current = null;
                if (moved && target) {
                  connectWire(start[0], start[1], target[0], target[1]);
                  setPendTerm(null);
                  setSnapTerm(null);
                }
              }
              dragRef.current = null;
            }}
            onPointerCancel={() => {
              panDragRef.current = null;
              wireDragRef.current = null;
              dragRef.current = null;
            }}
            onPointerDown={(e) => {
              if (e.target === boardRef.current || (e.target as SVGElement).dataset.bg === '1') {
                setSelId(null);
                setSelWireIdx(null);
                if (!wireMode) {
                  setPendTerm(null);
                  setSnapTerm(null);
                }
                if (boardZoom > 1) {
                  panDragRef.current = {
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: vbX,
                    origY: vbY,
                  };
                }
              }
            }}
          >
            {/* Background Grid */}
            <defs>
              <pattern id="cktGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#142030" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="900" height="520" fill="url(#cktGrid)" data-bg="1" />

            {/* Wires + Current Flow Dots */}
            {wiresRef.current.map((w, idx) => {
              const pts = routePoints(w);
              const d = 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');
              const isSelected = selWireIdx === idx;
              const segLens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
              const totalLen = segLens.reduce((a, b) => a + b, 0);
              const dots: Array<[number, number]> = [];
              if (run && Math.abs(w.i) > 1e-5 && totalLen > 4) {
                for (let q = ((w.ph % 22) + 22) % 22; q < totalLen; q += 22) {
                  let rem = q;
                  for (let i = 0; i < segLens.length; i++) {
                    if (rem <= segLens[i] && segLens[i] > 0) {
                      const f = rem / segLens[i];
                      dots.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]);
                      break;
                    }
                    rem -= segLens[i];
                  }
                }
              }
              return (
                <g
                  key={idx}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (pendTerm) {
                      const pt = toBoardPt(e.clientX, e.clientY);
                      const j = makeComp('jn', Math.round(pt.x / 10) * 10, Math.round(pt.y / 10) * 10);
                      compsRef.current.push(j);
                      const oldB = w.b;
                      w.b = [j.id, 0];
                      wiresRef.current.push({ a: [j.id, 0], b: oldB, i: 0, ph: 0, col: w.col });
                      connectWire(pendTerm[0], pendTerm[1], j.id, 0);
                      setPendTerm(null);
                      setSnapTerm(null);
                    } else {
                      setSelWireIdx(idx);
                      setSelId(null);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <path
                    d={d}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeOpacity={isSelected ? 0.7 : 0.28}
                    strokeWidth={isSelected ? 11 : 7.5}
                    strokeLinejoin="round"
                  />
                  <path d={d} fill="none" stroke={w.col} strokeWidth={4.8} strokeLinejoin="round" />
                  <path d={d} fill="none" stroke="transparent" strokeWidth={24} />
                  {dots.map(([dx, dy], di) => (
                    <circle key={di} cx={dx} cy={dy} r={3.2} fill={electronFlow ? '#55b8ff' : '#ffe14d'} />
                  ))}
                </g>
              );
            })}

            {/* Pending Wire Line with Magnetic Snap */}
            {pendTerm && (() => {
              const ca = findComp(pendTerm[0]);
              if (!ca) return null;
              const [ax, ay] = termPos(ca, pendTerm[1]);
              let tx = pointerBoard.x;
              let ty = pointerBoard.y;
              if (snapTerm) {
                const cb = findComp(snapTerm[0]);
                if (cb) [tx, ty] = termPos(cb, snapTerm[1]);
              }
              return (
                <line
                  x1={ax}
                  y1={ay}
                  x2={tx}
                  y2={ty}
                  stroke={snapTerm ? '#34d399' : '#ffc94d'}
                  strokeWidth={snapTerm ? 4 : 3}
                  strokeDasharray={snapTerm ? undefined : '7 5'}
                />
              );
            })()}

            {/* Components */}
            {compsRef.current.map((c) => {
              const mx =
                c.type === 'magnet' && c.p.move
                  ? c.x + c.p.amp * Math.sin(2 * Math.PI * c.p.f * simTimeRef.current)
                  : c.x;
              const isSel = selId === c.id;
              const bulbGlow =
                run && !c.burnt && c.type === 'bulb' ? Math.min(1, Math.abs(c.m.pa) / (c.p.w || 5)) : 0;
              const ledGlow =
                run && !c.burnt && c.type === 'led' ? Math.min(1, Math.max(0, c.i) / 0.015) : 0;
              const baseColor = c.burnt ? '#262626' : c.tint || (c.type === 'led' ? c.p.col : DEF_COLOR[c.type]);

              return (
                <g key={c.id}>
                  {/* Component Body */}
                  {c.type !== 'jn' && (
                    <g
                      transform={`translate(${mx} ${c.y}) rotate(${c.rot * 90})`}
                      className="cursor-grab active:cursor-grabbing"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (wireMode && !pendTerm) {
                          setSelId(c.id);
                          return;
                        }
                        const pt = toBoardPt(e.clientX, e.clientY);
                        dragRef.current = { id: c.id, dx: pt.x - c.x, dy: pt.y - c.y };
                        setSelId(c.id);
                        setSelWireIdx(null);
                      }}
                      onDoubleClick={() => {
                        if (c.type === 'switch') {
                          c.p.closed = !c.p.closed;
                          setTickRender((t) => t + 1);
                        }
                      }}
                    >
                      <rect
                        x={-48}
                        y={-28}
                        width={96}
                        height={56}
                        rx={10}
                        fill="#172336"
                        stroke={isSel ? '#38bdf8' : '#334155'}
                        strokeWidth={isSel ? 2.8 : 1.5}
                      />

                      {c.type === 'battery' && (
                        <>
                          <rect x={-36} y={-18} width={22} height={36} rx={3} fill="#d97706" />
                          <rect x={-14} y={-18} width={50} height={36} rx={3} fill={baseColor} />
                          <text x={14} y={5} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>
                            {c.p.v}V
                          </text>
                        </>
                      )}

                      {c.type === 'ac' && (
                        <>
                          <rect x={-36} y={-18} width={72} height={36} rx={4} fill="#064e3b" />
                          <path d="M-26 0 Q-13 -16 0 0 T26 0" fill="none" stroke="#34d399" strokeWidth={2.5} />
                        </>
                      )}

                      {c.type === 'bulb' && (
                        <>
                          {bulbGlow > 0.02 && (
                            <circle cx={0} cy={-4} r={34} fill="#fde047" opacity={bulbGlow * 0.45} />
                          )}
                          <circle
                            cx={0}
                            cy={-4}
                            r={18}
                            fill={mixCol('#64748b', '#fef08a', bulbGlow)}
                            stroke="#cbd5e1"
                            strokeWidth={2}
                          />
                          <path d="M-7 10 V0 L-2 -6 L2 0 L7 -6 V10" fill="none" stroke="#f59e0b" strokeWidth={2} />
                        </>
                      )}

                      {c.type === 'led' && (
                        <>
                          {ledGlow > 0.02 && (
                            <circle cx={0} cy={-2} r={28} fill={c.p.col} opacity={ledGlow * 0.45} />
                          )}
                          <circle cx={0} cy={-2} r={14} fill={ledGlow > 0.05 ? c.p.col : '#475569'} stroke="#fff" strokeWidth={1.5} />
                          <text x={0} y={20} textAnchor="middle" fontSize={9} fill="#cbd5e1">
                            LED
                          </text>
                        </>
                      )}

                      {c.type === 'res' && (
                        <>
                          <rect x={-30} y={-12} width={60} height={24} rx={8} fill={baseColor} />
                          <rect x={-18} y={-12} width={5} height={24} fill="#b91c1c" />
                          <rect x={-5} y={-12} width={5} height={24} fill="#111827" />
                          <rect x={8} y={-12} width={5} height={24} fill="#b45309" />
                        </>
                      )}

                      {c.type === 'switch' && (
                        <>
                          <circle cx={-18} cy={4} r={4} fill="#e2e8f0" />
                          <circle cx={18} cy={4} r={4} fill="#e2e8f0" />
                          <line
                            x1={-18}
                            y1={4}
                            x2={18}
                            y2={c.p.closed ? 4 : -14}
                            stroke={c.p.closed ? '#34d399' : '#f87171'}
                            strokeWidth={4}
                            strokeLinecap="round"
                          />
                        </>
                      )}

                      {c.type === 'magnet' && (
                        <>
                          <rect x={-44} y={-18} width={44} height={36} rx={3} fill="#2563eb" />
                          <rect x={0} y={-18} width={44} height={36} rx={3} fill="#dc2626" />
                          <text x={-22} y={7} textAnchor="middle" fill="#fff" fontSize={18} fontWeight={800}>
                            S
                          </text>
                          <text x={22} y={7} textAnchor="middle" fill="#fff" fontSize={18} fontWeight={800}>
                            N
                          </text>
                        </>
                      )}

                      {c.type === 'compass' && (
                        <>
                          <circle cx={0} cy={0} r={22} fill="#f8fafc" stroke="#475569" strokeWidth={2.5} />
                          <g transform={`rotate(${c.ang})`}>
                            <polygon points="0,-16 5,0 -5,0" fill="#dc2626" />
                            <polygon points="0,16 5,0 -5,0" fill="#334155" />
                          </g>
                        </>
                      )}

                      {c.type === 'motor' && (
                        <>
                          <circle cx={0} cy={0} r={20} fill="#475569" stroke="#cbd5e1" strokeWidth={2} />
                          <g transform={`rotate(${c.angm})`}>
                            <line x1={-14} y1={0} x2={14} y2={0} stroke="#fde047" strokeWidth={3} />
                            <line x1={0} y1={-14} x2={0} y2={14} stroke="#fde047" strokeWidth={3} />
                          </g>
                          <circle cx={0} cy={0} r={7} fill="#0f172a" />
                        </>
                      )}

                      {!['battery', 'ac', 'bulb', 'led', 'res', 'switch', 'magnet', 'compass', 'motor'].includes(c.type) && (
                        <text x={0} y={5} textAnchor="middle" fill="#f8fafc" fontSize={12} fontWeight={700}>
                          {c.type === 'vm'
                            ? `V: ${fmt(c.v || 0, 'V')}`
                            : c.type === 'am'
                              ? `I: ${fmt(c.i || 0, 'A')}`
                              : c.type === 'gnd'
                                ? 'GND 0V'
                                : TY[c.type].n}
                        </text>
                      )}

                      {c.burnt && (
                        <text x={0} y={-20} textAnchor="middle" fontSize={22}>
                          🔥
                        </text>
                      )}
                    </g>
                  )}

                  {/* Terminals & Huge Touch Hitboxes (rendered above body so always easy to tap/drag) */}
                  {Array.from({ length: nTerminals(c.type) }, (_, t) => {
                    const [tx, ty] = termPos(c, t);
                    const pol = TY[c.type].pol;
                    const isPend = Boolean(pendTerm && pendTerm[0] === c.id && pendTerm[1] === t);
                    const isSnap = Boolean(snapTerm && snapTerm[0] === c.id && snapTerm[1] === t);
                    const isCandidate = Boolean(pendTerm && !isPend);
                    return (
                      <g key={t}>
                        {c.type !== 'jn' && (
                          <line x1={mx} y1={c.y} x2={tx} y2={ty} stroke="#94a3b8" strokeWidth={4.5} strokeLinecap="round" />
                        )}
                        {(isCandidate || isPend || isSnap || wireMode) && (
                          <circle
                            cx={tx}
                            cy={ty}
                            r={isSnap ? 23 : 19}
                            fill={isSnap ? '#34d399' : isPend ? '#fbbf24' : '#38bdf8'}
                            opacity={isSnap ? 0.35 : 0.2}
                            className="pointer-events-none"
                          />
                        )}
                        <circle
                          cx={tx}
                          cy={ty}
                          r={isSnap ? 16 : wireMode || pendTerm ? 14 : 11.5}
                          fill={pol ? (t ? '#1e293b' : '#dc2626') : '#f59e0b'}
                          stroke={isSnap || isPend ? '#34d399' : '#ffffff'}
                          strokeWidth={isSnap || isPend ? 3.2 : 2}
                          className="pointer-events-none"
                        />
                        {pol && (
                          <text x={tx} y={ty + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff" className="pointer-events-none">
                            {t ? '−' : '+'}
                          </text>
                        )}
                        {/* Large 47px+ Touch Target Circle */}
                        <circle
                          cx={tx}
                          cy={ty}
                          r={28}
                          fill="transparent"
                          className="cursor-crosshair"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            const pt = toBoardPt(e.clientX, e.clientY);
                            if (pendTerm) {
                              if (pendTerm[0] === c.id && pendTerm[1] === t) {
                                setPendTerm(null);
                                setSnapTerm(null);
                              } else {
                                connectWire(pendTerm[0], pendTerm[1], c.id, t);
                                setPendTerm(null);
                                setSnapTerm(null);
                              }
                            } else {
                              setPendTerm([c.id, t]);
                              setSelWireIdx(null);
                              wireDragRef.current = { start: [c.id, t], startPt: pt, moved: false };
                            }
                          }}
                        />
                      </g>
                    );
                  })}

                  {/* Readout Text Under Component */}
                  {c.type !== 'jn' && (
                    <g className="pointer-events-none">
                      <text x={mx} y={c.y + 42} textAnchor="middle" fontSize={11} fill="#cbd5e1" fontWeight={600}>
                        {c.name || TY[c.type].n}
                      </text>
                      {run && !NOS.has(c.type) && !c.burnt && (
                        <text x={mx} y={c.y + 56} textAnchor="middle" fontSize={10.5} fill="#6fe3a0" fontWeight={700}>
                          {fmt(c.v || 0, 'V')} | {fmt(c.i || 0, 'A')}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Zoom Controls (Top Right on Canvas) */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/90 p-1 shadow-lg">
            <button
              type="button"
              onClick={() => setBoardZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
              title="تكبير اللوحة"
              aria-label="تكبير اللوحة"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setBoardZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
              title="تصغير اللوحة"
              aria-label="تصغير اللوحة"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            {boardZoom > 1 && (
              <button
                type="button"
                onClick={() => {
                  setBoardZoom(1);
                  setBoardPan({ x: 0, y: 0 });
                }}
                className="flex h-9 items-center gap-1 rounded-lg bg-slate-800 px-2 text-[11px] font-bold hover:bg-slate-700 cursor-pointer"
                title="إعادة التمركز"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{Math.round(boardZoom * 100)}%</span>
              </button>
            )}
          </div>

          {/* Pending Wire Guidance Banner */}
          {pendTerm && (
            <div className="absolute top-2.5 left-2.5 right-36 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 flex items-center justify-between gap-2 rounded-xl border border-amber-500 bg-amber-950/95 px-3 py-1.5 text-xs font-bold text-amber-200 shadow-xl">
              <span className="truncate">🔌 المس الطرف الثاني (أو اسحب السلك إليه)</span>
              <button
                type="button"
                onClick={() => {
                  setPendTerm(null);
                  setSnapTerm(null);
                }}
                className="rounded-md bg-amber-500 px-2 py-0.5 text-slate-950 font-extrabold cursor-pointer shrink-0"
              >
                إلغاء
              </button>
            </div>
          )}

          {/* Quick Selection Toolbar */}
          {(selComp || selWireIdx !== null) && (
            <div className="absolute bottom-2.5 right-2.5 left-2.5 sm:left-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/95 px-2.5 py-1.5 text-xs shadow-xl">
              {selComp && (
                <>
                  <span className="font-extrabold text-sky-300 px-1">{TY[selComp.type].n}</span>
                  {selComp.type === 'switch' && (
                    <button
                      type="button"
                      onClick={() => {
                        selComp.p.closed = !selComp.p.closed;
                        setTickRender((t) => t + 1);
                      }}
                      className="min-h-[36px] rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      {selComp.p.closed ? 'فتح المفتاح' : 'إغلاق المفتاح'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={rotateSelected}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 hover:bg-slate-700 cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>تدوير</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSideTab('props');
                      setMobileInspectorOpen(true);
                    }}
                    className="lg:hidden inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1 font-bold text-white cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>تعديل القيمة</span>
                  </button>
                  {selComp.burnt && (
                    <button
                      type="button"
                      onClick={() => {
                        selComp.burnt = false;
                        selComp.heat = 0;
                        setTickRender((t) => t + 1);
                      }}
                      className="min-h-[36px] rounded-lg bg-amber-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      إصلاح
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={deleteSelected}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
            </div>
          )}

          {/* Events toast */}
          {eventsLog.length > 0 && !pendTerm && (
            <div className="pointer-events-none hidden sm:block absolute top-2.5 left-2.5 rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 text-[10.5px] text-sky-300 max-w-[260px]">
              {eventsLog[0]}
            </div>
          )}
        </div>

        {/* Desktop Right Side Inspector (>= 1024px) */}
        <aside className="hidden lg:flex w-[320px] shrink-0 flex-col border-r border-slate-800 bg-slate-950">
          {renderInspectorContent()}
        </aside>
      </div>

      {/* Mobile Touch Bottom Action Bar (< 1024px) */}
      <div className="lg:hidden flex items-center justify-between gap-1.5 border-t border-slate-800 bg-slate-950 px-2 py-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePaletteOpen(true)}
          className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-extrabold text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة أداة ({filteredPaletteTypes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSideTab('props');
            setMobileInspectorOpen(true);
          }}
          className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-100 cursor-pointer"
        >
          <Wrench className="w-4 h-4 text-sky-400" />
          <span>الخصائص والقياسات</span>
        </button>
      </div>

      {/* Mobile Side Drawer: Large Touch Component Toolbox */}
      {mobilePaletteOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-start">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" onClick={() => setMobilePaletteOpen(false)} />
          <aside className="relative z-10 flex h-full w-[90vw] max-w-[380px] flex-col bg-slate-950 text-white border-l border-slate-800 shadow-2xl safe-top-offset safe-bottom-offset">
            <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-3 shrink-0">
              <div className="font-extrabold text-sm text-sky-300">أضف جهازاً أو عنصراً إلى اللوحة</div>
              <button
                type="button"
                onClick={() => setMobilePaletteOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 cursor-pointer"
                aria-label="إغلاق لوحة الأدوات"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto p-2.5 border-b border-slate-800 shrink-0">
              {(
                [
                  ['all', 'الكل'],
                  ['src', 'مصادر'],
                  ['load', 'أحمال'],
                  ['ctrl', 'تحكم'],
                  ['mag', 'مغناطيس/قياس'],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPaletteCat(cat)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    paletteCat === cat ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300 border border-slate-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto xl-scroll p-3 grid grid-cols-2 gap-2 content-start">
              {filteredPaletteTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => addComponent(t)}
                  className="flex flex-col items-center justify-center gap-1.5 min-h-[68px] rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-center hover:border-sky-500 active:scale-[0.98] cursor-pointer"
                >
                  {renderPaletteGlyph(t)}
                  <span className="text-xs font-bold text-slate-100">{TY[t].n}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Side Drawer: Full-Height Inspector (Props / Meters / Laws / Diagnostics) */}
      {mobileInspectorOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" onClick={() => setMobileInspectorOpen(false)} />
          <aside className="relative z-10 flex h-full w-[90vw] max-w-[390px] flex-col bg-slate-950 text-white border-r border-slate-800 shadow-2xl safe-top-offset safe-bottom-offset">
            <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5 shrink-0">
              <div className="font-extrabold text-sm text-sky-300">خصائص الدائرة والقياسات</div>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 cursor-pointer"
                aria-label="إغلاق الخصائص"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderInspectorContent()}
          </aside>
        </div>
      )}
    </div>
  );
};
