import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  FULL_UNIFIED_LATEX,
  STAGE_SPECS,
  type QuantumStateSnapshot,
  type StageId,
} from '../physics/quantumTransition';
import {
  STAGE_HARDWARE_SUBTITLES,
  type ChipArchitectureTelemetry,
} from '../physics/chipArchitecture';
import {
  ENGINEERING_OBJECTIVES,
  FABRICATION_STEPS,
  MANUAL_SECTIONS,
  MATERIALS_BOM,
  REFERENCE_ENTRIES,
  TROUBLESHOOTING_CASES,
  evaluateValidationCriteria,
  filterGlossary,
  type GlossaryEntry,
  type ManualSectionId,
  type TroubleshootingCase,
} from '../manual/manualData';
import { MathTex } from './MathTex';
import {
  CryoAiStackDiagram,
  LithographyFlipChipDiagram,
  PrototypeLoopDiagram,
  ValidationBenchDiagram,
} from './ManualDiagrams';

interface BuildManualViewProps {
  snapshot: QuantumStateSnapshot;
  telemetry: ChipArchitectureTelemetry;
  onOpenDieCad: (t?: number) => void;
  onExportManual: () => void;
}

export function BuildManualView({
  snapshot,
  telemetry,
  onOpenDieCad,
  onExportManual,
}: BuildManualViewProps) {
  const [activeToc, setActiveToc] = useState<ManualSectionId>('overview');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState<'All' | GlossaryEntry['category']>('All');
  const [troubleDomain, setTroubleDomain] = useState<'All' | TroubleshootingCase['domain']>('All');

  const validation = useMemo(
    () => evaluateValidationCriteria(snapshot, telemetry),
    [snapshot, telemetry]
  );

  const filteredGlossary = useMemo(
    () => filterGlossary(glossaryQuery, glossaryCategory),
    [glossaryQuery, glossaryCategory]
  );

  const filteredTrouble = useMemo(
    () =>
      troubleDomain === 'All'
        ? TROUBLESHOOTING_CASES
        : TROUBLESHOOTING_CASES.filter((t) => t.domain === troubleDomain),
    [troubleDomain]
  );

  const scrollToSection = (id: ManualSectionId) => {
    setActiveToc(id);
    const el = document.getElementById(`manual-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const statusPresentation = (status: 'PASS' | 'MARGINAL' | 'FAIL') => {
    if (status === 'PASS') return { glyph: '●', label: 'PASS', cls: 'text-emerald-700' };
    if (status === 'MARGINAL') return { glyph: '▲', label: 'MARGINAL', cls: 'text-amber-700' };
    return { glyph: '✖', label: 'FAIL', cls: 'text-rose-700' };
  };

  const jumpToStageInCad = (stageId: StageId) => {
    const found = STAGE_SPECS.find((s) => s.id === stageId);
    onOpenDieCad(found ? found.tValue : 12);
  };

  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Document Hero Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-2">
              <span>TECHNICAL ENGINEERING MANUAL</span>
              <span aria-hidden="true">·</span>
              <span>DOC QRA-6-100-60</span>
              <span aria-hidden="true">·</span>
              <span>ISO CLASS 4 / 15 mK CRYOGENICS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              End-to-End Quantum AI Chip Engineering &amp; Fabrication Manual
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Complete specification for designing, prototyping, fabricating, packaging, validating, and deploying a heterogeneous superconducting Quantum AI processor—uniting the <span className="font-mono text-slate-800">T=12 → T=16</span> quantum-dynamical QPU die with a 4 K cryogenic CMOS neural decoder and variational inference engine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => onOpenDieCad(snapshot.T)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
              <span>Open Live Die CAD</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onExportManual}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Markdown</span>
            </button>
          </div>
        </div>

        {/* 4-Column Hardware Reference Summary Strip */}
        <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-500">Processor Topology</div>
            <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
              (6 Core · 100 Tiles · 60 RF)
            </div>
          </div>
          <div>
            <div className="text-slate-500">Thermal Architecture</div>
            <div className="font-mono font-semibold text-blue-700 mt-0.5 tabular-nums">
              15 mK QPU ↔ 4 K Cryo-AI
            </div>
          </div>
          <div>
            <div className="text-slate-500">Die Footprint &amp; Process</div>
            <div className="font-mono font-semibold text-cyan-700 mt-0.5 tabular-nums">
              18×18 mm · 100 keV EBL + 28 nm
            </div>
          </div>
          <div>
            <div className="text-slate-500">Live Validation Readiness</div>
            <div
              data-testid="manual-validation-summary"
              className="font-mono font-semibold text-emerald-700 mt-0.5 tabular-nums"
            >
              ● {validation.passCount} / {validation.totalCount} Gates Passing (T={snapshot.T.toFixed(2)})
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Horizontal Chapter Navigation */}
      <nav
        aria-label="Manual chapters"
        className="lg:hidden mb-5 overflow-x-auto pb-1"
      >
        <div className="flex items-center gap-1.5 min-w-max">
          {MANUAL_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeToc === sec.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {sec.number}. {sec.shortTitle}
            </button>
          ))}
        </div>
      </nav>

      {/* Main 2-Column Editorial Manual Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Sticky Table of Contents */}
        <aside
          aria-label="Table of Contents"
          className="hidden lg:block sticky top-20 bg-white border border-slate-200 rounded-lg p-4"
        >
          <div className="text-xs font-semibold text-slate-900 pb-2.5 mb-2 border-b border-slate-200 flex items-center justify-between">
            <span>Table of Contents</span>
            <span className="font-mono text-slate-400">9 Chapters</span>
          </div>
          <ol className="flex flex-col gap-1">
            {MANUAL_SECTIONS.map((sec) => {
              const active = activeToc === sec.id;
              return (
                <li key={sec.id}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-md transition-colors flex items-baseline justify-between gap-2 ${
                      active
                        ? 'bg-blue-50 text-blue-800 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="text-xs truncate">
                      <span className="font-mono text-slate-400 mr-1.5">{sec.number}.</span>
                      {sec.shortTitle}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 pt-3 border-t border-slate-200">
            <div className="text-[11px] font-medium text-slate-500 mb-2">
              Jump to Live QPU Stage
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {STAGE_SPECS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => jumpToStageInCad(st.id)}
                  className="px-2 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-[11px] font-mono text-slate-700 hover:text-blue-800 transition-colors whitespace-nowrap"
                >
                  {st.shortLabel} CAD
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Structured Manual Content */}
        <article className="flex flex-col gap-6 min-w-0">
          {/* 01. Overview & Objectives */}
          <section
            id="manual-overview"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                01. Overview &amp; Engineering Objectives
              </h2>
              <span className="text-xs font-mono text-slate-500">Scope · Architecture Targets</span>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              Building a production-grade <strong>Quantum AI Chip</strong> requires co-engineering a coherent superconducting Quantum Processing Unit (QPU) at 15 mK alongside a deterministic cryogenic CMOS AI accelerator at 4 K. Rather than treating quantum circuits and machine learning as disconnected cloud pipelines, this manual specifies a tightly coupled heterogeneous module implementing the unified trough-to-revival transition:
            </p>

            <div className="mt-4 bg-slate-50 border border-slate-200 rounded-md px-4 py-3 overflow-x-auto">
              <MathTex tex={FULL_UNIFIED_LATEX} display />
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {STAGE_SPECS.map((st) => (
                <div
                  key={st.id}
                  className="p-3.5 rounded-md border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-slate-900">
                        {st.shortLabel} · {STAGE_HARDWARE_SUBTITLES[st.id]}
                      </span>
                      <button
                        type="button"
                        onClick={() => jumpToStageInCad(st.id)}
                        className="inline-flex items-center gap-0.5 text-blue-700 hover:text-blue-900 font-medium whitespace-nowrap"
                      >
                        <span>Inspect CAD</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-slate-600 leading-relaxed">{st.summary}</p>
                  </div>
                </div>
              ))}
            </div>

            <h3 className="mt-6 text-sm font-semibold text-slate-900">
              Quantitative Engineering Objectives
            </h3>
            <div className="mt-2.5 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 px-2 font-medium">Objective</th>
                    <th className="py-2 px-2 font-medium">Target Specification</th>
                    <th className="py-2 px-2 font-medium">Subsystem</th>
                    <th className="py-2 pl-2 font-medium">Engineering Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ENGINEERING_OBJECTIVES.map((obj) => (
                    <tr key={obj.code} className="align-top">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {obj.code}
                      </td>
                      <td className="py-2.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                        {obj.metric}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-blue-700 whitespace-nowrap">
                        {obj.target}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600 whitespace-nowrap">
                        {obj.subsystem}
                      </td>
                      <td className="py-2.5 pl-2 text-slate-600 leading-relaxed">
                        {obj.rationale}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 02. Requirements, Technical Knowledge & Materials */}
          <section
            id="manual-requirements"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                02. Requirements, Technical Expertise &amp; Materials
              </h2>
              <span className="text-xs font-mono text-slate-500">Prerequisites · Bill of Materials</span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  Required Multidisciplinary Expertise
                </h3>
                <ul className="space-y-2 text-slate-700 leading-relaxed list-disc pl-4">
                  <li>
                    <strong>Circuit QED &amp; Optimal Control:</strong> Transmon/SQUID Hamiltonian synthesis, dispersive readout theory, holonomic Berry phase compilation, and surface-code/RG error correction.
                  </li>
                  <li>
                    <strong>Cryo-CMOS &amp; AI Accelerator Design:</strong> 28 nm FD-SOI transistor modeling at 4 K, ultra-low-power INT4 systolic neural decoders, and variational quantum-classical gradient orchestration.
                  </li>
                  <li>
                    <strong>Semiconductor Nanofabrication:</strong> ISO Class 4 cleanroom operations, 248 nm DUV photolithography, 100 keV electron-beam lithography, double-angle shadow evaporation, and flip-chip In bump bonding.
                  </li>
                  <li>
                    <strong>Cryogenics &amp; Microwave Engineering:</strong> Dry dilution refrigerators (15 mK base), cryogenic RF attenuation/filtering, TWPA/HEMT readout chains, and stray flux shielding.
                  </li>
                </ul>
              </div>

              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  Specialized Equipment &amp; Facility Prerequisites
                </h3>
                <ul className="space-y-2 text-slate-700 leading-relaxed list-disc pl-4">
                  <li>
                    <strong>Lithography &amp; Deposition:</strong> 100 keV EBL system (e.g., Raith/Elionix), 248 nm DUV stepper, UHV load-locked magnetron sputterer, and Plassys/Kurt Lesker shadow evaporator.
                  </li>
                  <li>
                    <strong>3D Integration &amp; Metrology:</strong> Sub-micron flip-chip thermocompression bonder (SET FC150), Bosch DRIE etcher, field-emission SEM, AFM, X-ray bump-bond inspector, and 4-point cryo-prober.
                  </li>
                  <li>
                    <strong>Cryogenic Test Infrastructure:</strong> Bluefors LD400/XLD dilution cryostat with 60+ RF coax lines, multi-channel 10 GS/s AWG rack, vector network analyzer (20 GHz), and high-speed FPGA/GPU host.
                  </li>
                </ul>
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-slate-900">
              Bill of Materials &amp; Critical Substrate Specifications
            </h3>
            <div className="mt-2.5 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 px-2 font-medium">Material / Component</th>
                    <th className="py-2 px-2 font-medium">Technical Specification</th>
                    <th className="py-2 pl-2 font-medium">Functional Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MATERIALS_BOM.map((item) => (
                    <tr key={item.category} className="align-top">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-2.5 px-2 font-medium text-blue-800 whitespace-nowrap">
                        {item.material}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-700">
                        {item.specification}
                      </td>
                      <td className="py-2.5 pl-2 text-slate-600 leading-relaxed">
                        {item.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 03. Design Phase */}
          <section
            id="manual-design"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                03. Design Phase: Quantum Circuits, AI Models &amp; Simulation
              </h2>
              <span className="text-xs font-mono text-slate-500">Research · Co-Design · EM/QED Sim</span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900">3.1 Physics &amp; Frequency Planning</h3>
                <p className="mt-1.5 text-slate-600 leading-relaxed">
                  Assign non-colliding microwave frequency tiers across all 6 subsystems (4.82–7.42 GHz) to eliminate spectral crowding and straddling-regime collisions. Separate Bank A (7Q) and Bank B (5Q) by Δω &gt; 400 MHz and an active Nb ground trench so idle ZZ coupling remains below -70 dB.
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900">3.2 Quantum Circuit + AI Model Co-Design</h3>
                <p className="mt-1.5 text-slate-600 leading-relaxed">
                  Map variational Parameterized Quantum Circuits (PQCs) directly onto the 3×2 tunable-coupler crossbar (entangling layers) and Berry holonomy flux ring (geometric phase weights). Co-design a quantized INT4 convolutional/graph neural network on the 4 K FD-SOI ASIC to execute real-time stabilizer syndrome decoding (&lt; 450 ns) and hybrid tensor-network post-processing.
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900">3.3 Full-Stack Simulation &amp; Sign-Off</h3>
                <p className="mt-1.5 text-slate-600 leading-relaxed">
                  Extract exact capacitances, anharmonicities, and Purcell decay rates via 3D finite-element Energy Participation Ratio (EPR) analysis (HFSS / AWS Palace). Verify Lindblad master-equation fidelity under 1/f flux noise (QuTiP), and co-simulate 4 K Cryo-CMOS switching noise in BSIM-CMG SPICE before generating GDSII/OASIS masks.
                </p>
              </div>
            </div>

            <div id="manual-diagrams" className="mt-5 scroll-mt-20">
              <CryoAiStackDiagram />
            </div>
          </section>

          {/* 04. Development Phase */}
          <section
            id="manual-development"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                04. Development Phase: Prototyping, Testing &amp; Iterative Improvement
              </h2>
              <span className="text-xs font-mono text-slate-500">Witness Coupons · DoE Calibration</span>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              Before committing the full 18×18 mm reticle set and 100-tile flip-chip stack, de-risk each physical mechanism independently on modular 5×5 mm witness coupons screened in rapid-turnaround dilution cryostats:
            </p>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50/50">
                <div className="font-mono font-semibold text-blue-700">STAGE 4A · PROTOTYPING</div>
                <p className="mt-1.5 text-slate-700 leading-relaxed">
                  Tape out four witness vehicles: (i) hanger CPW resonator arrays for TLS loss tangent Q_i; (ii) isolated 2-qubit + SQUID coupler test cells; (iii) single holonomic flux-pole ring; and (iv) standalone 4 K Cryo-CMOS neural decoder test board.
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50/50">
                <div className="font-mono font-semibold text-cyan-700">STAGE 4B · BENCH TESTING</div>
                <p className="mt-1.5 text-slate-700 leading-relaxed">
                  Measure single-photon internal quality factor (target Q_i &gt; 1.5×10⁶), SQUID zero-coupling sweet spot, 2Q CZ/iSWAP fidelity via interleaved RB, and 4 K ASIC inference power/latency across 10⁶ synthetic syndrome frames.
                </p>
              </div>
              <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50/50">
                <div className="font-mono font-semibold text-amber-700">STAGE 4C · ITERATIVE REFINEMENT</div>
                <p className="mt-1.5 text-slate-700 leading-relaxed">
                  Apply structured Design-of-Experiments (DoE): replace native Nb oxide with Ta capping if T₁ &lt; 80 μs, trim EBL junction oxidation dose to center qubit frequencies within ±15 MHz, and prune neural weights to hit &lt; 450 ns decoder closure.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <PrototypeLoopDiagram />
            </div>
          </section>

          {/* 05. Fabrication Phase */}
          <section
            id="manual-fabrication"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                05. Fabrication Phase: Cleanroom, Lithography &amp; QPU-AI Integration
              </h2>
              <span className="text-xs font-mono text-slate-500">ISO Class 4 · DUV + EBL · 3D Flip-Chip</span>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              Full-die fabrication executes inside an ISO Class 4/5 nanofabrication cleanroom with strict trace-metal and magnetic contamination controls (zero ferromagnetic tooling near qubit wafers). The sapphire qubit die, silicon TSV interposer, and 28 nm FD-SOI cryo-AI ASIC are fabricated on separate optimized wafer flows and integrated via superconducting indium flip-chip bonding and cryo-flex coax bridges.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Step</th>
                    <th className="py-2 px-2 font-medium">Process Stage</th>
                    <th className="py-2 px-2 font-medium">Cleanroom Tooling</th>
                    <th className="py-2 px-2 font-medium">Process Recipe</th>
                    <th className="py-2 pl-2 font-medium">In-Line QC Gate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FABRICATION_STEPS.map((st) => (
                    <tr key={st.step} className="align-top">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-blue-700 whitespace-nowrap">
                        {st.step}
                      </td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                        {st.stage}
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">
                        {st.tool}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600">
                        {st.parameters}
                      </td>
                      <td className="py-2.5 pl-2 text-slate-700 leading-relaxed">
                        {st.controlGate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <LithographyFlipChipDiagram />
            </div>
          </section>

          {/* 06. Assembly Phase */}
          <section
            id="manual-assembly"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                06. Assembly Phase: Cryo-Packaging &amp; Quality Control
              </h2>
              <span className="text-xs font-mono text-slate-500">60-Pad Packaging · Metrology Gates</span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  6.1 Component Assembly &amp; Packaging Sequence
                </h3>
                <ol className="space-y-2 text-slate-700 leading-relaxed list-decimal pl-4">
                  <li>
                    <strong>Die Singulation &amp; Die-Attach:</strong> Dice protected wafers with resist coat, strip cleanly, and clamp the 18×18 mm flip-chip QPU assembly into a gold-plated oxygen-free high-conductivity (OFHC) copper sample box using non-magnetic beryllium-copper springs.
                  </li>
                  <li>
                    <strong>60-Channel RF Wirebonding:</strong> Wedge-bond all 60 perimeter 50 Ω RF launch pads (15 per edge) plus dense ground-stitching bonds onto the multi-layer low-loss Rogers/TMM interposer PCB using 25 μm Al-1%Si superconducting wire.
                  </li>
                  <li>
                    <strong>IR &amp; Magnetic Shielding:</strong> Install Eccosorb CR-124 infrared absorber shims on the lid interior, seal the light-tight Cu cavity with indium O-ring gaskets, and nest inside dual Cryoperm-10 / superconducting Al magnetic shields.
                  </li>
                  <li>
                    <strong>4 K Cryo-AI Module Coupling:</strong> Assemble the 28 nm FD-SOI neural decoder die onto its 4 K thermalized copper carrier and mate the high-density NbTi flex-coax harness bridging 4 K ↔ 100 mK ↔ 15 mK.
                  </li>
                </ol>
              </div>

              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  6.2 Pre-Cooldown Quality Control Gates
                </h3>
                <ul className="space-y-2.5 text-slate-700 leading-relaxed">
                  <li>
                    <strong className="font-mono text-slate-900">QC-01 · Junction R_n Mapping:</strong> Probe witness junctions across the wafer and apply the Ambegaokar-Baratoff relation (<MathTex tex="I_c R_n = \pi\Delta / 2e" />) to predict cryogenic qubit frequencies within ±2.5%.
                  </li>
                  <li>
                    <strong className="font-mono text-slate-900">QC-02 · X-Ray Bump Tomography:</strong> Inspect all indium micro-bumps across the 10×10 stabilizer interposer; reject dies with &gt; 0.8 μm lateral shift, solder bridging, or &gt; 5% void volume.
                  </li>
                  <li>
                    <strong className="font-mono text-slate-900">QC-03 · High-Frequency Continuity:</strong> Perform room-temperature VNA S11/S21 sweeps on all 60 SMPM ports to verify 50 Ω return loss (&lt; -15 dB up to 8.5 GHz) and absence of open wirebonds.
                  </li>
                  <li>
                    <strong className="font-mono text-slate-900">QC-04 · Cryo-CMOS 4 K Screening:</strong> Dip-test the AI decoder module in liquid helium (4.2 K) to verify SRAM retention, back-gate threshold shift, and &lt; 1.2 W active power before mating to the dilution fridge.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 07. Final Testing & Validation */}
          <section
            id="manual-validation"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                07. Final Testing &amp; Acceptance Validation
              </h2>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-slate-500">Live Engine Epoch: T = {snapshot.T.toFixed(2)}</span>
                <button
                  type="button"
                  onClick={() => onOpenDieCad(16)}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Tune in CAD →
                </button>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              Once stabilized at 15 mK base temperature, execute automated cryogenic bring-up: resonator spectroscopy, two-tone qubit discovery, Rabi/Ramsey/<MathTex tex="T_1" />/<MathTex tex="T_2" /> coherence surveys, interleaved Randomized Benchmarking (RB) on the <MathTex tex="3 \times 2" /> bus, Berry holonomy phase tomography around <MathTex tex="\mathcal{C}_{\text{pole}}" />, and closed-loop hybrid Quantum-AI inference plus multi-round QEC <MathTex tex="\Lambda" /> scaling. The table below tracks all 8 mandatory sign-off gates directly against the live QPU physics model:
            </p>

            {/* Live Acceptance Criteria Matrix */}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Gate</th>
                    <th className="py-2 px-2 font-medium">Validation Criterion</th>
                    <th className="py-2 px-2 font-medium">Epoch</th>
                    <th className="py-2 px-2 font-medium">Acceptance Spec</th>
                    <th className="py-2 px-2 font-medium text-right">Live Readout</th>
                    <th className="py-2 pl-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {validation.criteria.map((c) => {
                    const st = statusPresentation(c.status);
                    return (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {c.id}
                        </td>
                        <td className="py-2.5 px-2 font-medium text-slate-800">
                          {c.criterion}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-500 whitespace-nowrap">
                          {c.stageRef}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-600">
                          {c.targetSpec}
                        </td>
                        <td className="py-2.5 px-2 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                          {c.measuredValue}
                        </td>
                        <td className={`py-2.5 pl-3 font-mono font-semibold text-right whitespace-nowrap ${st.cls}`}>
                          {st.glyph} {st.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-5">
              <ValidationBenchDiagram />
            </div>
          </section>

          {/* 08. Deployment & Maintenance */}
          <section
            id="manual-deployment"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                08. Deployment, Routine Calibration &amp; Troubleshooting
              </h2>
              <span className="text-xs font-mono text-slate-500">Cryostat Ops · Fault Playbook</span>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  8.1 Dilution Refrigerator Installation
                </h3>
                <ul className="space-y-1.5 text-slate-700 leading-relaxed list-disc pl-4">
                  <li>Torque the 15 mK QPU shield assembly onto the OFHC copper MXC cold finger with gold-foil thermal interface gaskets.</li>
                  <li>Mount the 4 K Cryo-CMOS neural decoder onto the 4 K flange and verify ≥ 35 dB thermal isolation across the superconducting NbTi harness.</li>
                  <li>Pump outer vacuum chamber (OVC) to &lt; 10⁻⁶ mbar, leak-check with He mass spectrometer, and execute controlled 40-hour cooldown to 15 mK.</li>
                  <li>Register hardware calibration JSON netlist with the hybrid Quantum-AI runtime orchestrator and run automated smoke-test QEC cycles.</li>
                </ul>
              </div>

              <div className="border border-slate-200 rounded-md p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">
                  8.2 Preventive Calibration Cadence
                </h3>
                <ul className="space-y-1.5 text-slate-700 leading-relaxed list-disc pl-4">
                  <li><strong>Hourly (Autonomous):</strong> Ramsey frequency lock and SQUID Z-flux offset re-centering to compensate slow magnetic drift.</li>
                  <li><strong>Daily:</strong> Single- and two-qubit DRAG amplitude tuning, readout IQ discriminator threshold refresh, and holonomic phase loop verification.</li>
                  <li><strong>Weekly:</strong> Full 60-channel T₁/T₂ spectroscopy map, TLS defect spectral avoidance re-routing, and 4 K neural decoder weight fine-tuning against drift data.</li>
                  <li><strong>Quarterly:</strong> Thermal cycle inspection (if cosmic-ray/quasiparticle poisoning elevates baseline) and helium trap regeneration.</li>
                </ul>
              </div>
            </div>

            {/* Filterable Troubleshooting Playbook */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  8.3 Hardware &amp; Cryo-AI Troubleshooting Playbook
                </h3>
                <div className="flex flex-wrap max-w-full items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  {(['All', 'RF & Qubits', 'Cryo-AI Decoder', 'Cryogenics', 'Packaging'] as const).map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setTroubleDomain(dom)}
                      aria-pressed={troubleDomain === dom}
                      className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        troubleDomain === dom
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {dom}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Code</th>
                      <th className="py-2 px-2 font-medium">Domain</th>
                      <th className="py-2 px-2 font-medium">Observed Symptom</th>
                      <th className="py-2 px-2 font-medium">Probable Root Cause</th>
                      <th className="py-2 pl-2 font-medium">Remediation Procedure</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTrouble.map((item) => (
                      <tr key={item.code} className="align-top">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-2.5 px-2 font-medium text-blue-700 whitespace-nowrap">
                          {item.domain}
                        </td>
                        <td className="py-2.5 px-2 text-slate-800 leading-relaxed">
                          {item.symptom}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 leading-relaxed">
                          {item.rootCause}
                        </td>
                        <td className="py-2.5 pl-2 text-slate-700 leading-relaxed">
                          {item.remediation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* 09. Appendices: Glossary & References */}
          <section
            id="manual-appendices"
            className="bg-white border border-slate-200 rounded-lg p-6 scroll-mt-20"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                09. Appendices: Technical Glossary &amp; References
              </h2>
              <span className="text-xs font-mono text-slate-500">Terminology · Literature</span>
            </div>

            {/* Searchable Technical Glossary */}
            <div className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Appendix A: Technical Glossary ({filteredGlossary.length} {filteredGlossary.length === 1 ? 'term' : 'terms'})
                </h3>

                <div className="flex flex-wrap items-center gap-2 max-w-full">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={glossaryQuery}
                      onChange={(e) => setGlossaryQuery(e.target.value)}
                      placeholder="Filter glossary..."
                      aria-label="Filter glossary terms"
                      className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white w-48"
                    />
                  </div>

                  <div className="flex flex-wrap max-w-full items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                    {(['All', 'Quantum Hardware', 'Nanofabrication', 'Hybrid AI & QEC'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGlossaryCategory(cat)}
                        aria-pressed={glossaryCategory === cat}
                        className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          glossaryCategory === cat
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredGlossary.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 border border-slate-200 rounded-md bg-slate-50/50">
                  No glossary entries matched &ldquo;{glossaryQuery}&rdquo;. Clear the search filter to view all terms.
                </div>
              ) : (
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {filteredGlossary.map((entry) => (
                    <div
                      key={entry.term}
                      className="p-3.5 rounded-md border border-slate-200 bg-slate-50/40"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="font-semibold text-slate-900">{entry.term}</dt>
                        <span className="font-mono text-[10.5px] text-slate-500 whitespace-nowrap">
                          {entry.category}
                        </span>
                      </div>
                      <dd className="mt-1.5 text-slate-600 leading-relaxed">
                        {entry.definition}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {/* Peer-Reviewed References */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Appendix B: Peer-Reviewed Standards &amp; References
              </h3>
              <ol className="space-y-2.5 text-xs">
                {REFERENCE_ENTRIES.map((ref) => (
                  <li key={ref.id} className="flex items-baseline gap-2.5 text-slate-700 leading-relaxed">
                    <span className="font-mono font-semibold text-blue-700 shrink-0">[{ref.id}]</span>
                    <span>
                      {ref.citation}{' '}
                      <span className="text-slate-500">— {ref.relevance}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
