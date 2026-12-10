import React from 'react';
import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { WorkbookEvaluator, XE } from '../engine/formula';
import type { ChartConfig, ChartType, Workbook } from '../types/excel';

interface ChartOverlayProps {
  charts: ChartConfig[];
  doc: Workbook;
  dark: boolean;
  onUpdateChart: (id: number, patch: Partial<ChartConfig>, recordSnap?: boolean) => void;
  onDeleteChart: (id: number) => void;
  onRenameChart: (ch: ChartConfig) => void;
}

const CHART_COLORS = ['#2563eb', '#f97316', '#107c41', '#eab308', '#06b6d4', '#8b5cf6'];
const CHART_TITLES: Record<ChartType, string> = {
  col: 'مخطط عمودي',
  line: 'مخطط خطي',
  pie: 'مخطط دائري',
};

function niceStep(x: number): number {
  if (x <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const f = x / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

function getChartData(ch: ChartConfig, doc: Workbook) {
  const ev = new WorkbookEvaluator(doc);
  const R = ch.rng;
  const M: (string | number)[][] = [];
  for (let r = R.r1; r <= R.r2; r++) {
    const row: (string | number)[] = [];
    for (let c = R.c1; c <= R.c2; c++) {
      const v = ev.safe(doc.active, r, c);
      row.push(v instanceof XE ? 0 : typeof v === 'boolean' ? (v ? 1 : 0) : v);
    }
    M.push(row);
  }
  if (!M.length || !M[0].length) return { labels: [], series: [] };
  const hdr =
    M.length > 1 &&
    M[0].length > 1 &&
    M[0].slice(1).some((x) => typeof x === 'string' && x !== '');
  const body = hdr ? M.slice(1) : M;
  const nc = M[0].length;
  const lab = nc > 1 && body.every((r) => typeof r[0] !== 'number');
  const series: { name: string; vals: number[] }[] = [];
  for (let c = lab ? 1 : 0; c < nc; c++) {
    series.push({
      name:
        hdr && typeof M[0][c] === 'string' && M[0][c] !== ''
          ? String(M[0][c])
          : `سلسلة ${series.length + 1}`,
      vals: body.map((r) => (typeof r[c] === 'number' ? (r[c] as number) : 0)),
    });
  }
  return {
    labels: body.map((r, i) => (lab ? String(r[0]) : String(i + 1))),
    series,
  };
}

export function ChartOverlay({
  charts,
  doc,
  dark,
  onUpdateChart,
  onDeleteChart,
  onRenameChart,
}: ChartOverlayProps) {
  if (!charts.length) return null;

  const gridStroke = dark ? '#334155' : '#e2e8f0';
  const axisStroke = dark ? '#64748b' : '#94a3b8';
  const labelFill = dark ? '#cbd5e1' : '#475569';

  const startPointer = (
    e: React.PointerEvent,
    ch: ChartConfig,
    mode: 'mv' | 'rs',
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX;
    const sy = e.clientY;
    const orig = { rx: ch.rx, y: ch.y, w: ch.w, h: ch.h };
    let snapped = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!snapped && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        snapped = true;
      }
      if (mode === 'mv') {
        onUpdateChart(
          ch.id,
          {
            rx: Math.max(4, Math.round(orig.rx - dx)),
            y: Math.max(4, Math.round(orig.y + dy)),
          },
          false,
        );
      } else {
        // Resize handle is at bottom-left in RTL (dragging left increases width)
        onUpdateChart(
          ch.id,
          {
            w: Math.max(220, Math.round(orig.w - dx)),
            h: Math.max(165, Math.round(orig.h + dy)),
          },
          false,
        );
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (snapped) {
        onUpdateChart(ch.id, {}, true);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <>
      {charts.map((ch) => {
        const { labels, series } = getChartData(ch, doc);
        const svgW = ch.w;
        const svgH = Math.max(120, ch.h - 32);
        const top = 12;
        const bot = 44;
        const lf = 48;
        const rt = 14;
        const pw = Math.max(60, svgW - lf - rt);
        const ph = Math.max(50, svgH - top - bot);

        const allVals = series.flatMap((s) => s.vals);
        let mx = Math.max(0, ...allVals);
        let mn = Math.min(0, ...allVals);
        const st = niceStep((mx - mn) / 4 || 1);
        mx = Math.ceil(mx / st - 1e-9) * st;
        mn = Math.floor(mn / st + 1e-9) * st;
        if (mx === mn) mx = mn + st;
        const yPos = (v: number) => top + ph - ((v - mn) / (mx - mn)) * ph;

        const yTicks: number[] = [];
        for (let v = mn; v <= mx + 1e-9; v += st) yTicks.push(v);

        const cycleType = () => {
          const order: ChartType[] = ['col', 'line', 'pie'];
          const next = order[(order.indexOf(ch.type) + 1) % order.length];
          onUpdateChart(ch.id, { type: next }, true);
        };

        return (
          <div
            key={ch.id}
            dir="ltr"
            style={{ right: ch.rx, top: ch.y, width: ch.w, height: ch.h }}
            className="absolute z-20 flex flex-col rounded-lg border border-[var(--xl-border)] bg-[var(--xl-surface)] shadow-lg"
          >
            {/* Chart Title Bar */}
            <div
              dir="rtl"
              onPointerDown={(e) => startPointer(e, ch, 'mv')}
              className="flex h-8 shrink-0 cursor-move touch-none items-center justify-between gap-1 rounded-t-lg border-b border-[var(--xl-border)] bg-[var(--xl-header)] px-2 text-xs font-semibold text-[var(--xl-text)]"
            >
              <span className="truncate">{ch.title || CHART_TITLES[ch.type]}</span>
              <div className="flex shrink-0 items-center gap-0.5" onPointerDown={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => onRenameChart(ch)}
                  title="تعديل العنوان"
                  className="rounded p-1 text-[var(--xl-text-muted)] hover:bg-[var(--xl-hover)] hover:text-[var(--xl-text)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={cycleType}
                  title="تبديل نوع المخطط"
                  className="rounded p-1 text-[var(--xl-text-muted)] hover:bg-[var(--xl-hover)] hover:text-[var(--xl-text)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteChart(ch.id)}
                  title="حذف المخطط"
                  className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* SVG Body */}
            <div className="min-h-0 flex-1 overflow-hidden">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                width={svgW}
                height={svgH}
                className="block h-full w-full"
                fontFamily="IBM Plex Sans Arabic, sans-serif"
                fontSize="10"
              >
                {!series.length || !labels.length ? (
                  <text x={svgW / 2} y={svgH / 2} textAnchor="middle" fill={labelFill}>
                    لا توجد بيانات رقمية صالحة
                  </text>
                ) : ch.type === 'pie' ? (
                  (() => {
                    const rawVals = series[0].vals.map((v) => Math.abs(v));
                    const tot = rawVals.reduce((a, b) => a + b, 0) || 1;
                    const cx = svgW / 2;
                    const cy = top + (svgH - top - 30) / 2;
                    const R = Math.max(24, Math.min(svgW - 36, svgH - top - 40) / 2);
                    let a0 = -Math.PI / 2;
                    return (
                      <>
                        {rawVals.map((val, i) => {
                          const f = val / tot;
                          const a1 = a0 + f * 2 * Math.PI;
                          const color = CHART_COLORS[i % CHART_COLORS.length];
                          const el =
                            f >= 0.9999 ? (
                              <circle key={i} cx={cx} cy={cy} r={R} fill={color} />
                            ) : f > 0 ? (
                              <g key={i}>
                                <path
                                  d={`M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${f > 0.5 ? 1 : 0},1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`}
                                  fill={color}
                                  stroke={dark ? '#111827' : '#ffffff'}
                                  strokeWidth="1.5"
                                />
                                {f > 0.06 && (
                                  <text
                                    x={cx + R * 0.62 * Math.cos((a0 + a1) / 2)}
                                    y={cy + R * 0.62 * Math.sin((a0 + a1) / 2) + 4}
                                    fill="#ffffff"
                                    textAnchor="middle"
                                    fontWeight="700"
                                  >
                                    {Math.round(f * 100)}%
                                  </text>
                                )}
                              </g>
                            ) : null;
                          a0 = a1;
                          return el;
                        })}
                        <g>
                          {labels.slice(0, 6).map((lbl, i) => {
                            const lx = 14 + i * Math.min(82, (svgW - 20) / Math.min(labels.length, 6));
                            return (
                              <g key={i}>
                                <rect
                                  x={lx}
                                  y={svgH - 16}
                                  width={8}
                                  height={8}
                                  rx={2}
                                  fill={CHART_COLORS[i % CHART_COLORS.length]}
                                />
                                <text x={lx + 11} y={svgH - 9} fill={labelFill} fontSize="9.5">
                                  {lbl.slice(0, 8)}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      </>
                    );
                  })()
                ) : (
                  (() => {
                    const n = labels.length;
                    const bw = pw / n;
                    return (
                      <>
                        {yTicks.map((v, i) => (
                          <g key={i}>
                            <line
                              x1={lf}
                              x2={svgW - rt}
                              y1={yPos(v)}
                              y2={yPos(v)}
                              stroke={gridStroke}
                            />
                            <text
                              x={lf - 6}
                              y={yPos(v) + 3.5}
                              textAnchor="end"
                              fill={labelFill}
                              fontFamily="IBM Plex Mono, monospace"
                              fontSize="9.5"
                            >
                              {Math.abs(v) >= 10000
                                ? `${+(v / 1000).toFixed(1)}k`
                                : +v.toPrecision(5)}
                            </text>
                          </g>
                        ))}
                        {labels.map((lbl, i) => (
                          <text
                            key={i}
                            x={lf + bw * (i + 0.5)}
                            y={svgH - bot + 14}
                            textAnchor="middle"
                            fill={labelFill}
                            fontSize="9.5"
                          >
                            {lbl.slice(0, 9)}
                          </text>
                        ))}
                        {ch.type === 'line'
                          ? series.map((s, j) => {
                              const col = CHART_COLORS[j % CHART_COLORS.length];
                              const pts = s.vals
                                .map((v, i) => `${lf + bw * (i + 0.5)},${yPos(v)}`)
                                .join(' ');
                              return (
                                <g key={j}>
                                  <polyline fill="none" stroke={col} strokeWidth="2.5" points={pts} />
                                  {s.vals.map((v, i) => (
                                    <circle
                                      key={i}
                                      cx={lf + bw * (i + 0.5)}
                                      cy={yPos(v)}
                                      r={3.5}
                                      fill={col}
                                    />
                                  ))}
                                </g>
                              );
                            })
                          : series.map((s, j) => {
                              const col = CHART_COLORS[j % CHART_COLORS.length];
                              const m = series.length;
                              const gw = bw * 0.68;
                              const w1 = Math.max(4, gw / m);
                              return (
                                <g key={j}>
                                  {s.vals.map((v, i) => {
                                    const x = lf + i * bw + (bw - gw) / 2 + j * w1;
                                    const y0 = yPos(0);
                                    const y1 = yPos(v);
                                    return (
                                      <rect
                                        key={i}
                                        x={x}
                                        y={Math.min(y0, y1)}
                                        width={Math.max(2, w1 - 2)}
                                        height={Math.max(1, Math.abs(y0 - y1))}
                                        rx={1.5}
                                        fill={col}
                                      />
                                    );
                                  })}
                                </g>
                              );
                            })}
                        <line
                          x1={lf}
                          x2={svgW - rt}
                          y1={yPos(0)}
                          y2={yPos(0)}
                          stroke={axisStroke}
                        />
                        {series.map((s, i) => {
                          const lx = lf + i * 88;
                          return (
                            <g key={i}>
                              <rect
                                x={lx}
                                y={svgH - 14}
                                width={9}
                                height={9}
                                rx={2}
                                fill={CHART_COLORS[i % CHART_COLORS.length]}
                              />
                              <text x={lx + 13} y={svgH - 6} fill={labelFill} fontSize="10">
                                {s.name.slice(0, 12)}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()
                )}
              </svg>
            </div>

            {/* Bottom-left resize handle (natural in RTL) */}
            <div
              onPointerDown={(e) => startPointer(e, ch, 'rs')}
              title="اسحب لتغيير الحجم"
              className="absolute -bottom-1 -left-1 h-4 w-4 cursor-nesw-resize touch-none rounded-sm border-2 border-white bg-[#107c41] shadow"
            />
          </div>
        );
      })}
    </>
  );
}
