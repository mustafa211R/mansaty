import * as XLSX from 'xlsx';
import type { Workbook } from '../types/excel';
import { K, mkSheet, NC, NR, pk, str, WorkbookEvaluator, XE } from './formula';

function triggerBlobDownload(filename: string, content: BlobPart, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportWorkbookCsv(doc: Workbook) {
  const ev = new WorkbookEvaluator(doc);
  const si = doc.active;
  const S = doc.sheets[si];
  let maxR = 0;
  let maxC = 0;
  for (const k in S.cells) {
    if (S.cells[k].v === '') continue;
    const p = pk(k);
    if (!p) continue;
    maxR = Math.max(maxR, p[0]);
    maxC = Math.max(maxC, p[1]);
  }
  const lines: string[] = [];
  for (let r = 0; r <= maxR; r++) {
    const row: string[] = [];
    for (let c = 0; c <= maxC; c++) {
      const v = ev.safe(si, r, c);
      const t = v instanceof XE ? v.c : str(v);
      row.push(/[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
    }
    lines.push(row.join(','));
  }
  const csv = '\ufeff' + lines.join('\n');
  triggerBlobDownload(`${S.name || 'sheet'}.csv`, csv, 'text/csv;charset=utf-8;');
}

export function exportWorkbookXlsx(doc: Workbook) {
  const ev = new WorkbookEvaluator(doc);
  const wb = XLSX.utils.book_new();
  doc.sheets.forEach((S, si) => {
    const ws: XLSX.WorkSheet = {};
    let mr = 0;
    let mc = 0;
    for (const k in S.cells) {
      const x = S.cells[k];
      if (x.v === '') continue;
      const p = pk(k);
      if (!p) continue;
      mr = Math.max(mr, p[0]);
      mc = Math.max(mc, p[1]);
      const v = ev.safe(si, p[0], p[1]);
      const o: XLSX.CellObject = { t: 's', v: '' };
      if (v instanceof XE) {
        o.t = 's';
        o.v = v.c;
      } else if (typeof v === 'number') {
        o.t = 'n';
        o.v = v;
      } else if (typeof v === 'boolean') {
        o.t = 'b';
        o.v = v;
      } else {
        o.t = 's';
        o.v = String(v);
      }
      if (x.v[0] === '=') o.f = x.v.slice(1);
      ws[k] = o;
    }
    ws['!ref'] = `A1:${K(mr, mc)}`;
    XLSX.utils.book_append_sheet(wb, ws, S.name.slice(0, 31));
  });
  wb.Workbook = { Views: [{ RTL: true }] };
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerBlobDownload(
    'workbook.xlsx',
    out,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

export function parseCsvToWorkbook(text: string, filename: string): Workbook {
  const S = mkSheet(filename.replace(/\.csv$/i, '') || 'ورقة1');
  text
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .forEach((line, r) => {
      if (r >= NR) return;
      const cols = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [];
      cols.forEach((c, j) => {
        if (j >= NC) return;
        let val = c.replace(/,$/, '');
        if (val[0] === '"') val = val.slice(1, -1).replace(/""/g, '"');
        if (val !== '') S.cells[K(r, j)] = { v: val };
      });
    });
  return { sheets: [S], active: 0 };
}

export function parseXlsxToWorkbook(buffer: ArrayBuffer): Workbook {
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheets = wb.SheetNames.map((n) => {
    const ws = wb.Sheets[n];
    const S = mkSheet(n.slice(0, 31));
    for (const a in ws) {
      if (a[0] === '!') continue;
      const p = pk(a);
      if (!p || p[0] >= NR || p[1] >= NC) continue;
      const c = ws[a] as XLSX.CellObject;
      S.cells[a] = {
        v: c.f ? '=' + c.f : c.v == null ? '' : String(c.v),
      };
    }
    return S;
  });
  return { sheets: sheets.length ? sheets : [mkSheet('ورقة1')], active: 0 };
}
