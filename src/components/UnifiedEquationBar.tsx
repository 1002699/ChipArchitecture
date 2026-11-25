import {
  MORPHISM_SPECS,
  STAGE_SPECS,
  type MorphismId,
  type StageId,
} from '../physics/quantumTransition';
import { STAGE_HARDWARE_SUBTITLES } from '../physics/chipArchitecture';
import { MathTex } from './MathTex';

interface UnifiedEquationBarProps {
  currentT: number;
  activeStage: StageId;
  activeMorphism: MorphismId | null;
  onSelectT: (t: number) => void;
}

export function UnifiedEquationBar({
  currentT,
  activeStage,
  activeMorphism,
  onSelectT,
}: UnifiedEquationBarProps) {
  const progressPct = ((currentT - 12) / 4) * 100;

  return (
    <section
      id="equation"
      aria-label="Unified Equation to Quantum Chip Architecture Mapping"
      className="bg-white border-b border-slate-200"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 mb-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900">
              Quantum Chip Architecture (T = 12 → T = 16)
            </h1>
            <span className="text-xs sm:text-sm text-slate-500">
              Superconducting QPU floorplan compiled from the trough-to-revival unified equation
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>18×18 mm Si Die</span>
            <span aria-hidden="true">·</span>
            <span>15 mK MXC</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-900 font-semibold">T = {currentT.toFixed(2)}</span>
          </div>
        </div>

        {/* Interactive Unified Equation -> QPU Subsystem Flow */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[840px] grid grid-cols-[1.18fr_auto_0.92fr_auto_1.28fr_auto_1.18fr] items-center gap-2">
            {STAGE_SPECS.map((stage, idx) => {
              const isSelected = activeStage === stage.id && activeMorphism === null;
              const isActiveRegion = activeStage === stage.id;
              const morphism = MORPHISM_SPECS[idx];
              const isMorphismActive = morphism && activeMorphism === morphism.id;

              return (
                <div key={stage.id} className="contents">
                  <button
                    type="button"
                    onClick={() => onSelectT(stage.tValue)}
                    aria-pressed={isActiveRegion}
                    aria-label={`Select ${stage.underbraceLabel} (${STAGE_HARDWARE_SUBTITLES[stage.id]})`}
                    className={`group relative flex flex-col items-center justify-between px-3 py-2 rounded-lg border text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-600 text-slate-900'
                        : isActiveRegion
                        ? 'bg-slate-50 border-blue-300 text-slate-900'
                        : 'bg-slate-50/40 border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-h-[50px] flex items-center justify-center text-slate-900 text-[15px]">
                      <MathTex tex={stage.latex} display />
                    </div>
                    <div className="w-full mt-1.5 pt-1.5 border-t border-slate-200/80 flex flex-col items-center gap-0.5">
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          isActiveRegion ? 'text-blue-700' : 'text-slate-800 group-hover:text-slate-900'
                        }`}
                      >
                        {STAGE_HARDWARE_SUBTITLES[stage.id]}
                      </span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {stage.underbraceLabel}
                      </span>
                    </div>
                  </button>

                  {morphism && (
                    <button
                      type="button"
                      onClick={() => onSelectT(morphism.tMid)}
                      aria-pressed={isMorphismActive}
                      aria-label={`Select transition ${morphism.name} at T=${morphism.tMid}`}
                      title={`${morphism.name} (T = ${morphism.tMid.toFixed(1)})`}
                      className={`flex flex-col items-center justify-center px-1.5 py-2 rounded-md border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isMorphismActive
                          ? 'bg-blue-50 border-blue-500 text-blue-800'
                          : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      <span className="text-xs leading-none mb-1 whitespace-nowrap">
                        <MathTex tex={morphism.symbolLatex} />
                      </span>
                      <svg
                        width="44"
                        height="12"
                        viewBox="0 0 44 12"
                        fill="none"
                        aria-hidden="true"
                        className={isMorphismActive ? 'text-blue-600' : 'text-slate-400'}
                      >
                        <line
                          x1="2"
                          y1="6"
                          x2="38"
                          y2="6"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M35 2.5L40 6L35 9.5"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Continuous progress rail aligned beneath the equation */}
        <div className="mt-2.5 relative h-1 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-[width] duration-75"
            style={{ width: `${Math.max(1.5, Math.min(100, progressPct))}%` }}
          />
        </div>
      </div>
    </section>
  );
}
