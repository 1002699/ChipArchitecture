import { useMemo } from 'react';
import {
  FAB_MODULE_SUMMARIES,
  getOperationBreakdown,
  getYieldCurveSeries,
  type FabModuleId,
  type FabStepTelemetry,
} from '../fabrication/fabProcess1000';

interface FabAnalyticsChartsProps {
  telemetry: FabStepTelemetry;
  activeStep: number;
  onSelectStep: (step: number) => void;
  onSelectModuleFilter: (mod: FabModuleId) => void;
}

export function FabAnalyticsCharts({
  telemetry,
  activeStep,
  onSelectStep,
  onSelectModuleFilter,
}: FabAnalyticsChartsProps) {
  const series = useMemo(() => getYieldCurveSeries(100), []);
  const opBreakdown = useMemo(() => getOperationBreakdown(), []);

  // SVG Yield + Thermal Dual-Axis Chart Coordinates
  const chartW = 760;
  const chartH = 190;
  const padL = 48;
  const padR = 54;
  const padT = 18;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xForStep = (step: number) => padL + ((step - 1) / 999) * plotW;
  const yForYield = (pct: number) => {
    const minY = 75;
    const maxY = 100;
    const norm = Math.max(0, Math.min(1, (pct - minY) / (maxY - minY)));
    return padT + plotH * (1 - norm);
  };
  const yForLogTemp = (tempK: number) => {
    // Log scale from 0.01 K (10 mK) to 2000 K
    const logMin = Math.log10(0.01);
    const logMax = Math.log10(2000);
    const clamped = Math.max(0.01, Math.min(2000, tempK));
    const norm = (Math.log10(clamped) - logMin) / (logMax - logMin);
    return padT + plotH * (1 - norm);
  };

  const yieldPath = useMemo(
    () =>
      series
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'} ${xForStep(pt.step).toFixed(1)} ${yForYield(pt.yieldPct).toFixed(1)}`
        )
        .join(' '),
    [series]
  );

  const tempPath = useMemo(
    () =>
      series
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'} ${xForStep(pt.step).toFixed(1)} ${yForLogTemp(pt.tempK).toFixed(1)}`
        )
        .join(' '),
    [series]
  );

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * chartW;
    const norm = Math.max(0, Math.min(1, (clickX - padL) / plotW));
    const targetStep = Math.max(1, Math.min(1000, Math.round(1 + norm * 999)));
    onSelectStep(targetStep);
  };

  const cursorX = xForStep(activeStep);
  const cursorY = yForYield(telemetry.cumulativeYieldPct);

  const subsystemBars = [
    { label: 'REG-7A ⊕ 5B Banks', pct: telemetry.subsystemProgress.reg7a5b, color: 'bg-slate-800' },
    { label: 'BUS-3X2 SQUID Core', pct: telemetry.subsystemProgress.bus3x2, color: 'bg-blue-600' },
    { label: 'HOL-POLE Berry Ring', pct: telemetry.subsystemProgress.holPole, color: 'bg-amber-600' },
    { label: 'RG-100 TSV Interposer', pct: telemetry.subsystemProgress.rg100, color: 'bg-cyan-600' },
    { label: '28 nm 4K Cryo-AI ASIC', pct: telemetry.subsystemProgress.cryoAi, color: 'bg-indigo-600' },
    { label: '60-Pad Cavity & 15 mK', pct: telemetry.subsystemProgress.pkg60, color: 'bg-emerald-600' },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* 12-Module Proportional 1,000-Step Fabrication Timeline Ribbon */}
      <section className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              12-Module Process Flow Ribbon (1,000 Compiled Steps)
            </h2>
            <p className="text-xs text-slate-500">
              Click any module block to jump directly to its starting step and filter the MES traveler
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Active: {telemetry.module.id} (Steps {telemetry.module.startStep}–{telemetry.module.endStep})
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {FAB_MODULE_SUMMARIES.map((mod) => {
            const isCurrent = mod.id === telemetry.module.id;
            const isDone = activeStep > mod.endStep;
            const modProgress = isDone
              ? 100
              : activeStep < mod.startStep
                ? 0
                : Math.round(
                    ((activeStep - mod.startStep + 1) / mod.stepCount) * 100
                  );

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  onSelectStep(mod.startStep);
                  onSelectModuleFilter(mod.id);
                }}
                className={`text-left p-2.5 rounded-md border transition-colors flex flex-col justify-between gap-1.5 ${
                  isCurrent
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                  <span
                    className={`font-semibold ${isCurrent ? 'text-blue-700' : 'text-slate-700'}`}
                  >
                    {mod.id}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {mod.stepCount} stp
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-900 leading-snug truncate">
                  {mod.shortName}
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${modProgress}%`,
                      backgroundColor: mod.accentHex,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 tabular-nums">
                  <span>{mod.startStep}–{mod.endStep}</span>
                  <span>{mod.totalHours}h</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Analytical Band: Yield/Thermal Profile + Subsystem & Operation Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-5">
        {/* Dual-Axis Cumulative Yield & Process Temperature Chart */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Compound Yield &amp; Process Thermal Profile (Steps 1 → 1,000)
              </h3>
              <p className="text-xs text-slate-500">
                Click anywhere on the curve to scrub to that exact cleanroom step
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono">
              <span className="text-blue-700">— Yield (%)</span>
              <span className="text-cyan-700">- - Temp (log K)</span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto cursor-crosshair select-none"
            role="img"
            aria-label="Cumulative wafer yield and process temperature curve across 1,000 steps"
            onClick={handleSvgClick}
          >
            {/* Horizontal grid lines */}
            {[100, 95, 90, 85, 80, 75].map((pct) => {
              const y = yForYield(pct);
              return (
                <g key={pct}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[9.5px]"
                  >
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* Right log-temperature axis ticks */}
            {[
              { k: 1000, label: '1000K' },
              { k: 300, label: '300K' },
              { k: 4, label: '4K' },
              { k: 0.015, label: '15mK' },
            ].map((tk) => {
              const y = yForLogTemp(tk.k);
              return (
                <text
                  key={tk.label}
                  x={chartW - padR + 8}
                  y={y + 3}
                  className="fill-cyan-700 font-mono text-[9px]"
                >
                  {tk.label}
                </text>
              );
            })}

            {/* X-axis step markers */}
            {[1, 200, 400, 600, 800, 1000].map((st) => {
              const x = xForStep(st);
              return (
                <g key={st}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={chartH - 8}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[9.5px]"
                  >
                    {st}
                  </text>
                </g>
              );
            })}

            {/* Log-scale process thermal curve */}
            <path
              d={tempPath}
              fill="none"
              stroke="#0891b2"
              strokeWidth="1.4"
              strokeDasharray="4 3"
              opacity="0.85"
            />

            {/* Compound yield curve */}
            <path
              d={yieldPath}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.2"
            />

            {/* Active step playhead hairline + marker */}
            <line
              x1={cursorX}
              y1={padT}
              x2={cursorX}
              y2={padT + plotH}
              stroke="#0f172a"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <circle
              cx={cursorX}
              cy={cursorY}
              r="4.5"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </svg>
        </section>

        {/* Compiled Subsystem Completion & Cleanroom Operation Distribution */}
        <section className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
              Chip Architecture Build Progress
            </h3>
            <div className="space-y-2">
              {subsystemBars.map((sb) => (
                <div key={sb.label} className="text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-700">{sb.label}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {sb.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${sb.color}`}
                      style={{ width: `${sb.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-900 mb-2">
              1,000-Step Operation Mix
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono">
              {opBreakdown.map((op) => (
                <div
                  key={op.type}
                  className="flex items-center justify-between text-slate-600"
                >
                  <span className="truncate">{op.type}</span>
                  <span className="text-slate-900 font-semibold tabular-nums">
                    {op.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
