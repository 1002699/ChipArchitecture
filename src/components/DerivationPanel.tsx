import { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import {
  FULL_UNIFIED_LATEX,
  MORPHISM_SPECS,
  STAGE_SPECS,
  type QuantumStateSnapshot,
} from '../physics/quantumTransition';
import {
  CHIP_BLOCKS,
  type ChipArchitectureTelemetry,
  type ChipBlockId,
} from '../physics/chipArchitecture';
import { MathTex } from './MathTex';

type InspectorTab = 'hardware' | 'freq_plan' | 'formalism' | 'invariants';

interface DerivationPanelProps {
  snapshot: QuantumStateSnapshot;
  telemetry: ChipArchitectureTelemetry;
  selectedBlockId: ChipBlockId;
  onSelectBlock: (id: ChipBlockId) => void;
}

export function DerivationPanel({
  snapshot,
  telemetry,
  selectedBlockId,
  onSelectBlock,
}: DerivationPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('hardware');
  const [copied, setCopied] = useState(false);

  const stageSpec =
    STAGE_SPECS.find((s) => s.id === snapshot.activeStage) ?? STAGE_SPECS[0];
  const morphismSpec = snapshot.activeMorphism
    ? MORPHISM_SPECS.find((m) => m.id === snapshot.activeMorphism) ?? null
    : null;
  const activeBlock =
    CHIP_BLOCKS.find((b) => b.id === selectedBlockId) ?? CHIP_BLOCKS[0];

  const statusTone =
    snapshot.activeStage === 'T12'
      ? 'text-slate-700'
      : snapshot.activeStage === 'T13'
      ? 'text-cyan-700'
      : snapshot.activeStage === 'T15'
      ? 'text-amber-700'
      : 'text-blue-700';

  const handleCopyLatex = async () => {
    try {
      await navigator.clipboard.writeText(FULL_UNIFIED_LATEX);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleExportNetlist = () => {
    const payload = {
      architecture: 'QRA-6-100-60 Superconducting Flip-Chip QPU',
      dieSizeMm: telemetry.dieSizeMm,
      mixingChamberMk: telemetry.mixingChamberMk,
      epochT: Number(snapshot.T.toFixed(3)),
      activeStage: snapshot.activeStage,
      selectedSubsystem: activeBlock.subsystemCode,
      topology: {
        registerBanks: [7, 5],
        tunableCrossbar: [3, 2],
        nestedLattice: [
          snapshot.lattice.coreNodes,
          snapshot.lattice.bulkPlaquettes,
          snapshot.lattice.outerHarmonics,
        ],
      },
      hardwareTelemetry: {
        logicalFidelity: Number(snapshot.revivalFidelity.toFixed(5)),
        interBankIsolationDb: Number(telemetry.interBankIsolationDb.toFixed(2)),
        couplerExchangeMHz: Number(telemetry.couplerExchangeMHz.toFixed(2)),
        twoQubitGateNs: Number(telemetry.twoQubitGateNs.toFixed(1)),
        holonomicFluxPhi0: Number(telemetry.holonomicFluxPhi0.toFixed(4)),
        qecLambdaFactor: Number(telemetry.qecLambdaFactor.toFixed(3)),
        logicalErrorRate: Number(telemetry.logicalErrorRate.toFixed(6)),
        thermalLoadUw: telemetry.totalThermalLoadUw,
      },
      frequencyPlan: telemetry.frequencyPlan,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qpu-netlist-T${snapshot.T.toFixed(2)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: 'hardware', label: 'Hardware' },
    { id: 'freq_plan', label: 'Freq Plan' },
    { id: 'formalism', label: 'Formalism' },
    { id: 'invariants', label: 'Invariants' },
  ];

  return (
    <section
      id="derivation"
      aria-label="Quantum Chip Architecture Inspector and Formalism"
      className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
    >
      <div>
        {/* Header + Segmented View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs">
            <span className={`font-mono font-semibold ${statusTone}`}>
              {stageSpec.statusGlyph} {activeBlock.subsystemCode}
            </span>
            <span className="text-slate-300" aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900">{activeBlock.name}</span>
          </div>

          <div
            role="tablist"
            aria-label="Architecture inspection views"
            className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md"
          >
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Hardware Subsystem Spec */}
        {tab === 'hardware' && (
          <div className="mt-3.5 flex flex-col gap-3">
            {/* Compact 6-block selector strip */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {CHIP_BLOCKS.map((blk) => {
                const selected = blk.id === activeBlock.id;
                return (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => onSelectBlock(blk.id)}
                    aria-pressed={selected}
                    className={`px-2 py-1 rounded border text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {blk.subsystemCode}
                  </button>
                );
              })}
            </div>

            {/* Physical Die Block Spec Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3 text-xs">
              <div>
                <div className="text-[11px] text-slate-500">Die Footprint</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {activeBlock.footprintMm}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">RF Band</div>
                <div className="font-mono font-semibold text-blue-700 mt-0.5 tabular-nums">
                  {activeBlock.freqBandGHz}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Cryo Stage</div>
                <div className="font-mono font-semibold text-cyan-700 mt-0.5 tabular-nums">
                  {activeBlock.cryoStage}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Operator Map</div>
                <div className="mt-0.5 text-slate-900">
                  <MathTex tex={activeBlock.mappedTermLatex} />
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {activeBlock.summary}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 pt-1">
              <span>{activeBlock.elementCountLabel}</span>
              <span aria-hidden="true">·</span>
              <span>2Q Gate {telemetry.twoQubitGateNs.toFixed(0)} ns</span>
              <span aria-hidden="true">·</span>
              <span>MXC Load {telemetry.totalThermalLoadUw.toFixed(2)} μW</span>
            </div>
          </div>
        )}

        {/* Tab 2: Microwave Frequency Allocation Plan */}
        {tab === 'freq_plan' && (
          <div className="mt-3.5 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 pr-3 font-medium">Channel</th>
                  <th className="py-1.5 px-2 font-medium">Subsystem</th>
                  <th className="py-1.5 px-2 font-medium text-right">f₀ (GHz)</th>
                  <th className="py-1.5 px-2 font-medium text-right">g (MHz)</th>
                  <th className="py-1.5 pl-2 font-medium text-right">T₂ (μs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {telemetry.frequencyPlan.map((ch) => (
                  <tr key={ch.channelId} className="text-slate-800">
                    <td className="py-1.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                      {ch.channelId}
                    </td>
                    <td className="py-1.5 px-2 font-sans text-slate-600 whitespace-nowrap">
                      {ch.blockName}
                    </td>
                    <td className="py-1.5 px-2 text-right text-blue-700">
                      {ch.freqGHz.toFixed(3)}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {ch.couplingMHz.toFixed(1)}
                    </td>
                    <td className="py-1.5 pl-2 text-right text-cyan-700">
                      {ch.t2Us.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Exact Mathematical Formalism */}
        {tab === 'formalism' && (
          <div className="mt-3.5 flex flex-col gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 overflow-x-auto">
              <MathTex tex={stageSpec.formalEquation} display />
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {stageSpec.summary}
            </p>

            {morphismSpec && (
              <div className="bg-blue-50/50 border border-blue-200 rounded-md px-3.5 py-2">
                <div className="flex items-center justify-between gap-2 text-xs text-blue-900 font-semibold mb-1">
                  <span>Active Transition Morphism: {morphismSpec.name}</span>
                  <MathTex tex={morphismSpec.symbolLatex} />
                </div>
                <div className="overflow-x-auto text-xs text-slate-800 py-0.5">
                  <MathTex tex={morphismSpec.operatorLatex} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Coupled Mathematical & QPU Invariants */}
        {tab === 'invariants' && (
          <div className="mt-3">
            <dl className="divide-y divide-slate-100 text-xs">
              <div className="py-1.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">Bank A/B Isolation (‖ρ₇,₅‖ = 0)</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">
                  {telemetry.interBankIsolationDb.toFixed(1)} dB
                </dd>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">3×2 Bus Schmidt (λ₁, λ₂) & Exchange g</dt>
                <dd className="font-mono tabular-nums font-semibold text-cyan-700">
                  ({snapshot.tensor.schmidtValues[0].toFixed(2)}, {snapshot.tensor.schmidtValues[1].toFixed(2)}) · {telemetry.couplerExchangeMHz.toFixed(1)} MHz
                </dd>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">Berry Holonomy γ & Flux Bias Φ/Φ₀</dt>
                <dd className="font-mono tabular-nums font-semibold text-amber-700">
                  {snapshot.holonomy.berryPhaseOverPi.toFixed(3)}π rad · {telemetry.holonomicFluxPhi0.toFixed(3)} Φ₀
                </dd>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">Nested Lattice (6, 100, 60) & QEC Λ</dt>
                <dd className="font-mono tabular-nums font-semibold text-blue-700">
                  Λ = {telemetry.qecLambdaFactor.toFixed(2)}× · β = {snapshot.lattice.betaValue.toFixed(4)}
                </dd>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-4">
                <dt className="text-slate-600">Logical Error Rate ε_L / Cycle</dt>
                <dd className="font-mono tabular-nums font-semibold text-slate-900">
                  {(telemetry.logicalErrorRate * 100).toFixed(3)}%
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
        <div className="text-xs text-slate-500 truncate">
          <span>Invariant: </span>
          <MathTex tex={stageSpec.keyInvariantLatex} className="text-slate-800" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyLatex}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy LaTeX'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportNetlist}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Netlist</span>
          </button>
        </div>
      </div>
    </section>
  );
}
