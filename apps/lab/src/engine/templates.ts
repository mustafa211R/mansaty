import type { CellStyle, Sheet, Workbook } from '../types/excel';
import { K, mkSheet } from './formula';

const HS: CellStyle = { b: 1, bg: '#107c41', c: '#ffffff', al: 'center' };

function put(S: Sheet, k: string, v: string | number, s?: CellStyle) {
  S.cells[k] = { v: String(v) };
  if (s) S.cells[k].s = { ...s };
}

export interface TemplateMeta {
  id: number;
  title: string;
  desc: string;
  badge: string;
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 0, title: 'فاتورة مبيعات', desc: 'حساب الإجماليات والضريبة والصافي تلقائياً', badge: 'محاسبة' },
  { id: 1, title: 'كشف درجات', desc: 'حساب المجموع والمعدل ونتيجة ناجح/راسب بالتنسيق الشرطي', badge: 'تعليم' },
  { id: 2, title: 'ميزانية شهرية', desc: 'متابعة الدخل والمصروفات مع مخطط بياني تفاعلي', badge: 'مالية' },
];

export function createTemplateWorkbook(index: number, nextChartId: () => number): Workbook {
  const names = ['فاتورة', 'الدرجات', 'الميزانية'];
  const S = mkSheet(names[index] || 'ورقة1');

  if (index === 0) {
    put(S, 'A1', 'فاتورة مبيعات', { b: 1, fs: 18, c: '#107c41' });
    ['المنتج', 'السعر', 'الكمية', 'الإجمالي'].forEach((h, j) => put(S, K(2, j), h, HS));
    const items: [string, number, number][] = [
      ['دفتر', 1500, 10],
      ['قلم', 500, 25],
      ['حقيبة', 12000, 2],
      ['مسطرة', 750, 12],
    ];
    items.forEach((r, j) => {
      put(S, K(3 + j, 0), r[0]);
      put(S, K(3 + j, 1), r[1], { nf: 'cur', dec: 0 });
      put(S, K(3 + j, 2), r[2], { al: 'center' });
      put(S, K(3 + j, 3), `=B${4 + j}*C${4 + j}`, { nf: 'cur', dec: 0 });
    });
    put(S, 'C8', 'المجموع', { b: 1 });
    put(S, 'D8', '=SUM(D4:D7)', { b: 1, nf: 'cur', dec: 0, bt: 1 });
    put(S, 'C9', 'الضريبة 15%', { b: 1 });
    put(S, 'D9', '=D8*0.15', { nf: 'cur', dec: 0 });
    put(S, 'C10', 'الصافي', { b: 1 });
    put(S, 'D10', '=D8+D9', { b: 1, nf: 'cur', dec: 0, bg: '#c6efce', c: '#006100' });
    S.cw[0] = 130;
    S.cw[1] = 110;
    S.cw[3] = 130;
  } else if (index === 1) {
    ['الطالب', 'عربي', 'رياضيات', 'علوم', 'المجموع', 'المعدل', 'النتيجة'].forEach((h, j) =>
      put(S, K(0, j), h, HS),
    );
    const students: [string, number, number, number][] = [
      ['أحمد', 85, 90, 78],
      ['سارة', 92, 95, 98],
      ['علي', 48, 55, 40],
      ['نور', 67, 72, 80],
      ['زينب', 55, 49, 61],
    ];
    students.forEach((r, j) => {
      const n = j + 2;
      r.forEach((v, c) => put(S, K(j + 1, c), v));
      put(S, K(j + 1, 4), `=SUM(B${n}:D${n})`);
      put(S, K(j + 1, 5), `=AVERAGE(B${n}:D${n})`, { nf: 'num', dec: 1 });
      put(S, K(j + 1, 6), `=IF(F${n}>=50,"ناجح","راسب")`, { b: 1, al: 'center' });
    });
    S.cf.push({ r1: 1, c1: 5, r2: 5, c2: 5, op: 'scale' });
    S.cw[0] = 115;
  } else {
    put(S, 'A1', 'الميزانية الشهرية', { b: 1, fs: 18, c: '#107c41' });
    put(S, 'A3', 'البند', HS);
    put(S, 'B3', 'المبلغ', HS);
    const rows: [string, number][] = [
      ['الراتب', 1500000],
      ['مكافأة', 250000],
      ['إيجار', -500000],
      ['طعام', -400000],
      ['مواصلات', -120000],
      ['ترفيه', -90000],
    ];
    rows.forEach((r, j) => {
      put(S, K(3 + j, 0), r[0]);
      put(S, K(3 + j, 1), r[1], { nf: 'num', dec: 0 });
    });
    put(S, 'A10', 'المتبقي', { b: 1 });
    put(S, 'B10', '=SUM(B4:B9)', { b: 1, nf: 'num', dec: 0, bg: '#c6efce', c: '#006100', bt: 1 });
    S.cf.push({ r1: 3, c1: 1, r2: 8, c2: 1, op: '<', val: '0', bg: '#ffc7ce', c: '#9c0006' });
    S.cw[0] = 125;
    S.cw[1] = 125;
    // Place chart next to columns A-B from the right edge in RTL!
    S.charts.push({
      id: nextChartId(),
      type: 'col',
      rng: { r1: 3, c1: 0, r2: 8, c2: 1 },
      rx: 320,
      y: 44,
      w: 360,
      h: 250,
      title: 'ملخص الدخل والمصروفات',
    });
  }

  return { sheets: [S], active: 0 };
}
