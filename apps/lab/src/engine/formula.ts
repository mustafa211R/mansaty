import type { CellData, CellStyle, CondFormatRule, Sheet, Workbook } from '../types/excel';

export const NC = 26;
export const NR = 100;

export const colName = (n: number): string =>
  n < 26
    ? String.fromCharCode(65 + n)
    : String.fromCharCode(64 + Math.floor(n / 26)) + String.fromCharCode(65 + (n % 26));

export const K = (r: number, c: number): string => colName(c) + (r + 1);

export const pk = (s: string): [number, number] | null => {
  const m = /^\$?([A-Za-z]{1,2})\$?(\d+)$/.exec(s.trim());
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64;
  return [+m[2] - 1, c - 1];
};

export const mkSheet = (name: string): Sheet => ({
  name,
  cells: {},
  cw: {},
  rh: {},
  hidden: {},
  merges: [],
  cf: [],
  charts: [],
  freeze: 0,
});

export class XE {
  c: string;
  constructor(c: string) {
    this.c = c;
  }
}

const ERR = (c: string): never => {
  throw new XE(c);
};

export type CellScalar = number | string | boolean | XE;
export type EvalValue = CellScalar | CellScalar[][];

interface Token {
  t: 's' | 'q' | 'r' | 'n' | 'i' | 'o';
  v: string;
  ws: string;
}

type AstNode =
  | { t: 'n'; v: number }
  | { t: 'l'; v: string | boolean }
  | { t: 'f'; sh: string | null; r: number; c: number }
  | { t: 'g'; sh: string | null; r1: number; r2: number; c1: number; c2: number }
  | { t: 'u'; a: AstNode }
  | { t: 'b'; op: string; a: AstNode; b: AstNode }
  | { t: 'fn'; name: string; args: AstNode[] };

const TRE =
  /\s*(?:("(?:[^"]|"")*")|((?:'[^']+'|[A-Za-z_\u0600-\u06FF][\w\u0600-\u06FF.]*)!\$?[A-Za-z]{1,2}\$?\d+(?::\$?[A-Za-z]{1,2}\$?\d+)?)|(\$?[A-Za-z]{1,2}\$?\d+(?::\$?[A-Za-z]{1,2}\$?\d+)?(?![\w(]))|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_][\w.]*)|(<=|>=|<>|[-+*/^&=<>(),;:%]))/y;

export function toks(src: string): Token[] {
  const T: Token[] = [];
  let i = 0;
  while (i < src.length) {
    TRE.lastIndex = i;
    const m = TRE.exec(src);
    if (!m) {
      if (/^\s*$/.test(src.slice(i))) break;
      throw new XE('#NAME?');
    }
    i = TRE.lastIndex;
    const v = m[1] || m[2] || m[3] || m[4] || m[5] || m[6];
    const t: Token['t'] = m[1] ? 's' : m[2] ? 'q' : m[3] ? 'r' : m[4] ? 'n' : m[5] ? 'i' : 'o';
    T.push({ t, v, ws: m[0].slice(0, m[0].length - v.length) });
  }
  return T;
}

const astC = new Map<string, AstNode>();

export function parse(src: string): AstNode {
  const cached = astC.get(src);
  if (cached) return cached;
  const T = toks(src);
  let p = 0;
  const nx = () => T[p++];
  const isO = (o: string | string[]) =>
    Boolean(T[p] && T[p].t === 'o' && (Array.isArray(o) ? o.includes(T[p].v) : T[p].v === o));
  const B = (op: string, a: AstNode, b: AstNode): AstNode => ({ t: 'b', op, a, b });

  function cmp(): AstNode {
    let a = cat();
    while (isO(['=', '<>', '<', '>', '<=', '>='])) a = B(nx().v, a, cat());
    return a;
  }
  function cat(): AstNode {
    let a = add();
    while (isO('&')) {
      nx();
      a = B('&', a, add());
    }
    return a;
  }
  function add(): AstNode {
    let a = mul();
    while (isO(['+', '-'])) a = B(nx().v, a, mul());
    return a;
  }
  function mul(): AstNode {
    let a = pow();
    while (isO(['*', '/'])) a = B(nx().v, a, pow());
    return a;
  }
  function pow(): AstNode {
    let a = un();
    while (isO('^')) {
      nx();
      a = B('^', a, un());
    }
    return a;
  }
  function un(): AstNode {
    if (isO(['-', '+'])) {
      const o = nx().v;
      const a = un();
      return o === '-' ? { t: 'u', a } : a;
    }
    return post();
  }
  function post(): AstNode {
    let a = prim();
    while (isO('%')) {
      nx();
      a = B('/', a, { t: 'n', v: 100 });
    }
    return a;
  }
  function prim(): AstNode {
    const k = nx();
    if (!k) ERR('#VALUE!');
    if (k.t === 'n') return { t: 'n', v: parseFloat(k.v) };
    if (k.t === 's') return { t: 'l', v: k.v.slice(1, -1).replace(/""/g, '"') };
    if (k.t === 'r' || k.t === 'q') {
      let s = k.v;
      let sh: string | null = null;
      if (k.t === 'q') {
        const idx = s.lastIndexOf('!');
        sh = s.slice(0, idx).replace(/^'|'$/g, '');
        s = s.slice(idx + 1);
      }
      const [a, b] = s.split(':');
      const A = pk(a);
      if (!A) return ERR('#REF!');
      if (!b) return { t: 'f', sh, r: A[0], c: A[1] };
      const Bb = pk(b);
      if (!Bb) return ERR('#REF!');
      return {
        t: 'g',
        sh,
        r1: Math.min(A[0], Bb[0]),
        r2: Math.max(A[0], Bb[0]),
        c1: Math.min(A[1], Bb[1]),
        c2: Math.max(A[1], Bb[1]),
      };
    }
    if (k.t === 'i') {
      const u = k.v.toUpperCase();
      if (isO('(')) {
        nx();
        const args: AstNode[] = [];
        while (!isO(')')) {
          if (isO([',', ';'])) {
            args.push({ t: 'l', v: '' });
            nx();
            if (isO(')')) {
              args.push({ t: 'l', v: '' });
              break;
            }
            continue;
          }
          args.push(cmp());
          if (isO([',', ';'])) {
            nx();
            if (isO(')')) {
              args.push({ t: 'l', v: '' });
              break;
            }
          } else {
            break;
          }
        }
        if (!isO(')')) return ERR('#VALUE!');
        nx();
        return { t: 'fn', name: u, args };
      }
      if (u === 'TRUE') return { t: 'l', v: true };
      if (u === 'FALSE') return { t: 'l', v: false };
      return ERR('#NAME?');
    }
    if (k.t === 'o' && k.v === '(') {
      const e = cmp();
      if (!isO(')')) return ERR('#VALUE!');
      nx();
      return e;
    }
    return ERR('#VALUE!');
  }

  const r = cmp();
  if (p < T.length) return ERR('#VALUE!');
  if (astC.size > 2000) astC.clear();
  astC.set(src, r);
  return r;
}

const AR = '٠١٢٣٤٥٦٧٨٩';

export function norm(t: string): string {
  if (!t) return t;
  const trimmed = t.trimStart();
  if (trimmed[0] === '=') {
    // Normalize Arabic digits/commas ONLY outside double-quoted string literals
    let out = '';
    let inStr = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '"') {
        if (inStr && trimmed[i + 1] === '"') {
          out += '""';
          i++;
          continue;
        }
        inStr = !inStr;
        out += ch;
      } else if (!inStr) {
        const ai = AR.indexOf(ch);
        if (ai >= 0) out += String(ai);
        else if (ch === '٫') out += '.';
        else if (ch === '٬' || ch === '،') out += ',';
        else if (ch === '؛') out += ';';
        else out += ch;
      } else {
        out += ch;
      }
    }
    return out;
  }
  const s = t.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/٫/g, '.').replace(/٬/g, ',');
  return /^[-+]?[\d.,%\s]+$/.test(s) ? s : t;
}

export function lit(raw: string): number | string | boolean {
  if (raw === '') return '';
  const t = raw.trim();
  if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return parseFloat(t);
  if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return parseFloat(t.replace(/,/g, ''));
  if (/^[-+]?(\d+\.?\d*|\.\d+)%$/.test(t)) return parseFloat(t) / 100;
  if (/^TRUE$/i.test(t)) return true;
  if (/^FALSE$/i.test(t)) return false;
  return raw;
}

export const serial = (d: Date): number =>
  Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 864e5);

export const fromSerial = (n: number): Date =>
  new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5);

const sc = (x: EvalValue): CellScalar => {
  if (Array.isArray(x)) x = x[0]?.[0] ?? '';
  if (x instanceof XE) throw x;
  return x;
};

function num(x: EvalValue): number {
  const s = sc(x);
  if (typeof s === 'number') return s;
  if (s === '' || s == null) return 0;
  if (typeof s === 'boolean') return s ? 1 : 0;
  const v = lit(String(s));
  if (typeof v === 'number') return v;
  return ERR('#VALUE!');
}

export const str = (x: EvalValue): string => {
  const s = sc(x);
  if (s === '' || s == null) return '';
  if (typeof s === 'boolean') return s ? 'TRUE' : 'FALSE';
  if (typeof s === 'number') return String(+s.toPrecision(15));
  return String(s);
};

function truthy(x: EvalValue): boolean {
  const s = sc(x);
  if (typeof s === 'string') {
    if (/^true$/i.test(s)) return true;
    if (/^false$/i.test(s)) return false;
    if (s === '') return false;
    ERR('#VALUE!');
  }
  return Boolean(s);
}

export function cmpV(a: CellScalar, b: CellScalar): number {
  const na = typeof a === 'number' || a === '';
  const nb = typeof b === 'number' || b === '';
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (na && nb) return (a === '' ? 0 : (a as number)) - (b === '' ? 0 : (b as number));
  if (typeof a === 'string' && typeof b === 'string') {
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    return la < lb ? -1 : la > lb ? 1 : 0;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);
  const rank = (v: CellScalar) => (typeof v === 'number' || v === '' ? 0 : typeof v === 'string' ? 1 : 2);
  return rank(a) - rank(b);
}

const cells2 = (args: EvalValue[]): CellScalar[] =>
  args.flatMap((a) => (Array.isArray(a) ? a.flat() : [a]));

function nums(args: EvalValue[], strict = false): number[] {
  const o: number[] = [];
  args.forEach((a) => {
    if (Array.isArray(a)) {
      a.flat().forEach((v) => {
        if (v instanceof XE) throw v;
        if (typeof v === 'number') o.push(v);
      });
    } else {
      if (a instanceof XE) throw a;
      if (a === '' && !strict) return;
      o.push(num(a));
    }
  });
  return o;
}

function mkCrit(c: EvalValue): (v: CellScalar) => boolean {
  const s = sc(c);
  if (typeof s === 'number' || typeof s === 'boolean') {
    return (v) => typeof v === 'number' && v === (typeof s === 'boolean' ? (s ? 1 : 0) : s);
  }
  const m = /^(<=|>=|<>|=|<|>)?(.*)$/.exec(String(s))!;
  const op = m[1] || '=';
  const rest = m[2];
  const nv = lit(rest);
  return (v) => {
    if (v instanceof XE) return false;
    if (typeof nv === 'number') {
      if (typeof v !== 'number') return op === '<>';
      return op === '='
        ? v === nv
        : op === '<>'
          ? v !== nv
          : op === '<'
            ? v < nv
            : op === '>'
              ? v > nv
              : op === '<='
                ? v <= nv
                : v >= nv;
    }
    const a = String(v).toLowerCase();
    const b = String(rest).toLowerCase();
    const eq =
      b.includes('*') || b.includes('?')
        ? new RegExp(
            '^' +
              b
                .replace(/[.+^${}()|[\]\\]/g, '\\$&')
                .replace(/\*/g, '.*')
                .replace(/\?/g, '.') +
              '$',
          ).test(a)
        : a === b;
    return op === '<>' ? !eq : eq;
  };
}

export class WorkbookEvaluator {
  private doc: Workbook;
  private vc = new Map<string, CellScalar>();
  private stack = new Set<string>();

  constructor(doc: Workbook) {
    this.doc = doc;
  }

  private rawAt(si: number, r: number, c: number): { v: string; txt: boolean } {
    const s = this.doc.sheets[si];
    const x = s?.cells[K(r, c)];
    return { v: x ? x.v : '', txt: x?.s?.nf === 'txt' };
  }

  val(si: number, r: number, c: number): CellScalar {
    const { v: raw, txt } = this.rawAt(si, r, c);
    if (raw === '' || raw[0] !== '=') {
      return txt ? raw : lit(raw);
    }
    const k = `${si}:${r},${c}`;
    if (this.vc.has(k)) {
      const cached = this.vc.get(k)!;
      if (cached instanceof XE) throw cached;
      return cached;
    }
    if (this.stack.has(k)) throw new XE('#CIRC!');
    this.stack.add(k);
    let v: EvalValue;
    try {
      v = this.ev(parse(raw.slice(1)), si);
    } catch (e) {
      this.stack.delete(k);
      const x = e instanceof XE ? e : new XE('#VALUE!');
      this.vc.set(k, x);
      throw x;
    }
    this.stack.delete(k);
    if (Array.isArray(v)) v = v[0]?.[0] ?? '';
    if (v instanceof XE) {
      this.vc.set(k, v);
      throw v;
    }
    this.vc.set(k, v);
    return v;
  }

  safe(si: number, r: number, c: number): CellScalar {
    try {
      return this.val(si, r, c);
    } catch (e) {
      return e instanceof XE ? e : new XE('#VALUE!');
    }
  }

  private sidx(sh: string | null, si: number): number {
    if (sh == null) return si;
    const i = this.doc.sheets.findIndex((s) => s.name === sh);
    if (i < 0) return ERR('#REF!');
    return i;
  }

  private bin(op: string, a: CellScalar, b: CellScalar): CellScalar {
    switch (op) {
      case '+':
        return num(a) + num(b);
      case '-':
        return num(a) - num(b);
      case '*':
        return num(a) * num(b);
      case '/': {
        const d = num(b);
        if (d === 0) ERR('#DIV/0!');
        return num(a) / d;
      }
      case '^': {
        const r = Math.pow(num(a), num(b));
        if (!isFinite(r)) ERR('#NUM!');
        return r;
      }
      case '&':
        return str(a) + str(b);
      case '=':
        return cmpV(a, b) === 0;
      case '<>':
        return cmpV(a, b) !== 0;
      case '<':
        return cmpV(a, b) < 0;
      case '>':
        return cmpV(a, b) > 0;
      case '<=':
        return cmpV(a, b) <= 0;
      case '>=':
        return cmpV(a, b) >= 0;
      default:
        return ERR('#VALUE!');
    }
  }

  private ev(n: AstNode, si: number): EvalValue {
    switch (n.t) {
      case 'n':
      case 'l':
        return n.v;
      case 'f':
        return this.val(this.sidx(n.sh, si), n.r, n.c);
      case 'g': {
        const idx = this.sidx(n.sh, si);
        const o: CellScalar[][] = [];
        for (let r = n.r1; r <= n.r2; r++) {
          const row: CellScalar[] = [];
          for (let c = n.c1; c <= n.c2; c++) row.push(this.safe(idx, r, c));
          o.push(row);
        }
        return o;
      }
      case 'u':
        return -num(this.ev(n.a, si));
      case 'b':
        return this.bin(n.op, sc(this.ev(n.a, si)), sc(this.ev(n.b, si)));
      case 'fn':
        return this.call(n, si);
    }
  }

  private call(n: { name: string; args: AstNode[] }, si: number): CellScalar {
    const a = n.args;
    const E = (i: number) => this.ev(a[i], si);
    const N = n.name;

    if (N === 'IF') {
      if (a.length < 1) ERR('#VALUE!');
      return truthy(E(0)) ? (a[1] ? sc(E(1)) : true) : a[2] ? sc(E(2)) : false;
    }
    if (N === 'IFERROR') {
      if (a.length < 2) ERR('#VALUE!');
      try {
        return sc(E(0));
      } catch (e) {
        if (e instanceof XE) return sc(E(1));
        throw e;
      }
    }
    if (N === 'ROW' || N === 'COLUMN') {
      const x = a[0];
      if (!x || (x.t !== 'f' && x.t !== 'g')) ERR('#VALUE!');
      return N === 'ROW'
        ? (x!.t === 'f' ? x!.r : (x as { r1: number }).r1) + 1
        : (x!.t === 'f' ? x!.c : (x as { c1: number }).c1) + 1;
    }

    const g = a.map((x) => this.ev(x, si));
    switch (N) {
      case 'SUM':
        return nums(g).reduce((p, q) => p + q, 0);
      case 'PRODUCT':
        return nums(g).reduce((p, q) => p * q, 1);
      case 'AVERAGE': {
        const v = nums(g);
        if (!v.length) ERR('#DIV/0!');
        return v.reduce((p, q) => p + q, 0) / v.length;
      }
      case 'MIN': {
        const v = nums(g);
        return v.length ? Math.min(...v) : 0;
      }
      case 'MAX': {
        const v = nums(g);
        return v.length ? Math.max(...v) : 0;
      }
      case 'COUNT': {
        let c = 0;
        g.forEach((x) => {
          if (Array.isArray(x)) x.flat().forEach((v) => typeof v === 'number' && c++);
          else if (typeof x === 'number') c++;
        });
        return c;
      }
      case 'COUNTA': {
        let c = 0;
        cells2(g).forEach((v) => v !== '' && v != null && c++);
        return c;
      }
      case 'COUNTBLANK':
        return cells2(g).filter((v) => v === '').length;
      case 'MEDIAN': {
        const v = nums(g).sort((p, q) => p - q);
        if (!v.length) ERR('#NUM!');
        const m = v.length >> 1;
        return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
      }
      case 'LARGE':
      case 'SMALL': {
        const v = nums([g[0]]).sort((p, q) => p - q);
        const k = num(g[1]);
        if (k < 1 || k > v.length) ERR('#NUM!');
        return N === 'LARGE' ? v[v.length - k] : v[k - 1];
      }
      case 'ROUND':
      case 'ROUNDUP':
      case 'ROUNDDOWN': {
        const x = num(g[0]);
        const d = g[1] == null || g[1] === '' ? 0 : num(g[1]);
        const f = Math.pow(10, d);
        const r =
          N === 'ROUND'
            ? Math.round(Math.abs(x) * f + 1e-9)
            : N === 'ROUNDUP'
              ? Math.ceil(Math.abs(x) * f - 1e-9)
              : Math.floor(Math.abs(x) * f + 1e-9);
        const res = (Math.sign(x) * r) / f;
        return res === 0 ? 0 : res;
      }
      case 'ABS':
        return Math.abs(num(g[0]));
      case 'SQRT': {
        const x = num(g[0]);
        if (x < 0) ERR('#NUM!');
        return Math.sqrt(x);
      }
      case 'POWER':
        return this.bin('^', sc(g[0]), sc(g[1]));
      case 'MOD': {
        const d = num(g[1]);
        if (d === 0) ERR('#DIV/0!');
        const x = num(g[0]);
        return x - d * Math.floor(x / d);
      }
      case 'INT':
        return Math.floor(num(g[0]));
      case 'PI':
        return Math.PI;
      case 'RAND':
        return Math.random();
      case 'RANDBETWEEN': {
        const lo = Math.ceil(num(g[0]));
        const hi = Math.floor(num(g[1]));
        if (lo > hi) ERR('#NUM!');
        return lo + Math.floor(Math.random() * (hi - lo + 1));
      }
      case 'AND':
        return cells2(g)
          .filter((v) => v !== '')
          .every((v) => truthy(v));
      case 'OR':
        return cells2(g)
          .filter((v) => v !== '')
          .some((v) => truthy(v));
      case 'NOT':
        return !truthy(g[0]);
      case 'LEN':
        return str(g[0]).length;
      case 'UPPER':
        return str(g[0]).toUpperCase();
      case 'LOWER':
        return str(g[0]).toLowerCase();
      case 'TRIM':
        return str(g[0]).trim().replace(/\s+/g, ' ');
      case 'LEFT':
        return str(g[0]).slice(0, g[1] == null || g[1] === '' ? 1 : num(g[1]));
      case 'RIGHT': {
        const s = str(g[0]);
        const k = g[1] == null || g[1] === '' ? 1 : num(g[1]);
        return k ? s.slice(-k) : '';
      }
      case 'MID': {
        const start = Math.max(1, num(g[1])) - 1;
        const len = Math.max(0, num(g[2]));
        return str(g[0]).slice(start, start + len);
      }
      case 'CONCAT':
      case 'CONCATENATE':
        return cells2(g).map(str).join('');
      case 'ISNUMBER':
        return typeof sc(g[0]) === 'number';
      case 'SUMIF':
      case 'COUNTIF':
      case 'AVERAGEIF': {
        const rg = cells2([g[0]]);
        const f = mkCrit(g[1]);
        const sr = N === 'COUNTIF' ? rg : cells2([g[2] || g[0]]);
        let s = 0;
        let c = 0;
        rg.forEach((v, i) => {
          if (f(v)) {
            c++;
            const w = sr[i];
            if (typeof w === 'number') s += w;
          }
        });
        if (N === 'COUNTIF') return c;
        if (N === 'SUMIF') return s;
        if (!c) ERR('#DIV/0!');
        return s / c;
      }
      case 'TODAY':
        return serial(new Date());
      case 'NOW': {
        const d = new Date();
        return serial(d) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400;
      }
      case 'DAY':
        return fromSerial(num(g[0])).getUTCDate();
      case 'MONTH':
        return fromSerial(num(g[0])).getUTCMonth() + 1;
      case 'YEAR':
        return fromSerial(num(g[0])).getUTCFullYear();
      case 'VLOOKUP': {
        const key = sc(g[0]);
        const T = g[1];
        const ix = num(g[2]) - 1;
        const exact = g[3] != null && g[3] !== '' && !truthy(g[3]);
        if (!Array.isArray(T) || ix < 0 || ix >= (T[0]?.length ?? 0)) return ERR('#REF!');
        let hit = -1;
        if (exact) {
          hit = T.findIndex((r) => !(r[0] instanceof XE) && cmpV(r[0], key) === 0);
        } else {
          T.forEach((r, i) => {
            if (!(r[0] instanceof XE) && cmpV(r[0], key) <= 0) hit = i;
          });
        }
        if (hit < 0) return ERR('#N/A');
        const v = T[hit][ix];
        if (v instanceof XE) throw v;
        return v;
      }
    }
    return ERR('#NAME?');
  }
}

interface RefEndpoint {
  ac: string;
  ar: string;
  c: number;
  r: number;
}

function mapRefs(
  f: string,
  fn: (eps: RefEndpoint[], sh: string | null) => RefEndpoint[] | null,
): string {
  let T: Token[];
  try {
    T = toks(f);
  } catch {
    return f;
  }
  return T.map((t) => {
    if (t.t !== 'r' && t.t !== 'q') return t.ws + t.v;
    let pre = '';
    let body = t.v;
    let sh: string | null = null;
    if (t.t === 'q') {
      const i = t.v.lastIndexOf('!');
      pre = t.v.slice(0, i + 1);
      sh = pre.slice(0, -1).replace(/^'|'$/g, '');
      body = t.v.slice(i + 1);
    }
    const eps = body.split(':').map((p) => {
      const m = /^(\$?)([A-Za-z]{1,2})(\$?)(\d+)$/.exec(p)!;
      const q = pk(p)!;
      return { ac: m[1], ar: m[3], c: q[1], r: q[0] };
    });
    const out = fn(eps, sh);
    if (!out) return t.ws + '#REF!';
    return t.ws + pre + out.map((e) => e.ac + colName(e.c) + e.ar + (e.r + 1)).join(':');
  }).join('');
}

export const shiftF = (f: string, dr: number, dc: number): string =>
  mapRefs(f, (eps) => {
    const o = eps.map((e) => ({
      ...e,
      c: e.ac ? e.c : e.c + dc,
      r: e.ar ? e.r : e.r + dr,
    }));
    return o.some((e) => e.c < 0 || e.r < 0) ? null : o;
  });

export function adjRefs(
  f: string,
  doc: Workbook,
  own: number,
  tsi: number,
  axis: 'r' | 'c',
  at: number,
  d: number,
): string {
  return mapRefs(f, (eps, sh) => {
    const si = sh == null ? own : doc.sheets.findIndex((s) => s.name === sh);
    if (si !== tsi) return eps;
    const g = (e: RefEndpoint) => (axis === 'r' ? e.r : e.c);
    const setCoord = (e: RefEndpoint, v: number) => {
      const o = { ...e };
      if (axis === 'r') o.r = v;
      else o.c = v;
      return o;
    };
    if (eps.length === 1) {
      const v = g(eps[0]);
      if (d > 0) return [setCoord(eps[0], v >= at ? v + d : v)];
      if (v === at) return null;
      return [setCoord(eps[0], v > at ? v - 1 : v)];
    }
    const a = g(eps[0]);
    const b = g(eps[1]);
    if (d > 0) {
      return [setCoord(eps[0], a >= at ? a + d : a), setCoord(eps[1], b >= at ? b + d : b)];
    }
    if (a === at && b === at) return null;
    return [setCoord(eps[0], a > at ? a - 1 : a), setCoord(eps[1], b >= at ? b - 1 : b)];
  });
}

export interface FormulaRefHighlight {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  color: string;
}

const REF_COLORS = ['#2563eb', '#dc2626', '#7c3aed', '#d97706', '#0891b2', '#db2777'];

export function extractFormulaRefs(formula: string): FormulaRefHighlight[] {
  if (!formula || formula[0] !== '=') return [];
  try {
    const T = toks(formula.slice(1));
    const res: FormulaRefHighlight[] = [];
    T.forEach((t) => {
      if (t.t !== 'r') return;
      const [a, b] = t.v.split(':');
      const A = pk(a);
      if (!A) return;
      const B = b ? pk(b) : A;
      if (!B) return;
      res.push({
        r1: Math.min(A[0], B[0]),
        c1: Math.min(A[1], B[1]),
        r2: Math.max(A[0], B[0]),
        c2: Math.max(A[1], B[1]),
        color: REF_COLORS[res.length % REF_COLORS.length],
      });
    });
    return res;
  } catch {
    return [];
  }
}

/* ---------- Formatting ---------- */

const grp = (v: number, d: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const fdate = (n: number) => {
  const d = fromSerial(n);
  return (
    String(d.getUTCDate()).padStart(2, '0') +
    '/' +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    '/' +
    d.getUTCFullYear()
  );
};

export function fmtV(v: CellScalar, s: CellStyle = {}, raw?: string): string {
  if (v instanceof XE) return v.c;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (s.nf === 'txt' && raw != null && raw[0] !== '=') return String(raw);
  if (typeof v === 'number') {
    if (!isFinite(v)) return '#NUM!';
    let nf = s.nf || 'gen';
    if (nf === 'gen' && typeof raw === 'string' && /^=\s*(TODAY|NOW)\(/i.test(raw)) nf = 'date';
    const d = s.dec;
    if (nf === 'num') return grp(v, d == null ? 2 : d);
    if (nf === 'cur') return grp(v, d == null ? 2 : d) + ' د.ع';
    if (nf === 'pct') return (v * 100).toFixed(d == null ? 0 : d) + '%';
    if (nf === 'date') return fdate(v);
    if (nf === 'txt') return String(v);
    if (d != null) return v.toFixed(d);
    return String(+v.toPrecision(10));
  }
  return String(v);
}

const lerp = (a: number[], b: number[], t: number) =>
  a.map((x, i) => Math.round(x + (b[i] - x) * t));

export function scaleCol(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const lo = [248, 105, 107];
  const mid = [255, 235, 132];
  const hi = [99, 190, 123];
  const c = clamped < 0.5 ? lerp(lo, mid, clamped * 2) : lerp(mid, hi, (clamped - 0.5) * 2);
  return `rgb(${c.join(',')})`;
}

export function contrastColorForBg(bg: string): string {
  let r = 255;
  let g = 255;
  let b = 255;
  if (bg.startsWith('#')) {
    const hex = bg.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    }
  } else {
    const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(bg);
    if (m) {
      r = +m[1];
      g = +m[2];
      b = +m[3];
    }
  }
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? '#0f172a' : '#f8fafc';
}

export function computeCfBounds(sheet: Sheet, si: number, ev: WorkbookEvaluator): CondFormatRule[] {
  return sheet.cf.map((f) => {
    if (f.op !== 'scale') return f;
    const vals: number[] = [];
    for (let r = f.r1; r <= f.r2; r++) {
      for (let c = f.c1; c <= f.c2; c++) {
        const v = ev.safe(si, r, c);
        if (typeof v === 'number') vals.push(v);
      }
    }
    return {
      ...f,
      min: vals.length ? Math.min(...vals) : 0,
      max: vals.length ? Math.max(...vals) : 0,
    };
  });
}

export const DAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
export const MONS_AR = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

export function nextFillVal(
  src: (CellData | null)[],
  i: number,
  tr: number,
  tc: number,
  sr0: number,
  sc0: number,
  ser: boolean | undefined,
  hz?: boolean,
): string {
  const n = src.length;
  const raws = src.map((x) => (x ? x.v : ''));
  const r0 = raws[i % n];
  const nm = raws.map((v) => lit(v));
  if (n >= 2 && nm.every((v) => typeof v === 'number')) {
    const step = ((nm[n - 1] as number) - (nm[0] as number)) / (n - 1);
    return String(+((nm[n - 1] as number) + step * (i + 1)).toPrecision(12));
  }
  if (n === 1) {
    const v0 = nm[0];
    if (typeof v0 === 'number') {
      return ser ? String(v0 + i + 1) : r0;
    }
    for (const list of [DAYS_AR, MONS_AR]) {
      const ix = list.indexOf(r0);
      if (ix >= 0 && ser !== false) return list[(ix + i + 1) % list.length];
    }
    const m = /^(.*?)(\d+)$/.exec(r0);
    if (m && r0[0] !== '=' && ser !== false) return m[1] + (+m[2] + i + 1);
  }
  if (typeof r0 === 'string' && r0[0] === '=') {
    return (
      '=' +
      (hz
        ? shiftF(r0.slice(1), 0, tc - (sc0 + (i % n)))
        : shiftF(r0.slice(1), tr - (sr0 + (i % n)), 0))
    );
  }
  return r0;
}

export interface FnMeta {
  name: string;
  ar: string;
  sig: string;
}

export const FN_CATEGORIES: Record<string, { label: string; fns: FnMeta[] }> = {
  math: {
    label: 'رياضية',
    fns: [
      { name: 'SUM', ar: 'جمع نطاق أو خلايا', sig: 'SUM(num1, [num2], ...)' },
      { name: 'PRODUCT', ar: 'ضرب القيم', sig: 'PRODUCT(num1, [num2], ...)' },
      { name: 'ROUND', ar: 'تقريب لأقرب خانة عشرية', sig: 'ROUND(number, num_digits)' },
      { name: 'ABS', ar: 'القيمة المطلقة', sig: 'ABS(number)' },
      { name: 'SQRT', ar: 'الجذر التربيعي', sig: 'SQRT(number)' },
      { name: 'POWER', ar: 'رفع للأس', sig: 'POWER(number, power)' },
      { name: 'MOD', ar: 'باقي القسمة', sig: 'MOD(number, divisor)' },
      { name: 'INT', ar: 'الجزء الصحيح', sig: 'INT(number)' },
      { name: 'RANDBETWEEN', ar: 'رقم عشوائي بين حدين', sig: 'RANDBETWEEN(bottom, top)' },
    ],
  },
  stat: {
    label: 'إحصائية',
    fns: [
      { name: 'AVERAGE', ar: 'المتوسط الحسابي', sig: 'AVERAGE(num1, [num2], ...)' },
      { name: 'MIN', ar: 'أصغر قيمة', sig: 'MIN(num1, [num2], ...)' },
      { name: 'MAX', ar: 'أكبر قيمة', sig: 'MAX(num1, [num2], ...)' },
      { name: 'COUNT', ar: 'عد الخلايا الرقمية', sig: 'COUNT(val1, [val2], ...)' },
      { name: 'COUNTA', ar: 'عد الخلايا غير الفارغة', sig: 'COUNTA(val1, [val2], ...)' },
      { name: 'MEDIAN', ar: 'الوسيط', sig: 'MEDIAN(num1, [num2], ...)' },
      { name: 'LARGE', ar: 'أكبر قيمة بالترتيب k', sig: 'LARGE(array, k)' },
      { name: 'SMALL', ar: 'أصغر قيمة بالترتيب k', sig: 'SMALL(array, k)' },
      { name: 'SUMIF', ar: 'جمع بشرط', sig: 'SUMIF(range, criteria, [sum_range])' },
      { name: 'COUNTIF', ar: 'عد بشرط', sig: 'COUNTIF(range, criteria)' },
      { name: 'AVERAGEIF', ar: 'متوسط بشرط', sig: 'AVERAGEIF(range, criteria, [avg_range])' },
    ],
  },
  logic: {
    label: 'منطقية',
    fns: [
      { name: 'IF', ar: 'شرط منطقي', sig: 'IF(logical_test, value_if_true, [value_if_false])' },
      { name: 'IFERROR', ar: 'معالجة الخطأ', sig: 'IFERROR(value, value_if_error)' },
      { name: 'AND', ar: 'تحقق جميع الشروط', sig: 'AND(logical1, [logical2], ...)' },
      { name: 'OR', ar: 'تحقق أحد الشروط', sig: 'OR(logical1, [logical2], ...)' },
      { name: 'NOT', ar: 'نفي الشرط', sig: 'NOT(logical)' },
    ],
  },
  text: {
    label: 'نصية',
    fns: [
      { name: 'LEN', ar: 'طول النص', sig: 'LEN(text)' },
      { name: 'LEFT', ar: 'أحرف من البداية', sig: 'LEFT(text, [num_chars])' },
      { name: 'RIGHT', ar: 'أحرف من النهاية', sig: 'RIGHT(text, [num_chars])' },
      { name: 'MID', ar: 'استخراج من الوسط', sig: 'MID(text, start_num, num_chars)' },
      { name: 'UPPER', ar: 'تحويل لأحرف كبيرة', sig: 'UPPER(text)' },
      { name: 'LOWER', ar: 'تحويل لأحرف صغيرة', sig: 'LOWER(text)' },
      { name: 'TRIM', ar: 'إزالة الفراغات الزائدة', sig: 'TRIM(text)' },
      { name: 'CONCAT', ar: 'دمج النصوص', sig: 'CONCAT(text1, [text2], ...)' },
    ],
  },
  date: {
    label: 'تاريخ ووقت',
    fns: [
      { name: 'TODAY', ar: 'تاريخ اليوم', sig: 'TODAY()' },
      { name: 'NOW', ar: 'التاريخ والوقت الآن', sig: 'NOW()' },
      { name: 'DAY', ar: 'اليوم من التاريخ', sig: 'DAY(serial_number)' },
      { name: 'MONTH', ar: 'الشهر من التاريخ', sig: 'MONTH(serial_number)' },
      { name: 'YEAR', ar: 'السنة من التاريخ', sig: 'YEAR(serial_number)' },
    ],
  },
  look: {
    label: 'بحث ومرجع',
    fns: [
      { name: 'VLOOKUP', ar: 'بحث عمودي في جدول', sig: 'VLOOKUP(lookup_val, table, col_idx, [exact])' },
      { name: 'ROW', ar: 'رقم الصف', sig: 'ROW([reference])' },
      { name: 'COLUMN', ar: 'رقم العمود', sig: 'COLUMN([reference])' },
    ],
  },
};

export const ALL_FUNCTIONS: FnMeta[] = Object.values(FN_CATEGORIES).flatMap((c) => c.fns);
