import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  BookOpen,
} from 'lucide-react';
import {
  FAB_MODULES,
  FAB_STEPS_1000,
  filterFabSteps,
  getFabStepTelemetry,
  type FabModuleId,
  type FabOperationType,
  type WaferTrack,
} from '../fabrication/fabProcess1000';
import { STAGE_SPECS, type StageId } from '../physics/quantumTransition';
import {
  WaferCrossSectionCanvas,
  type FabVisualMode,
} from './WaferCrossSectionCanvas';
import { FabAnalyticsCharts } from './FabAnalyticsCharts';

interface FabricationStudioViewProps {
  onOpenDieCad: (t?: number) => void;
  onOpenManual: (anchorId?: string) => void;
  onExportTravelerCsv: () => void;
}

const PAGE_SIZE = 25;

const WAFER_TRACKS: readonly (WaferTrack | 'ALL')[] = [
  'ALL',
  'QPU Sapphire',
  'Si Interposer',
  '4K Cryo-AI CMOS',
  '3D Package & Cryo',
];

const OPERATION_TYPES: readonly (FabOperationType | 'ALL')[] = [
  'ALL',
  'Clean',
  'Deposition',
  'Lithography',
  'Etch',
  'Oxidation',
  'CMP & Bond',
  'Metrology',
  'Cryo & Test',
];

function formatTemp(tempK: number): string {
  if (tempK < 1) {
    return `${(tempK * 1000).toFixed(1)} mK`;
  }
  const c = tempK - 273.15;
  if (tempK <= 10) {
    return `${tempK.toFixed(1)} K`;
  }
  return `${tempK.toFixed(0)} K (${c >= 0 ? '+' : ''}${c.toFixed(0)} °C)`;
}

function stageToT(stage: StageId | 'SYS'): number {
  if (stage === 'SYS') return 16;
  const found = STAGE_SPECS.find((s) => s.id === stage);
  return found ? found.tValue : 16;
}

export function FabricationStudioView({
  onOpenDieCad,
  onOpenManual,
  onExportTravelerCsv,
}: FabricationStudioViewProps) {
  const [activeStep, setActiveStep] = useState<number>(1000);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 10 | 50>(10);
  const [visualMode, setVisualMode] = useState<FabVisualMode>('cross-section');

  // MES Run-Sheet Explorer Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [moduleFilter, setModuleFilter] = useState<FabModuleId | 'ALL'>('ALL');
  const [trackFilter, setTrackFilter] = useState<WaferTrack | 'ALL'>('ALL');
  const [opFilter, setOpFilter] = useState<FabOperationType | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(Math.ceil(1000 / PAGE_SIZE));

  // Continuous cleanroom build playback across steps 1 -> 1000
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = 120;
    const stepDelta = speedMultiplier === 1 ? 1 : speedMultiplier === 10 ? 3 : 12;
    const id = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= 1000) {
          setIsPlaying(false);
          return 1000;
        }
        return Math.min(1000, prev + stepDelta);
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speedMultiplier]);

  const telemetry = useMemo(
    () => getFabStepTelemetry(activeStep),
    [activeStep]
  );

  const filteredSteps = useMemo(
    () =>
      filterFabSteps({
        query: searchQuery,
        moduleId: moduleFilter,
        waferTrack: trackFilter,
        operationType: opFilter,
      }),
    [searchQuery, moduleFilter, trackFilter, opFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredSteps.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageSteps = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSteps.slice(start, start + PAGE_SIZE);
  }, [filteredSteps, safePage]);

  const selectStep = (next: number) => {
    setIsPlaying(false);
    const clamped = Math.max(1, Math.min(1000, Math.round(next)));
    setActiveStep(clamped);
  };

  const handleTogglePlay = () => {
    setIsPlaying((playing) => {
      if (!playing && activeStep >= 1000) {
        setActiveStep(1);
      }
      return !playing;
    });
  };

  const handleLocateActiveStepInTable = () => {
    setSearchQuery('');
    setModuleFilter('ALL');
    setTrackFilter('ALL');
    setOpFilter('ALL');
    setPage(Math.ceil(activeStep / PAGE_SIZE));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setModuleFilter('ALL');
    setTrackFilter('ALL');
    setOpFilter('ALL');
    setPage(1);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    moduleFilter !== 'ALL' ||
    trackFilter !== 'ALL' ||
    opFilter !== 'ALL';

  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
      {/* Compiled Fabrication Header & 4-Metric Telemetry Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-1.5">
              <span>COMPILED SEMICONDUCTOR MES RUN-SHEET</span>
              <span aria-hidden="true">·</span>
              <span>LOT QRA-6-100-60</span>
              <span aria-hidden="true">·</span>
              <span>1,000 PROCESS STEPS / 12 MODULES</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Quantum AI Chip 1,000-Step Fabrication Compiler &amp; Wafer Simulator
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Interactive cleanroom execution model compiling every wafer, lithography mask, Josephson junction, TSV interposer, 28 nm 4 K Cryo-CMOS AI layer, indium flip-chip bond, and 15 mK cryogenic bring-up step into one synchronized visual build.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => onOpenDieCad(stageToT(telemetry.step.equationStage))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
              <span>Inspect Die CAD</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenManual('manual-fabrication')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-600" />
              <span>Open Manual</span>
            </button>
            <button
              type="button"
              onClick={onExportTravelerCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export 1,000-Step CSV</span>
            </button>
          </div>
        </div>

        {/* 4-Column Tabular Telemetry Strip */}
        <div className="mt-4 pt-3.5 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500">Active Fabrication Step</div>
            <div
              data-testid="fab-active-step-kpi"
              className="font-mono font-semibold text-slate-900 text-sm mt-0.5 tabular-nums"
            >
              {telemetry.step.code} · {telemetry.step.stepNumber} / {FAB_STEPS_1000.length} ({telemetry.percentComplete.toFixed(1)}%)
            </div>
          </div>
          <div>
            <div className="text-slate-500">Compound Wafer Yield</div>
            <div className="font-mono font-semibold text-blue-700 text-sm mt-0.5 tabular-nums">
              {telemetry.cumulativeYieldPct.toFixed(2)}% (Final {telemetry.finalProjectedYieldPct.toFixed(1)}%)
            </div>
          </div>
          <div>
            <div className="text-slate-500">Cumulative Fab Cycle Time</div>
            <div className="font-mono font-semibold text-slate-900 text-sm mt-0.5 tabular-nums">
              {telemetry.cumulativeHours.toFixed(1)} hrs / {telemetry.totalHoursAll.toFixed(1)} hrs
            </div>
          </div>
          <div>
            <div className="text-slate-500">Metrology Gates &amp; Thermal State</div>
            <div className="font-mono font-semibold text-cyan-700 text-sm mt-0.5 tabular-nums">
              {telemetry.metrologyCompleted}/{telemetry.totalMetrologyGates} QC · {formatTemp(telemetry.step.temperatureK)}
            </div>
          </div>
        </div>
      </section>

      {/* Main Asymmetric Split Console: Left Scrubber & Recipe + Right Visual Wafer Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-[368px_minmax(0,1fr)] gap-5 items-stretch">
        {/* Left Step Scrubber & Active Recipe Telemetry Card */}
        <aside className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            {/* Step Scrubber Control Block */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="fab-step-slider"
                  className="text-xs font-semibold text-slate-900"
                >
                  Process Step Scrubber
                </label>
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {telemetry.step.code}
                </span>
              </div>

              <input
                id="fab-step-slider"
                type="range"
                min={1}
                max={1000}
                step={1}
                value={activeStep}
                onChange={(e) => selectStep(Number(e.target.value))}
                className="lab-slider w-full"
              />

              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1 tabular-nums">
                <span>1 (Sapphire)</span>
                <span>256 (EBL JJ)</span>
                <span>536 (Cryo-AI)</span>
                <span>1000 (15mK)</span>
              </div>

              {/* Transport & Playback Speed Row */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Play Build</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectStep(activeStep - 1)}
                    aria-label="Previous fabrication step"
                    className="px-2 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-mono text-slate-700 hover:bg-slate-50"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    onClick={() => selectStep(activeStep + 1)}
                    aria-label="Next fabrication step"
                    className="px-2 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-mono text-slate-700 hover:bg-slate-50"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => selectStep(1)}
                    aria-label="Reset to step 1"
                    className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
                  {([1, 10, 50] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeedMultiplier(sp)}
                      aria-pressed={speedMultiplier === sp}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-medium transition-colors whitespace-nowrap ${
                        speedMultiplier === sp
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Step Recipe Telemetry Specification */}
            <div className="pt-3.5 border-t border-slate-200 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                <span>
                  {telemetry.module.id} · {telemetry.step.waferTrack}
                </span>
                <span className="text-blue-700 font-semibold">
                  {telemetry.step.operationType}
                </span>
              </div>

              <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                {telemetry.step.title}
              </h3>

              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs pt-1">
                <div className="col-span-2">
                  <dt className="text-[11px] text-slate-500">Cleanroom Tool</dt>
                  <dd className="font-mono text-slate-900 font-medium mt-0.5">
                    {telemetry.step.tool}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Environment</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {telemetry.step.chamberEnv}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Pressure</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {telemetry.step.pressureSpec}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Temperature</dt>
                  <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {formatTemp(telemetry.step.temperatureK)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Duration / Yield</dt>
                  <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                    {telemetry.step.durationMin}m · {(telemetry.step.stepYield * 100).toFixed(3)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Target Layer</dt>
                  <dd className="font-mono text-blue-700 font-medium mt-0.5">
                    {telemetry.step.targetLayer}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500">Critical Dimension</dt>
                  <dd className="font-mono text-slate-800 mt-0.5 tabular-nums">
                    {telemetry.step.criticalDimensionNm
                      ? `${telemetry.step.criticalDimensionNm} nm`
                      : 'Global / Wafer'}
                  </dd>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-100">
                  <dt className="text-[11px] text-slate-500">In-Line Acceptance Spec Gate</dt>
                  <dd className="text-xs font-medium text-emerald-800 mt-0.5 leading-snug">
                    ● {telemetry.step.specGate}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-500">
              Equation Link: {telemetry.step.equationStage}
            </span>
            <button
              type="button"
              onClick={() => onOpenDieCad(stageToT(telemetry.step.equationStage))}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              <span>Inspect in Die CAD</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>

        {/* Right Interactive Wafer Stack / Litho Mask / Wafer Yield Canvas */}
        <WaferCrossSectionCanvas
          telemetry={telemetry}
          isPlaying={isPlaying}
          visualMode={visualMode}
          onChangeVisualMode={setVisualMode}
        />
      </div>

      {/* Compiled 12-Module Ribbon + Yield/Thermal Curves + Subsystem Progress */}
      <FabAnalyticsCharts
        telemetry={telemetry}
        activeStep={activeStep}
        onSelectStep={selectStep}
        onSelectModuleFilter={(modId) => {
          setModuleFilter(modId);
          setPage(1);
        }}
      />

      {/* Interactive Searchable 1,000-Step MES Traveler Table */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Compiled 1,000-Step MES Fabrication Traveler ({filteredSteps.length.toLocaleString()} {filteredSteps.length === 1 ? 'step' : 'steps'})
            </h2>
            <p className="text-xs text-slate-500">
              Click any row to synchronize the wafer cross-section, lithography mask stack, and telemetry curves
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <button
              type="button"
              onClick={handleLocateActiveStepInTable}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Locate {telemetry.step.code}
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search step, tool, layer, gate..."
              aria-label="Search 1000 fabrication steps"
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white w-56 max-w-full"
            />
          </div>

          <select
            aria-label="Filter by fabrication module"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value as FabModuleId | 'ALL');
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All 12 Modules (1,000 steps)</option>
            {FAB_MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}: {m.shortName} ({m.startStep}–{m.endStep})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by operation type"
            value={opFilter}
            onChange={(e) => {
              setOpFilter(e.target.value as FabOperationType | 'ALL');
              setPage(1);
            }}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {OPERATION_TYPES.map((op) => (
              <option key={op} value={op}>
                {op === 'ALL' ? 'All Operations' : op}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap max-w-full items-center gap-1 p-0.5 bg-slate-100 rounded-md">
            {WAFER_TRACKS.map((trk) => (
              <button
                key={trk}
                type="button"
                onClick={() => {
                  setTrackFilter(trk);
                  setPage(1);
                }}
                aria-pressed={trackFilter === trk}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  trackFilter === trk
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {trk === 'ALL' ? 'All Tracks' : trk}
              </button>
            ))}
          </div>
        </div>

        {/* Paginated MES Table */}
        {filteredSteps.length === 0 ? (
          <div className="mt-4 py-10 text-center text-xs text-slate-500 border border-slate-200 rounded-md bg-slate-50/50">
            No fabrication steps matched the current filters. Reset filters to browse all 1,000 compiled steps.
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Step</th>
                    <th className="py-2 px-2 font-medium">Mod</th>
                    <th className="py-2 px-2 font-medium">Track</th>
                    <th className="py-2 px-2 font-medium">Op</th>
                    <th className="py-2 px-2 font-medium">Process Operation</th>
                    <th className="py-2 px-2 font-medium">Cleanroom Tool</th>
                    <th className="py-2 px-2 font-medium text-right">Temp</th>
                    <th className="py-2 pl-2 font-medium">Acceptance Gate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageSteps.map((st) => {
                    const isActive = st.stepNumber === activeStep;
                    return (
                      <tr
                        key={st.code}
                        onClick={() => selectStep(st.stepNumber)}
                        className={`cursor-pointer transition-colors align-top ${
                          isActive
                            ? 'bg-blue-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 pr-3 font-mono font-semibold whitespace-nowrap tabular-nums">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectStep(st.stepNumber);
                            }}
                            className={`text-left hover:underline ${
                              isActive ? 'text-blue-700' : 'text-slate-900'
                            }`}
                          >
                            {st.code}
                          </button>
                        </td>
                        <td className="py-2 px-2 font-mono text-slate-600 whitespace-nowrap">
                          {st.moduleId}
                        </td>
                        <td className="py-2 px-2 text-slate-600 whitespace-nowrap">
                          {st.waferTrack}
                        </td>
                        <td className="py-2 px-2 font-mono text-blue-700 whitespace-nowrap">
                          {st.operationType}
                        </td>
                        <td className="py-2 px-2 text-slate-900 font-medium leading-snug min-w-[240px]">
                          {st.title}
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {st.tool}
                        </td>
                        <td className="py-2 px-2 font-mono text-slate-700 text-right whitespace-nowrap tabular-nums">
                          {st.temperatureK < 1
                            ? `${(st.temperatureK * 1000).toFixed(0)} mK`
                            : `${st.temperatureK.toFixed(0)} K`}
                        </td>
                        <td className="py-2 pl-2 text-slate-600 leading-snug min-w-[200px]">
                          {st.specGate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="font-mono text-slate-500 tabular-nums">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredSteps.length)} of{' '}
                {filteredSteps.length.toLocaleString()} steps · Page {safePage} / {totalPages}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
