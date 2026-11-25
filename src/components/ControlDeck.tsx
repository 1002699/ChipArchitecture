import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Layers,
  Crosshair,
  Grid2x2,
} from 'lucide-react';
import {
  STAGE_SPECS,
  type StageId,
  type TransitionParams,
} from '../physics/quantumTransition';

export interface CanvasLayerOptions {
  showVectorField: boolean;
  showCrosshair: boolean;
  showMatrixOverlay: boolean;
}

interface ControlDeckProps {
  currentT: number;
  activeStage: StageId;
  isPlaying: boolean;
  playbackSpeed: number;
  params: TransitionParams;
  layers: CanvasLayerOptions;
  onChangeT: (t: number) => void;
  onTogglePlay: () => void;
  onStepBackward: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onUpdateParam: <K extends keyof TransitionParams>(key: K, value: TransitionParams[K]) => void;
  onToggleLayer: (key: keyof CanvasLayerOptions) => void;
}

export function ControlDeck({
  currentT,
  activeStage,
  isPlaying,
  playbackSpeed,
  params,
  layers,
  onChangeT,
  onTogglePlay,
  onStepBackward,
  onStepForward,
  onReset,
  onChangeSpeed,
  onUpdateParam,
  onToggleLayer,
}: ControlDeckProps) {
  const speeds = [0.5, 1, 2];

  return (
    <aside
      aria-label="Evolution and Parameter Controls"
      className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col gap-4"
    >
      {/* Evolution Timeline & Transport */}
      <div>
        <div className="flex items-baseline justify-between mb-1.5">
          <label
            htmlFor="evolution-t-slider"
            className="text-sm font-semibold text-slate-900"
          >
            Evolution Parameter
          </label>
          <span
            data-testid="current-t-readout"
            className="font-mono tabular-nums text-sm font-semibold text-blue-700"
          >
            T = {currentT.toFixed(2)}
          </span>
        </div>

        <input
          id="evolution-t-slider"
          type="range"
          min={12}
          max={16}
          step={0.01}
          value={currentT}
          onChange={(e) => onChangeT(parseFloat(e.target.value))}
          className="lab-slider w-full"
          aria-label="Evolution parameter T from 12 to 16"
        />

        <div className="grid grid-cols-4 gap-1.5 mt-2.5">
          {STAGE_SPECS.map((stage) => {
            const active = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onChangeT(stage.tValue)}
                className={`px-2 py-1.5 rounded text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {stage.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Transport Bar */}
        <div className="mt-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onStepBackward}
            aria-label="Step backward to previous epoch"
            title="Previous epoch"
            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onStepForward}
            aria-label="Step forward to next epoch"
            title="Next epoch"
            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset simulation parameters and time"
            title="Reset all"
            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
          <span>Playback rate</span>
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
            {speeds.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => onChangeSpeed(sp)}
                aria-pressed={playbackSpeed === sp}
                className={`px-2 py-0.5 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                  playbackSpeed === sp
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* Stage Parameters */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-900">QPU Bias & Routing</h2>
          <span className="text-xs text-slate-500">Cryo solver</span>
        </div>

        {/* T=12 Sector Weight */}
        <div>
          <div className="flex items-baseline justify-between text-xs mb-0.5">
            <label htmlFor="param-sector-weight" className="font-medium text-slate-700">
              Bank A / B Drive p₇ (7Q / 5Q)
            </label>
            <span className="font-mono tabular-nums text-slate-900">
              {params.sectorWeight7.toFixed(2)} / {(1 - params.sectorWeight7).toFixed(2)}
            </span>
          </div>
          <input
            id="param-sector-weight"
            type="range"
            min={0.1}
            max={0.9}
            step={0.01}
            value={params.sectorWeight7}
            onChange={(e) => onUpdateParam('sectorWeight7', parseFloat(e.target.value))}
            className="lab-slider w-full"
          />
        </div>

        {/* Phase Detuning */}
        <div>
          <div className="flex items-baseline justify-between text-xs mb-0.5">
            <label htmlFor="param-detuning" className="font-medium text-slate-700">
              Bank Detuning Δω
            </label>
            <span className="font-mono tabular-nums text-slate-900">
              {params.detuning.toFixed(2)} rad
            </span>
          </div>
          <input
            id="param-detuning"
            type="range"
            min={0}
            max={1.2}
            step={0.02}
            value={params.detuning}
            onChange={(e) => onUpdateParam('detuning', parseFloat(e.target.value))}
            className="lab-slider w-full"
          />
        </div>

        {/* T=13 Tensor Coupling */}
        <div>
          <div className="flex items-baseline justify-between text-xs mb-0.5">
            <label htmlFor="param-tensor-coupling" className="font-medium text-slate-700">
              SQUID Coupler Bias κ (3×2)
            </label>
            <span className="font-mono tabular-nums text-slate-900">
              {params.tensorCoupling.toFixed(2)}
            </span>
          </div>
          <input
            id="param-tensor-coupling"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.tensorCoupling}
            onChange={(e) => onUpdateParam('tensorCoupling', parseFloat(e.target.value))}
            className="lab-slider w-full"
          />
        </div>

        {/* T=15 Holonomy Polar Angle */}
        <div>
          <div className="flex items-baseline justify-between text-xs mb-0.5">
            <label htmlFor="param-holonomy-theta" className="font-medium text-slate-700">
              Flux-Loop Polar Angle θ₀
            </label>
            <span className="font-mono tabular-nums text-slate-900">
              {params.holonomyTheta.toFixed(2)} rad
            </span>
          </div>
          <input
            id="param-holonomy-theta"
            type="range"
            min={0.2}
            max={2.9}
            step={0.02}
            value={params.holonomyTheta}
            onChange={(e) => onUpdateParam('holonomyTheta', parseFloat(e.target.value))}
            className="lab-slider w-full"
          />
        </div>

        {/* T=15 Winding Number */}
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700">Flux Winding Turns n</span>
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onUpdateParam('windingNumber', n)}
                aria-pressed={params.windingNumber === n}
                aria-label={`Set winding number to ${n}`}
                className={`px-2.5 py-0.5 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                  params.windingNumber === n
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                n={n}
              </button>
            ))}
          </div>
        </div>

        {/* T=16 RG Coarse-Graining Depth */}
        <div>
          <div className="flex items-baseline justify-between text-xs mb-0.5">
            <label htmlFor="param-rg-depth" className="font-medium text-slate-700">
              QEC / RG Rounds m (⧈)
            </label>
            <span className="font-mono tabular-nums text-slate-900">
              {params.rgDepth} rounds
            </span>
          </div>
          <input
            id="param-rg-depth"
            type="range"
            min={1}
            max={8}
            step={1}
            value={params.rgDepth}
            onChange={(e) => onUpdateParam('rgDepth', parseInt(e.target.value, 10))}
            className="lab-slider w-full"
          />
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* Restrained 3-column Die Overlay Toggles */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-700">Die CAD Overlays</span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleLayer('showVectorField')}
            aria-pressed={layers.showVectorField}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              layers.showVectorField
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Traces</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('showMatrixOverlay')}
            aria-pressed={layers.showMatrixOverlay}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              layers.showMatrixOverlay
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>Inset</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('showCrosshair')}
            aria-pressed={layers.showCrosshair}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              layers.showCrosshair
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Probe</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
