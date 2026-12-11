import React, { useState } from 'react';
import { Eye, Layers, Sparkles } from 'lucide-react';
import type { MindVisualSpec } from '../data/mindGamesEngine';

interface MindVisualCanvasProps {
  spec: MindVisualSpec;
  title: string;
}

function IsoCube({
  cx,
  cy,
  size,
  topColor,
  leftColor,
  rightColor,
}: {
  cx: number;
  cy: number;
  size: number;
  topColor: string;
  leftColor: string;
  rightColor: string;
}) {
  const dx = size * 0.866;
  const dy = size * 0.5;
  const topPts = `${cx},${cy - size} ${cx + dx},${cy - dy} ${cx},${cy} ${cx - dx},${cy - dy}`;
  const leftPts = `${cx - dx},${cy - dy} ${cx},${cy} ${cx},${cy + size} ${cx - dx},${cy + dy}`;
  const rightPts = `${cx},${cy} ${cx + dx},${cy - dy} ${cx + dx},${cy + dy} ${cx},${cy + size}`;

  return (
    <g>
      <polygon points={topPts} fill={topColor} stroke="#0b1f3a" strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points={leftPts} fill={leftColor} stroke="#0b1f3a" strokeWidth="1.2" strokeLinejoin="round" />
      <polygon points={rightPts} fill={rightColor} stroke="#0b1f3a" strokeWidth="1.2" strokeLinejoin="round" />
    </g>
  );
}

export const MindVisualCanvas: React.FC<MindVisualCanvasProps> = ({ spec, title }) => {
  const [inspectMode, setInspectMode] = useState(false);
  const [c0, c1, c2, c3] = spec.palette;

  const renderGraphic = () => {
    switch (spec.kind) {
      case 'cubes-3d': {
        const layers = Math.max(2, Math.min(4, spec.primaryValue));
        const isPyramid = spec.secondaryValue === 99;
        const size = 22;
        const dx = size * 0.866;
        const dy = size * 0.5;
        const cubes: React.ReactElement[] = [];

        if (isPyramid) {
          for (let layer = 0; layer < layers; layer++) {
            const grid = layers - layer;
            const paletteFill = [c0, c1, c2, c3][layer % 4];
            for (let r = 0; r < grid; r++) {
              for (let col = 0; col < grid; col++) {
                const cx = 160 + (col - r) * dx;
                const cy = 148 - layer * size + (col + r) * dy * 0.85 - (grid - 1) * dy * 0.85;
                cubes.push(
                  <IsoCube
                    key={`${layer}-${r}-${col}`}
                    cx={cx}
                    cy={cy}
                    size={size * 0.85}
                    topColor={paletteFill}
                    leftColor="#132f55"
                    rightColor={inspectMode ? '#f8fafc' : paletteFill}
                  />
                );
              }
            }
          }
        } else {
          // 3D stacked cube tower or sliced cube block
          const cols = Math.min(3, Math.max(2, layers - 1));
          for (let z = 0; z < layers; z++) {
            for (let x = 0; x < cols; x++) {
              const cx = 135 + x * dx + (z % 2) * 2;
              const cy = 152 - z * (size * 0.92) + x * (dy * 0.92);
              const colorSet = [c0, c1, c2, c3][(z + x) % 4];
              cubes.push(
                <IsoCube
                  key={`t-${z}-${x}`}
                  cx={cx}
                  cy={cy}
                  size={size * 0.9}
                  topColor={colorSet}
                  leftColor={inspectMode ? '#e2e8f0' : '#0b1f3a'}
                  rightColor={c3}
                />
              );
            }
          }
        }
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <defs>
              <radialGradient id="stageGlow" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor={c0} stopOpacity="0.22" />
                <stop offset="100%" stopColor="#081729" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="320" height="190" rx="16" fill="#081729" />
            <circle cx="160" cy="95" r="90" fill="url(#stageGlow)" />
            {cubes}
            {inspectMode && (
              <g>
                <line x1="28" y1="95" x2="292" y2="95" stroke="#c9a227" strokeDasharray="4 4" strokeWidth="1.4" />
                <line x1="160" y1="16" x2="160" y2="174" stroke="#c9a227" strokeDasharray="4 4" strokeWidth="1.4" />
              </g>
            )}
          </svg>
        );
      }

      case 'cube-net': {
        const labels = spec.labels || ['أعلى', 'يسار', 'مركز', 'يمين', 'أسفل', 'ذيل'];
        const cells = [
          { x: 112, y: 12, color: c0, label: labels[0] || '' },
          { x: 64, y: 54, color: c1, label: labels[1] || '' },
          { x: 112, y: 54, color: c2, label: labels[2] || '' },
          { x: 160, y: 54, color: c3, label: labels[3] || '' },
          { x: 112, y: 96, color: '#0891b2', label: labels[4] || '' },
          { x: 112, y: 138, color: '#db2777', label: labels[5] || '' },
        ];
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            {cells.map((cell, idx) => (
              <g key={idx}>
                <rect
                  x={cell.x}
                  y={cell.y}
                  width="44"
                  height="38"
                  rx="6"
                  fill={cell.color}
                  stroke="#ffffff"
                  strokeWidth={inspectMode && (idx === 0 || idx === 4) ? '2.5' : '1.2'}
                />
                <text
                  x={cell.x + 22}
                  y={cell.y + 23}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9"
                  fontWeight="700"
                >
                  {cell.label.slice(0, 7)}
                </text>
              </g>
            ))}
            {inspectMode && (
              <path
                d="M158 31 C220 31, 220 115, 158 115"
                fill="none"
                stroke="#c9a227"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            )}
          </svg>
        );
      }

      case 'polygon-geo': {
        const sides = Math.max(5, Math.min(12, spec.primaryValue));
        const cx = 160;
        const cy = 95;
        const r = 68;
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < sides; i++) {
          const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
          pts.push({
            x: cx + r * Math.cos(angle),
            y: cy + r * Math.sin(angle),
          });
        }
        const polyStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            <circle cx={cx} cy={cy} r={r + 8} fill="none" stroke={c1} strokeOpacity="0.35" strokeDasharray="3 4" />
            <polygon points={polyStr} fill={c0} fillOpacity="0.18" stroke={c0} strokeWidth="2.5" />
            {(inspectMode || sides <= 9) &&
              pts.map((p1, i) =>
                pts.slice(i + 2).map((p2, j) => {
                  if (i === 0 && j === pts.length - 3) return null;
                  return (
                    <line
                      key={`d-${i}-${j}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={[c1, c2, c3][(i + j) % 3]}
                      strokeWidth="1.2"
                      strokeOpacity="0.7"
                    />
                  );
                })
              )}
            {pts.map((p, idx) => (
              <circle key={`v-${idx}`} cx={p.x} cy={p.y} r="4.5" fill={[c0, c1, c2, c3][idx % 4]} stroke="#fff" strokeWidth="1" />
            ))}
          </svg>
        );
      }

      case 'magic-cards': {
        const cards = [
          { x: 34, rot: -8, fill: c0, sym: '★' },
          { x: 102, rot: -2, fill: c1, sym: '◆' },
          { x: 170, rot: 3, fill: c2, sym: '⬢' },
          { x: 238, rot: 8, fill: c3, sym: '▲' },
        ];
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            {cards.map((card, i) => (
              <g
                key={i}
                transform={`translate(${card.x}, 38) rotate(${inspectMode ? 0 : card.rot}, 26, 52)`}
              >
                <rect
                  width="54"
                  height="108"
                  rx="10"
                  fill={card.fill}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                />
                <rect x="6" y="6" width="42" height="96" rx="6" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeDasharray="3 2" />
                <text x="27" y="62" textAnchor="middle" fill="#ffffff" fontSize="26" fontWeight="800">
                  {card.sym}
                </text>
              </g>
            ))}
          </svg>
        );
      }

      case 'optical-contrast': {
        const size = 6;
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            <g transform="translate(88, 22)">
              {Array.from({ length: size }).map((_, row) =>
                Array.from({ length: size }).map((__, col) => {
                  const isEven = (row + col) % 2 === 0;
                  const fill = isEven ? (inspectMode ? '#94a3b8' : c0) : c1;
                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={col * 24}
                      y={row * 24}
                      width="22"
                      height="22"
                      rx="3"
                      fill={fill}
                    />
                  );
                })
              )}
              {!inspectMode && (
                <>
                  <circle cx="72" cy="72" r="26" fill={c2} fillOpacity="0.45" stroke="#fff" strokeWidth="1.5" />
                  <rect x="46" y="46" width="24" height="24" rx="4" fill="#94a3b8" />
                  <rect x="94" y="94" width="24" height="24" rx="4" fill="#94a3b8" />
                </>
              )}
            </g>
          </svg>
        );
      }

      case 'optical-lines': {
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            {/* Top Muller-Lyer line */}
            <line x1="85" y1="58" x2="235" y2="58" stroke={c0} strokeWidth="4" />
            <polyline points="103,43 85,58 103,73" fill="none" stroke={c1} strokeWidth="3" />
            <polyline points="217,43 235,58 217,73" fill="none" stroke={c1} strokeWidth="3" />
            {/* Bottom Muller-Lyer line (exact same length 150px!) */}
            <line x1="85" y1="128" x2="235" y2="128" stroke={c2} strokeWidth="4" />
            <polyline points="67,113 85,128 67,143" fill="none" stroke={c3} strokeWidth="3" />
            <polyline points="253,113 235,128 253,143" fill="none" stroke={c3} strokeWidth="3" />
            {inspectMode && (
              <g>
                <line x1="85" y1="30" x2="85" y2="160" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="4 3" />
                <line x1="235" y1="30" x2="235" y2="160" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="4 3" />
              </g>
            )}
          </svg>
        );
      }

      case 'color-stroop': {
        const blocks = [
          { word: 'أحمر', ink: c1, bg: '#132f55' },
          { word: 'أزرق', ink: c2, bg: '#1e293b' },
          { word: 'أخضر', ink: c0, bg: '#0f172a' },
          { word: 'ذهبي', ink: c3, bg: '#172554' },
        ];
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            {blocks.map((b, idx) => {
              const col = idx % 2;
              const row = Math.floor(idx / 2);
              const x = 30 + col * 136;
              const y = 24 + row * 74;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width="124"
                    height="62"
                    rx="12"
                    fill={b.bg}
                    stroke={inspectMode ? b.ink : '#ffffff'}
                    strokeOpacity={inspectMode ? '0.9' : '0.2'}
                    strokeWidth="2"
                  />
                  <text
                    x={x + 62}
                    y={y + 39}
                    textAnchor="middle"
                    fill={b.ink}
                    fontSize="20"
                    fontWeight="800"
                  >
                    {b.word}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      default: {
        // scale-paradox
        return (
          <svg viewBox="0 0 320 190" className="w-full h-44 sm:h-48" role="img" aria-label={title}>
            <rect width="320" height="190" rx="16" fill="#081729" />
            <line x1="160" y1="30" x2="160" y2="155" stroke="#c9a227" strokeWidth="3.5" />
            <polygon points="130,162 190,162 178,150 142,150" fill="#c9a227" />
            <g transform={`rotate(${inspectMode ? 0 : -6}, 160, 52)`}>
              <line x1="65" y1="52" x2="255" y2="52" stroke="#ffffff" strokeWidth="3" />
              <circle cx="72" cy="84" r="22" fill={c1} stroke="#fff" strokeWidth="1.5" />
              <rect x="226" y="64" width="40" height="40" rx="8" fill={c2} stroke="#fff" strokeWidth="1.5" />
              <polygon points="160,26 172,46 148,46" fill={c3} />
            </g>
          </svg>
        );
      }
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden bg-[#081729] border border-[#0b1f3a]/15 relative">
      {renderGraphic()}
      <div className="px-3.5 py-2.5 bg-[#0b1f3a] text-white flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[#c9a227] shrink-0" />
          <span className="truncate text-white/85">
            {spec.labels && spec.labels.length > 0 ? spec.labels.join(' · ') : 'تمثيل هندسي وبصري'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setInspectMode((v) => !v)}
          className="min-h-[32px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[#c9a227] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          {spec.kind === 'optical-lines' || spec.kind === 'optical-contrast' ? (
            <Eye className="w-3.5 h-3.5" />
          ) : (
            <Layers className="w-3.5 h-3.5" />
          )}
          <span>{inspectMode ? 'الوضع العادي' : 'فحص الحقيقة'}</span>
        </button>
      </div>
    </div>
  );
};
