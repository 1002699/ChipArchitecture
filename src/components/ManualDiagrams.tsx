export function CryoAiStackDiagram() {
  return (
    <figure className="bg-slate-50/70 border border-slate-200 rounded-lg p-4">
      <svg
        viewBox="0 0 820 270"
        className="w-full h-auto"
        role="img"
        aria-label="Hybrid Quantum-AI Chip System Architecture and Cryo-Thermal Stack from 300 K to 15 mK"
      >
        <defs>
          <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
          </marker>
          <marker id="arrowCyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
          </marker>
          <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
          </marker>
        </defs>

        {/* Thermal Stage Lanes */}
        <rect x="14" y="16" width="178" height="218" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
        <rect x="218" y="16" width="188" height="218" rx="6" fill="#ffffff" stroke="#93c5fd" strokeWidth="1.4" />
        <rect x="432" y="16" width="166" height="218" rx="6" fill="#ffffff" stroke="#a5f3fc" strokeWidth="1.4" />
        <rect x="624" y="16" width="182" height="218" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.6" />

        {/* Stage Headers */}
        <text x="103" y="38" textAnchor="middle" className="fill-slate-500 font-mono text-[10px] font-semibold">300 K · ROOM TEMP</text>
        <text x="312" y="38" textAnchor="middle" className="fill-blue-700 font-mono text-[10px] font-semibold">4 K · CRYO-CMOS STAGE</text>
        <text x="515" y="38" textAnchor="middle" className="fill-cyan-700 font-mono text-[10px] font-semibold">100 mK · STILL / CP</text>
        <text x="715" y="38" textAnchor="middle" className="fill-blue-800 font-mono text-[10px] font-semibold">15 mK · MXC QPU DIE</text>

        {/* 300 K Blocks */}
        <rect x="28" y="54" width="150" height="58" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="103" y="76" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">AI Compiler & Trainer</text>
        <text x="103" y="92" textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">PQC Ansatz · Tensor Graph</text>
        <text x="103" y="104" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">Host GPU / FPGA Cluster</text>

        <rect x="28" y="130" width="150" height="84" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="103" y="152" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">RF Control Rack</text>
        <text x="103" y="168" textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">AWG · LO Synthesizers</text>
        <text x="103" y="182" textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">4.8 – 7.5 GHz Reference</text>
        <text x="103" y="198" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">Ethernet / PCIe Telemetry</text>

        {/* 4 K Cryo-CMOS AI Co-Processor Blocks */}
        <rect x="232" y="54" width="160" height="72" rx="4" fill="#eff6ff" stroke="#3b82f6" />
        <text x="312" y="75" textAnchor="middle" className="fill-blue-900 font-sans text-[11px] font-semibold">28 nm FD-SOI AI ASIC</text>
        <text x="312" y="91" textAnchor="middle" className="fill-blue-700 font-mono text-[9.5px]">INT4 Neural QEC Decoder</text>
        <text x="312" y="105" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">64-MAC Systolic · &lt;450 ns</text>
        <text x="312" y="118" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">Power Budget ≤ 1.2 W</text>

        <rect x="232" y="142" width="160" height="72" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="312" y="163" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">Cryo Pulse & HEMT</text>
        <text x="312" y="179" textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">DAC / I-Q Flux Modulators</text>
        <text x="312" y="193" textAnchor="middle" className="fill-cyan-700 font-mono text-[9.5px]">Low-Noise HEMT (+38 dB)</text>
        <text x="312" y="206" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">20 dB Thermal Attenuators</text>

        {/* 100 mK Interposer & Multiplexing */}
        <rect x="446" y="54" width="138" height="72" rx="4" fill="#ecfeff" stroke="#0891b2" />
        <text x="515" y="76" textAnchor="middle" className="fill-cyan-900 font-sans text-[11px] font-semibold">NbTi Coax & Filters</text>
        <text x="515" y="92" textAnchor="middle" className="fill-cyan-700 font-mono text-[9.5px]">60-Ch RF Loom</text>
        <text x="515" y="106" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">Eccosorb IR + LP Filter</text>
        <text x="515" y="118" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">Zero Ohmic Loss</text>

        <rect x="446" y="142" width="138" height="72" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
        <text x="515" y="164" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">Readout Isolators</text>
        <text x="515" y="180" textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">Dual Cryo Circulators</text>
        <text x="515" y="194" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">40 dB Reverse Isolation</text>
        <text x="515" y="207" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">6-Band Freq Multiplexer</text>

        {/* 15 mK QPU Die (6, 100, 60) */}
        <rect x="638" y="54" width="154" height="104" rx="4" fill="#ffffff" stroke="#2563eb" strokeWidth="1.4" />
        <text x="715" y="73" textAnchor="middle" className="fill-blue-900 font-sans text-[11px] font-semibold">QRA-(6,100,60) Die</text>
        <text x="715" y="89" textAnchor="middle" className="fill-slate-700 font-mono text-[9px]">7Q ⊕ 5Q Register Banks</text>
        <text x="715" y="103" textAnchor="middle" className="fill-blue-700 font-mono text-[9px]">3×2 SQUID Coupler Core</text>
        <text x="715" y="117" textAnchor="middle" className="fill-amber-700 font-mono text-[9px]">Berry Flux-Pole Ring</text>
        <text x="715" y="131" textAnchor="middle" className="fill-cyan-700 font-mono text-[9px]">10×10 Flip-Chip Tiles</text>
        <text x="715" y="146" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">18×18 mm · ≤ 12 μW MXC</text>

        <rect x="638" y="170" width="154" height="44" rx="4" fill="#fffbeb" stroke="#d97706" />
        <text x="715" y="189" textAnchor="middle" className="fill-amber-900 font-sans text-[10.5px] font-semibold">15 mK TWPA + Shield</text>
        <text x="715" y="204" textAnchor="middle" className="fill-amber-700 font-mono text-[9px]">Quantum-Limited +22 dB</text>

        {/* Signal Arrows */}
        <line x1="178" y1="84" x2="229" y2="84" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#arrowBlue)" />
        <line x1="392" y1="88" x2="443" y2="88" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#arrowBlue)" />
        <line x1="584" y1="88" x2="635" y2="88" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#arrowBlue)" />

        {/* Readout Syndrome Feedback Path */}
        <line x1="638" y1="190" x2="587" y2="190" stroke="#0891b2" strokeWidth="1.6" markerEnd="url(#arrowCyan)" />
        <line x1="446" y1="190" x2="395" y2="190" stroke="#0891b2" strokeWidth="1.6" markerEnd="url(#arrowCyan)" />
        <path d="M 312 142 L 312 129" stroke="#d97706" strokeWidth="1.6" markerEnd="url(#arrowAmber)" />
        <line x1="232" y1="174" x2="181" y2="174" stroke="#0891b2" strokeWidth="1.4" strokeDasharray="4 3" markerEnd="url(#arrowCyan)" />

        {/* Caption bar inside SVG */}
        <text x="14" y="256" className="fill-slate-500 font-mono text-[9.5px]">
          BLUE: XY/Z Microwave &amp; Flux Drive · CYAN: Multiplexed Dispersive Readout · AMBER: Sub-450 ns 4 K Real-Time QEC Feedback
        </text>
      </svg>
      <figcaption className="mt-2.5 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
        <span>
          <strong className="text-slate-900">Figure 1.</strong> Hybrid Quantum-AI thermal &amp; control hierarchy uniting a 300 K AI compiler, 4 K FD-SOI neural decoder, and 15 mK QRA-(6, 100, 60) superconducting processor.
        </span>
      </figcaption>
    </figure>
  );
}

export function PrototypeLoopDiagram() {
  const nodes = [
    { x: 24, y: 36, w: 170, title: '1. EM & QED Co-Design', sub: 'HFSS EPR · QuTiP Lindblad', tone: '#2563eb', bg: '#eff6ff' },
    { x: 224, y: 36, w: 170, title: '2. Witness Coupon Fab', sub: 'Resonators · 2Q SQUIDs', tone: '#0891b2', bg: '#ecfeff' },
    { x: 424, y: 36, w: 170, title: '3. Rapid Cryo Screen', sub: 'Q_i, T₁, T₂ · Flux Sweep', tone: '#d97706', bg: '#fffbeb' },
    { x: 624, y: 36, w: 170, title: '4. AI Calibration & DoE', sub: 'TLS Fix · INT4 Decoder', tone: '#0f172a', bg: '#f8fafc' },
  ];

  return (
    <figure className="bg-slate-50/70 border border-slate-200 rounded-lg p-4">
      <svg
        viewBox="0 0 820 165"
        className="w-full h-auto"
        role="img"
        aria-label="Iterative Cryo-Prototyping and Design-of-Experiments Improvement Loop"
      >
        <defs>
          <marker id="loopArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
          <marker id="loopBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
          </marker>
        </defs>

        {nodes.map((n, idx) => (
          <g key={n.title}>
            <rect x={n.x} y={n.y} width={n.w} height="68" rx="6" fill={n.bg} stroke={n.tone} strokeWidth="1.4" />
            <text x={n.x + n.w / 2} y={n.y + 28} textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">
              {n.title}
            </text>
            <text x={n.x + n.w / 2} y={n.y + 47} textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">
              {n.sub}
            </text>
            {idx < nodes.length - 1 && (
              <line
                x1={n.x + n.w + 2}
                y1={n.y + 34}
                x2={nodes[idx + 1].x - 4}
                y2={n.y + 34}
                stroke="#475569"
                strokeWidth="1.5"
                markerEnd="url(#loopArrow)"
              />
            )}
          </g>
        ))}

        {/* Feedback return loop */}
        <path
          d="M 709 104 L 709 138 L 109 138 L 109 108"
          fill="none"
          stroke="#2563eb"
          strokeWidth="1.5"
          strokeDasharray="5 3"
          markerEnd="url(#loopBlue)"
        />
        <rect x="240" y="126" width="340" height="22" rx="4" fill="#ffffff" stroke="#cbd5e1" />
        <text x="410" y="140" textAnchor="middle" className="fill-blue-700 font-mono text-[9.5px] font-medium">
          ITERATE 3–5 CYCLES UNTIL T₂ ≥ 100 μs &amp; Λ ≥ 2.5×
        </text>
      </svg>
      <figcaption className="mt-2.5 text-xs text-slate-600">
        <strong className="text-slate-900">Figure 2.</strong> Closed-loop prototyping cadence validating witness resonator Q_i, junction resistance uniformity, and 4 K AI decoder timing prior to full 18×18 mm tape-out.
      </figcaption>
    </figure>
  );
}

export function LithographyFlipChipDiagram() {
  return (
    <figure className="bg-slate-50/70 border border-slate-200 rounded-lg p-4">
      <svg
        viewBox="0 0 820 265"
        className="w-full h-auto"
        role="img"
        aria-label="Multi-Layer Lithography and Heterogeneous 3D Flip-Chip Cross-Section"
      >
        {/* Top Sapphire Qubit Carrier */}
        <rect x="44" y="20" width="510" height="44" rx="3" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.4" />
        <text x="299" y="46" textAnchor="middle" className="fill-blue-900 font-sans text-[11.5px] font-semibold">
          C-Plane Sapphire Qubit Carrier Wafer (525 μm · tan δ &lt; 10⁻⁶)
        </text>

        {/* 200 nm Nb Base Metalization + X-mon & Josephson Junction */}
        <rect x="44" y="64" width="165" height="14" fill="#334155" />
        <rect x="225" y="64" width="76" height="14" fill="#2563eb" />
        {/* Al/AlOx/Al Junction Bridge */}
        <rect x="301" y="67" width="18" height="8" fill="#d97706" />
        <rect x="319" y="64" width="76" height="14" fill="#2563eb" />
        <rect x="411" y="64" width="143" height="14" fill="#334155" />

        {/* Indium Superconducting Micro-Bumps (spaced around central cavity window) */}
        {[76, 148, 220, 392, 464, 526].map((bx) => (
          <g key={bx}>
            <rect x={bx - 10} y="78" width="20" height="28" rx="4" fill="#0891b2" stroke="#0e7490" strokeWidth="1.2" />
            <text x={bx} y="96" textAnchor="middle" className="fill-white font-mono text-[8.5px] font-semibold">In</text>
          </g>
        ))}

        {/* Underfill / Vacuum Gap Label */}
        <text x="306" y="96" textAnchor="middle" className="fill-slate-600 font-mono text-[9px] font-medium">
          7 μm Vacuum Cavity
        </text>

        {/* Silicon Routing Interposer with Perimeter Nb TSVs */}
        <rect x="44" y="106" width="510" height="62" rx="3" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.4" />
        {/* Nb-lined Through-Silicon Vias on left/right perimeter */}
        {[82, 516].map((vx) => (
          <g key={vx}>
            <rect x={vx - 11} y="106" width="22" height="62" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
            <text x={vx} y="141" textAnchor="middle" className="fill-slate-800 font-mono text-[8px] font-semibold">TSV</text>
          </g>
        ))}
        <text x="299" y="134" textAnchor="middle" className="fill-slate-800 font-sans text-[11px] font-semibold">
          Intrinsic Si Interposer (10×10 Stabilizer Routing)
        </text>
        <text x="299" y="152" textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">
          High-Resistivity Silicon · ρ &gt; 10 kΩ·cm · Coplanar Waveguides
        </text>

        {/* Bottom 60-Pad RF Launch & OFHC Cu Mount */}
        <rect x="44" y="168" width="510" height="16" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
        <text x="299" y="179" textAnchor="middle" className="fill-amber-900 font-mono text-[9.5px] font-semibold">
          60× 50 Ω RF WIREBOND LAUNCHES · GOLD-PLATED OFHC COPPER 15 mK CAVITY MOUNT
        </text>

        {/* Cryo-Flex Coax Bridge to 4 K AI Co-Processor */}
        <path d="M 554 142 C 585 142, 585 112, 616 112" fill="none" stroke="#0891b2" strokeWidth="2.4" />
        <path d="M 554 152 C 585 152, 585 124, 616 124" fill="none" stroke="#2563eb" strokeWidth="2.4" />
        <text x="585" y="102" textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">NbTi Flex</text>

        {/* 4 K Cryo-CMOS AI Tile */}
        <rect x="616" y="64" width="178" height="120" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
        <text x="705" y="88" textAnchor="middle" className="fill-blue-900 font-sans text-[11px] font-semibold">4 K Cryo-AI ASIC</text>
        <text x="705" y="105" textAnchor="middle" className="fill-blue-700 font-mono text-[9.5px]">28 nm FD-SOI</text>
        <line x1="632" y1="115" x2="778" y2="115" stroke="#bfdbfe" />
        <text x="705" y="132" textAnchor="middle" className="fill-slate-700 font-mono text-[9px]">• Neural Syndrome Decoder</text>
        <text x="705" y="148" textAnchor="middle" className="fill-slate-700 font-mono text-[9px]">• Tensor Contraction Core</text>
        <text x="705" y="164" textAnchor="middle" className="fill-slate-700 font-mono text-[9px]">• Holonomic Pulse Sequencer</text>

        {/* Callout Legend Strip */}
        <g transform="translate(44, 206)">
          <rect x="0" y="0" width="12" height="12" fill="#334155" rx="2" />
          <text x="18" y="10" className="fill-slate-700 font-mono text-[9.5px]">200 nm Nb Ground / Trench</text>

          <rect x="192" y="0" width="12" height="12" fill="#2563eb" rx="2" />
          <text x="210" y="10" className="fill-slate-700 font-mono text-[9.5px]">X-mon &amp; 3×2 Bus Pads</text>

          <rect x="364" y="0" width="12" height="12" fill="#d97706" rx="2" />
          <text x="382" y="10" className="fill-slate-700 font-mono text-[9.5px]">120 nm Al/AlOₓ/Al JJ (EBL)</text>

          <rect x="556" y="0" width="12" height="12" fill="#0891b2" rx="2" />
          <text x="574" y="10" className="fill-slate-700 font-mono text-[9.5px]">10 μm Indium Bump Bond</text>
        </g>

        <text x="44" y="246" className="fill-slate-500 font-mono text-[9.5px]">
          ALIGNMENT TOLERANCE: &lt; 0.8 μm LATERAL · SUPERCONDUCTING GALVANIC CONTACT BELOW 3.4 K · THERMAL ANCHOR ISOLATION 15 mK ↔ 4 K
        </text>
      </svg>
      <figcaption className="mt-2.5 text-xs text-slate-600">
        <strong className="text-slate-900">Figure 3.</strong> Heterogeneous 3D flip-chip cross-section combining DUV-patterned Nb ground planes, 100 keV EBL Al/AlOₓ/Al Josephson junctions, superconducting indium micro-bumps, Nb-lined TSVs, and a 4 K FD-SOI AI decoder die.
      </figcaption>
    </figure>
  );
}

export function ValidationBenchDiagram() {
  return (
    <figure className="bg-slate-50/70 border border-slate-200 rounded-lg p-4">
      <svg
        viewBox="0 0 820 180"
        className="w-full h-auto"
        role="img"
        aria-label="End-to-End Cryogenic RF and AI Co-Processor Validation Bench"
      >
        <defs>
          <marker id="valBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
          </marker>
          <marker id="valCyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
          </marker>
        </defs>

        {/* Drive Chain */}
        <rect x="18" y="22" width="150" height="58" rx="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="93" y="45" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">AWG + VNA Source</text>
        <text x="93" y="62" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">DRAG · Flux Pulses</text>

        <rect x="200" y="22" width="150" height="58" rx="5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
        <text x="275" y="45" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">Staged Cryo Atten</text>
        <text x="275" y="62" textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">-60 dB Total (4K→15mK)</text>

        <rect x="382" y="22" width="186" height="128" rx="6" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
        <text x="475" y="46" textAnchor="middle" className="fill-blue-900 font-sans text-[11.5px] font-semibold">15 mK QPU Shield Box</text>
        <text x="475" y="65" textAnchor="middle" className="fill-slate-700 font-mono text-[9.5px]">OFHC Cu + Cryoperm-10</text>
        <text x="475" y="83" textAnchor="middle" className="fill-blue-700 font-mono text-[9.5px]">QRA-(6, 100, 60) DUT</text>
        <line x1="400" y1="96" x2="550" y2="96" stroke="#bfdbfe" />
        <text x="475" y="114" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">RB · XEB · Berry Tomo</text>
        <text x="475" y="130" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">m-Round QEC Λ Scaling</text>

        {/* Readout & AI Validation Chain */}
        <rect x="602" y="22" width="198" height="58" rx="5" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.4" />
        <text x="701" y="45" textAnchor="middle" className="fill-cyan-900 font-sans text-[11px] font-semibold">TWPA + 4 K HEMT</text>
        <text x="701" y="62" textAnchor="middle" className="fill-cyan-700 font-mono text-[9px]">+60 dB SNR · Single-Shot</text>

        <rect x="602" y="96" width="198" height="54" rx="5" fill="#fffbeb" stroke="#d97706" strokeWidth="1.4" />
        <text x="701" y="118" textAnchor="middle" className="fill-amber-900 font-sans text-[11px] font-semibold">4 K Neural Decoder</text>
        <text x="701" y="135" textAnchor="middle" className="fill-amber-700 font-mono text-[9px]">Syndrome Inference &lt; 450 ns</text>

        <rect x="18" y="96" width="332" height="54" rx="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
        <text x="184" y="118" textAnchor="middle" className="fill-slate-900 font-sans text-[11px] font-semibold">Automated Acceptance Gate Evaluator</text>
        <text x="184" y="135" textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">F(T) ≥ 95% · ZZ ≤ -70 dB · Λ ≥ 2.5× · MXC ≤ 12 μW</text>

        {/* Connections */}
        <line x1="168" y1="51" x2="197" y2="51" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#valBlue)" />
        <line x1="350" y1="51" x2="379" y2="51" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#valBlue)" />
        <line x1="568" y1="51" x2="599" y2="51" stroke="#0891b2" strokeWidth="1.5" markerEnd="url(#valCyan)" />
        <line x1="701" y1="80" x2="701" y2="93" stroke="#0891b2" strokeWidth="1.5" markerEnd="url(#valCyan)" />
        <line x1="602" y1="123" x2="571" y2="123" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#valBlue)" />
        <line x1="382" y1="123" x2="353" y2="123" stroke="#0891b2" strokeWidth="1.5" markerEnd="url(#valCyan)" />
      </svg>
      <figcaption className="mt-2.5 text-xs text-slate-600">
        <strong className="text-slate-900">Figure 4.</strong> Cryogenic validation testbench verifying microwave gate fidelity, Berry holonomy precision, sub-microsecond 4 K neural decoding, and automated sign-off criteria.
      </figcaption>
    </figure>
  );
}
