import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PARAMS,
  STAGE_SPECS,
  clamp,
  evaluateQuantumTransition,
  generateDynamicalTrajectory,
  type TransitionParams,
} from './physics/quantumTransition';
import {
  computeChipArchitectureTelemetry,
  getDefaultBlockForStage,
  type ChipBlockId,
  type ChipViewMode,
} from './physics/chipArchitecture';
import { exportManualToMarkdown } from './manual/manualData';
import { exportFabTravelerCsv } from './fabrication/fabProcess1000';
import {
  buildTapeOutZipBundle,
  compileChipTapeOutPackage,
  type EdaArtifact,
} from './eda/tapeoutCompiler';
import { UnifiedEquationBar } from './components/UnifiedEquationBar';
import { ControlDeck, type CanvasLayerOptions } from './components/ControlDeck';
import { QuantumCanvasStage } from './components/QuantumCanvasStage';
import { TrajectoryChart } from './components/TrajectoryChart';
import { DerivationPanel } from './components/DerivationPanel';
import { BuildManualView } from './components/BuildManualView';
import { FabricationStudioView } from './components/FabricationStudioView';
import { TapeOutStudioView } from './components/TapeOutStudioView';

type WorkspaceView = 'eda' | 'fab' | 'manual' | 'cad';

const EPOCH_STOPS = STAGE_SPECS.map((s) => s.tValue);

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('eda');
  const [currentT, setCurrentT] = useState<number>(16.0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [params, setParams] = useState<TransitionParams>(DEFAULT_PARAMS);
  const [viewMode, setViewMode] = useState<ChipViewMode>('die');
  const [manualBlockId, setManualBlockId] = useState<ChipBlockId | null>(null);
  const [layers, setLayers] = useState<CanvasLayerOptions>({
    showVectorField: true,
    showCrosshair: true,
    showMatrixOverlay: true,
  });

  // Continuous playback loop advancing T from 12.00 to 16.00
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentT((prev) => {
        const next = prev + dt * 0.48 * playbackSpeed;
        if (next >= 16) {
          setIsPlaying(false);
          return 16;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed]);

  const handleSelectT = useCallback((t: number) => {
    setIsPlaying(false);
    setManualBlockId(null);
    setCurrentT(clamp(t, 12, 16));
  }, []);

  const handleTogglePlay = useCallback(() => {
    setManualBlockId(null);
    setIsPlaying((playing) => {
      if (!playing && currentT >= 15.98) {
        setCurrentT(12);
      }
      return !playing;
    });
  }, [currentT]);

  const handleStepBackward = useCallback(() => {
    setIsPlaying(false);
    setManualBlockId(null);
    setCurrentT((prev) => {
      const prevStops = EPOCH_STOPS.filter((v) => v < prev - 0.05);
      return prevStops.length ? prevStops[prevStops.length - 1] : 12;
    });
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    setManualBlockId(null);
    setCurrentT((prev) => {
      const nextStop = EPOCH_STOPS.find((v) => v > prev + 0.05);
      return nextStop ?? 16;
    });
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setManualBlockId(null);
    setCurrentT(12);
    setParams(DEFAULT_PARAMS);
    setViewMode('die');
  }, []);

  const handleUpdateParam = useCallback(
    <K extends keyof TransitionParams>(key: K, value: TransitionParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleToggleLayer = useCallback((key: keyof CanvasLayerOptions) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleOpenDieCad = useCallback((targetT?: number) => {
    if (typeof targetT === 'number') {
      setCurrentT(clamp(targetT, 12, 16));
      setManualBlockId(null);
    }
    setActiveView('cad');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateManualAnchor = useCallback((anchorId: string) => {
    setActiveView('manual');
    window.setTimeout(() => {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  }, []);

  // Keyboard shortcuts when in CAD view: Space play/pause, Left/Right step T, 1-4 jump epochs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeView !== 'cad') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentT((t) => clamp(Number((t + 0.1).toFixed(2)), 12, 16));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentT((t) => clamp(Number((t - 0.1).toFixed(2)), 12, 16));
      } else if (e.key === '1') {
        handleSelectT(12);
      } else if (e.key === '2') {
        handleSelectT(13);
      } else if (e.key === '3') {
        handleSelectT(15);
      } else if (e.key === '4') {
        handleSelectT(16);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, handleSelectT, handleTogglePlay]);

  const snapshot = useMemo(
    () => evaluateQuantumTransition(currentT, params, 0),
    [currentT, params]
  );

  const telemetry = useMemo(
    () => computeChipArchitectureTelemetry(snapshot, params),
    [snapshot, params]
  );

  const trajectoryPoints = useMemo(
    () => generateDynamicalTrajectory(params, 84),
    [params]
  );

  const tapeOutPackage = useMemo(() => compileChipTapeOutPackage(), []);

  const selectedBlockId = manualBlockId ?? getDefaultBlockForStage(snapshot.activeStage);

  const handleExportManual = useCallback(() => {
    const markdown = exportManualToMarkdown(snapshot, telemetry);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quantum-ai-chip-manual-T${snapshot.T.toFixed(2)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }, [snapshot, telemetry]);

  const handleExportTravelerCsv = useCallback(() => {
    const csv = exportFabTravelerCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quantum-ai-chip-1000-step-traveler.csv';
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleDownloadEdaArtifact = useCallback((artifact: EdaArtifact) => {
    const blob =
      artifact.isBinary && artifact.binaryContent
        ? new Blob([artifact.binaryContent.slice().buffer], { type: artifact.mimeType })
        : new Blob([artifact.textContent ?? ''], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = artifact.filename;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleDownloadTapeOutZip = useCallback(() => {
    const zipBytes = buildTapeOutZipBundle(tapeOutPackage);
    const blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'qra-6-100-60-complete-tapeout-eda.zip';
    link.click();
    URL.revokeObjectURL(url);
  }, [tapeOutPackage]);

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col"
      data-active-view={activeView}
      data-active-stage={snapshot.activeStage}
    >
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 md:gap-8">
          <button
            type="button"
            onClick={() => {
              setActiveView('eda');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            Quantum Revival Atlas
          </button>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => {
                setActiveView('eda');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeView === 'eda'
                  ? 'text-slate-900 border-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Tape-Out EDA
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('fab');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeView === 'fab'
                  ? 'text-slate-900 border-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              1000-Step Fab
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('manual');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeView === 'manual'
                  ? 'text-slate-900 border-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Build Manual
            </button>
            <button
              type="button"
              onClick={() => handleOpenDieCad()}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                activeView === 'cad'
                  ? 'text-slate-900 border-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              QPU Die CAD
            </button>
            <button
              type="button"
              onClick={() => handleNavigateManualAnchor('manual-appendices')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent pb-0.5"
            >
              Appendices
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {activeView === 'eda' ? (
              <button
                type="button"
                onClick={handleDownloadTapeOutZip}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                Tape-Out .zip
              </button>
            ) : activeView === 'fab' ? (
              <button
                type="button"
                onClick={handleExportTravelerCsv}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                Export Run-Sheet
              </button>
            ) : activeView === 'manual' ? (
              <button
                type="button"
                onClick={handleExportManual}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                Export Manual
              </button>
            ) : (
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                {isPlaying ? 'Pause Cycle' : 'Play Cycle'}
              </button>
            )}
          </div>
        </div>
      </header>

      {activeView === 'eda' ? (
        <main className="flex-1">
          <TapeOutStudioView
            tapeOutPackage={tapeOutPackage}
            onDownloadArtifact={handleDownloadEdaArtifact}
            onDownloadZipBundle={handleDownloadTapeOutZip}
            onOpenFabStudio={() => {
              setActiveView('fab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenDieCad={() => handleOpenDieCad()}
          />
        </main>
      ) : activeView === 'fab' ? (
        <main className="flex-1">
          <FabricationStudioView
            onOpenDieCad={handleOpenDieCad}
            onOpenManual={(anchor) =>
              anchor ? handleNavigateManualAnchor(anchor) : setActiveView('manual')
            }
            onExportTravelerCsv={handleExportTravelerCsv}
          />
        </main>
      ) : activeView === 'manual' ? (
        <main className="flex-1">
          <BuildManualView
            snapshot={snapshot}
            telemetry={telemetry}
            onOpenDieCad={handleOpenDieCad}
            onExportManual={handleExportManual}
          />
        </main>
      ) : (
        <>
          {/* Focal Interactive Unified Equation -> QPU Hardware Strip */}
          <UnifiedEquationBar
            currentT={currentT}
            activeStage={snapshot.activeStage}
            activeMorphism={snapshot.activeMorphism}
            onSelectT={handleSelectT}
          />

          {/* Main QPU Architecture Workbench */}
          <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-5">
            {/* Asymmetric Split Console: Left Controls (~330px) + Right QPU Die CAD Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)] gap-5 items-stretch">
              <ControlDeck
                currentT={currentT}
                activeStage={snapshot.activeStage}
                isPlaying={isPlaying}
                playbackSpeed={playbackSpeed}
                params={params}
                layers={layers}
                onChangeT={handleSelectT}
                onTogglePlay={handleTogglePlay}
                onStepBackward={handleStepBackward}
                onStepForward={handleStepForward}
                onReset={handleReset}
                onChangeSpeed={setPlaybackSpeed}
                onUpdateParam={handleUpdateParam}
                onToggleLayer={handleToggleLayer}
              />

              <QuantumCanvasStage
                snapshot={snapshot}
                telemetry={telemetry}
                params={params}
                layers={layers}
                viewMode={viewMode}
                selectedBlockId={selectedBlockId}
                isPlaying={isPlaying}
                onChangeViewMode={setViewMode}
                onSelectBlock={setManualBlockId}
                onAdjustHolonomyTheta={(theta) => handleUpdateParam('holonomyTheta', theta)}
              />
            </div>

            {/* Bottom QPU Telemetry & Architecture Inspector Band */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              <TrajectoryChart
                points={trajectoryPoints}
                currentT={currentT}
                onSelectT={handleSelectT}
              />

              <DerivationPanel
                snapshot={snapshot}
                telemetry={telemetry}
                selectedBlockId={selectedBlockId}
                onSelectBlock={setManualBlockId}
              />
            </div>
          </main>
        </>
      )}

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white mt-4">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Quantum Revival Atlas · Quantum AI Chip EDA Tape-Out, 1,000-Step Fab &amp; QPU Die CAD
          </span>
          <span className="font-mono">
            {activeView === 'eda'
              ? '11 Standard IC Files (.sv/.v/.vhd/.vg/.sdc/.lib/.lef/.def/.sdf/.gds/.oas) · Binary GDSII v6.0 & OASIS'
              : activeView === 'fab'
                ? '1,000 Compiled Steps · 12 Fab Modules · Live Cross-Section, Masks & Wafer Map'
                : activeView === 'manual'
                  ? '9 Engineering Chapters · 4 Vector Schematics · Live Validation Gates'
                  : 'Click die regions to inspect blocks · Space play/pause · 1–4 jump epochs'}
          </span>
        </div>
      </footer>
    </div>
  );
}
