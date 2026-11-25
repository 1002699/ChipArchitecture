import { useMemo, useRef, useState } from 'react';
import {
  STAGE_SPECS,
  clamp,
  type CurvePoint,
} from '../physics/quantumTransition';

interface TrajectoryChartProps {
  points: CurvePoint[];
  currentT: number;
  onSelectT: (t: number) => void;
}

const WIDTH = 680;
const HEIGHT = 230;
const PAD_L = 46;
const PAD_R = 20;
const PAD_T = 18;
const PAD_B = 34;

export function TrajectoryChart({
  points,
  currentT,
  onSelectT,
}: TrajectoryChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverT, setHoverT] = useState<number | null>(null);

  const plotW = WIDTH - PAD_L - PAD_R;
  const plotH = HEIGHT - PAD_T - PAD_B;

  const toX = (t: number) => PAD_L + ((t - 12) / 4) * plotW;
  const toY = (v: number) => PAD_T + (1 - clamp(v, 0, 1)) * plotH;

  const { fidelityPath, fidelityArea, entanglementPath, berryPath } = useMemo(() => {
    const buildLine = (accessor: (p: CurvePoint) => number) =>
      points
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.T).toFixed(2)} ${toY(accessor(p)).toFixed(2)}`)
        .join(' ');

    const fLine = buildLine((p) => p.revivalFidelity);
    const fArea =
      fLine +
      ` L ${toX(16).toFixed(2)} ${(PAD_T + plotH).toFixed(2)} L ${toX(12).toFixed(2)} ${(PAD_T + plotH).toFixed(2)} Z`;

    return {
      fidelityPath: fLine,
      fidelityArea: fArea,
      entanglementPath: buildLine((p) => p.entanglementNormalized),
      berryPath: buildLine((p) => p.berryPhaseNormalized),
    };
  }, [points, plotH, plotW]);

  const handlePointer = (clientX: number, commit: boolean) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * WIDTH;
    const norm = clamp((relX - PAD_L) / plotW, 0, 1);
    const tVal = 12 + norm * 4;
    setHoverT(tVal);
    if (commit) {
      onSelectT(Number(tVal.toFixed(2)));
    }
  };

  const inspectT = hoverT ?? currentT;
  const inspectPoint = useMemo(() => {
    if (!points.length) return null;
    let best = points[0];
    let bestDist = Infinity;
    for (const p of points) {
      const d = Math.abs(p.T - inspectT);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }, [points, inspectT]);

  const playheadX = toX(currentT);

  return (
    <section
      id="observables"
      aria-label="Trough to Revival Dynamical Curves"
      className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            QPU Pulse-Cycle Telemetry (T = 12 → T = 16)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click anywhere on the waveform to seek chip operating epoch T
          </p>
        </div>

        {/* Legend with clean unboxed text */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-blue-600" aria-hidden="true" />
            <span>Logical Fidelity F(T)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-cyan-600 border-b border-dashed border-cyan-600" aria-hidden="true" />
            <span>Bus Entanglement S/ln2</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-amber-600" aria-hidden="true" />
            <span>Flux Phase |γ|/3π</span>
          </span>
        </div>
      </div>

      {/* Live Hover / Playhead Coordinate Strip */}
      {inspectPoint && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 mb-2">
          <span className="text-slate-900 font-semibold">
            T = {inspectPoint.T.toFixed(2)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            F(T) = <strong className="text-blue-700">{(inspectPoint.revivalFidelity * 100).toFixed(1)}%</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            S/ln2 = <strong className="text-cyan-700">{inspectPoint.entanglementNormalized.toFixed(3)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            |γ|/3π = <strong className="text-amber-700">{inspectPoint.berryPhaseNormalized.toFixed(3)}</strong>
          </span>
        </div>
      )}

      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label="Multi-channel quantum revival fidelity, entanglement entropy, and Berry holonomy chart across T=12 to T=16"
          onMouseMove={(e) => handlePointer(e.clientX, false)}
          onMouseLeave={() => setHoverT(null)}
          onClick={(e) => handlePointer(e.clientX, true)}
        >
          <defs>
            <linearGradient id="revivalAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={WIDTH - PAD_R}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Vertical epoch lines */}
          {STAGE_SPECS.map((stage) => {
            const x = toX(stage.tValue);
            return (
              <g key={stage.id}>
                <line
                  x1={x}
                  y1={PAD_T}
                  x2={x}
                  y2={PAD_T + plotH}
                  stroke="#cbd5e1"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={x}
                  y={HEIGHT - 10}
                  textAnchor="middle"
                  className="fill-slate-600 font-mono text-[10px] font-medium"
                >
                  {stage.shortLabel}
                </text>
              </g>
            );
          })}

          {/* Subtle T=14 midpoint tick */}
          <text
            x={toX(14)}
            y={HEIGHT - 10}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[10px]"
          >
            T = 14
          </text>

          {/* Revival area + curves */}
          <path d={fidelityArea} fill="url(#revivalAreaGrad)" />
          <path
            d={entanglementPath}
            fill="none"
            stroke="#0891b2"
            strokeWidth="1.75"
            strokeDasharray="5 3"
          />
          <path
            d={berryPath}
            fill="none"
            stroke="#d97706"
            strokeWidth="1.75"
          />
          <path
            d={fidelityPath}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.25"
          />

          {/* Hover hairline */}
          {hoverT !== null && (
            <line
              x1={toX(hoverT)}
              y1={PAD_T}
              x2={toX(hoverT)}
              y2={PAD_T + plotH}
              stroke="#94a3b8"
              strokeWidth="1"
            />
          )}

          {/* Active Playhead */}
          <line
            x1={playheadX}
            y1={PAD_T}
            x2={playheadX}
            y2={PAD_T + plotH}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          {inspectPoint && hoverT === null && (
            <circle
              cx={playheadX}
              cy={toY(inspectPoint.revivalFidelity)}
              r="4"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          )}
        </svg>
      </div>
    </section>
  );
}
