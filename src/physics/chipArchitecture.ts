import {
  clamp,
  type QuantumStateSnapshot,
  type StageId,
  type TransitionParams,
} from './quantumTransition';

export type ChipViewMode = 'die' | 'schematic';

export type ChipBlockId =
  | 'bank_a_7q'
  | 'bank_b_5q'
  | 'crossbar_3x2'
  | 'flux_pole_ring'
  | 'stabilizer_100'
  | 'io_perimeter_60';

export interface ChipBlockSpec {
  id: ChipBlockId;
  name: string;
  subsystemCode: string;
  stageId: StageId;
  mappedTermLatex: string;
  footprintMm: string;
  freqBandGHz: string;
  cryoStage: string;
  elementCountLabel: string;
  summary: string;
}

export interface FrequencyChannelSpec {
  channelId: string;
  blockName: string;
  freqGHz: number;
  anharmonicityMHz: number;
  couplingMHz: number;
  t2Us: number;
}

export interface ChipArchitectureTelemetry {
  dieSizeMm: number;
  mixingChamberMk: number;
  activeRegisterQubits: number;
  activeBusQubits: number;
  stabilizerPlaquettes: number;
  rfLaunchPads: number;
  interBankIsolationDb: number;
  couplerExchangeMHz: number;
  twoQubitGateNs: number;
  holonomicFluxPhi0: number;
  qecLambdaFactor: number;
  logicalErrorRate: number;
  totalThermalLoadUw: number;
  defaultBlockId: ChipBlockId;
  frequencyPlan: FrequencyChannelSpec[];
}

export const CHIP_BLOCKS: readonly ChipBlockSpec[] = [
  {
    id: 'bank_a_7q',
    name: 'West Register Bank A (7Q)',
    subsystemCode: 'REG-7A',
    stageId: 'T12',
    mappedTermLatex: '\\mathcal{H}_7',
    footprintMm: '4.6 × 5.2 mm',
    freqBandGHz: '4.82 – 5.24 GHz',
    cryoStage: '15 mK (MXC)',
    elementCountLabel: '7 fixed-freq transmons + 7 CPW resonators',
    summary:
      'Seven superconducting transmon qubits arranged in a heptagonal low-crosstalk ring, isolated from Bank B by a grounded Nb trench and airbridge ground plane.',
  },
  {
    id: 'bank_b_5q',
    name: 'East Register Bank B (5Q)',
    subsystemCode: 'REG-5B',
    stageId: 'T12',
    mappedTermLatex: '\\mathcal{H}_5',
    footprintMm: '4.2 × 4.8 mm',
    freqBandGHz: '5.46 – 5.82 GHz',
    cryoStage: '15 mK (MXC)',
    elementCountLabel: '5 fixed-freq transmons + 5 CPW resonators',
    summary:
      'Five detuned transmon qubits orthogonal in both spatial layout and microwave frequency allocation to Bank A, holding the revival-trough orthogonal sector.',
  },
  {
    id: 'crossbar_3x2',
    name: '3×2 Tunable-Coupler Core',
    subsystemCode: 'BUS-3X2',
    stageId: 'T13',
    mappedTermLatex: '\\mathcal{H}_{3\\times 2}',
    footprintMm: '5.4 × 4.4 mm',
    freqBandGHz: '5.05 – 5.42 GHz',
    cryoStage: '15 mK (MXC)',
    elementCountLabel: '6 logical bus qubits + 9 SQUID couplers',
    summary:
      'Bipartite qutrit-qubit entangling crossbar that contracts the 12 perimeter register states into 6 coupled bus modes via flux-tunable Josephson couplers.',
  },
  {
    id: 'flux_pole_ring',
    name: 'Holonomic Flux-Pole Resonator',
    subsystemCode: 'HOL-POLE',
    stageId: 'T15',
    mappedTermLatex: '\\oint_{\\mathcal{C}_{\\text{pole}}} \\mathcal{A}_\\mu\\,dx^\\mu',
    footprintMm: '6.8 mm Ø loop',
    freqBandGHz: '6.12 – 6.48 GHz',
    cryoStage: '15 mK (MXC)',
    elementCountLabel: '1 central degeneracy pole + 4 I/Q flux lines',
    summary:
      'Closed superconducting flux-bias ring encircling a parametric Josephson degeneracy pole; cyclic microwave modulation imparts a noise-resilient geometric phase gate.',
  },
  {
    id: 'stabilizer_100',
    name: '10×10 Nested Stabilizer Array',
    subsystemCode: 'RG-100',
    stageId: 'T16',
    mappedTermLatex: '\\mathcal{L}_{\\text{renorm}}^{(6,100,60)}',
    footprintMm: '11.2 × 11.2 mm',
    freqBandGHz: '6.60 – 7.40 GHz',
    cryoStage: '15 mK / 100 mK',
    elementCountLabel: '100 flip-chip stabilizer tiles + 6 core nodes',
    summary:
      'Flip-chip indium bump-bonded 10×10 nested plaquette lattice executing iterative error-renormalization cycles (m steps) around the 6-node logical fixed-point core.',
  },
  {
    id: 'io_perimeter_60',
    name: '60-Channel Cryo-RF Launch Perimeter',
    subsystemCode: 'IO-60RF',
    stageId: 'T16',
    mappedTermLatex: 'N_{\\text{harm}} = 60',
    footprintMm: '18.0 × 18.0 mm frame',
    freqBandGHz: 'DC – 8.50 GHz (50 Ω)',
    cryoStage: '4 K → 15 mK',
    elementCountLabel: '60 wirebond RF pads (6 sectors × 10 lines)',
    summary:
      'Sixty impedance-matched 50 Ω coplanar waveguide launch pads arranged in 6 phase-locked harmonic banks of 10 lines each for multiplexed XY/Z drive and readout.',
  },
] as const;

export const STAGE_HARDWARE_SUBTITLES: Record<StageId, string> = {
  T12: '7Q ⊕ 5Q Isolated Banks',
  T13: '3×2 Tunable-Coupler Core',
  T15: 'Flux-Pole Holonomy Ring',
  T16: '(6, 100, 60) Nested QPU Package',
};

export function getDefaultBlockForStage(stage: StageId): ChipBlockId {
  switch (stage) {
    case 'T12':
      return 'bank_a_7q';
    case 'T13':
      return 'crossbar_3x2';
    case 'T15':
      return 'flux_pole_ring';
    case 'T16':
      return 'stabilizer_100';
  }
}

/**
 * Computes physical QPU hardware telemetry from the underlying quantum transition snapshot.
 */
export function computeChipArchitectureTelemetry(
  snapshot: QuantumStateSnapshot,
  params: TransitionParams
): ChipArchitectureTelemetry {
  const w12 = snapshot.stageWeights.T12;
  const w13 = snapshot.stageWeights.T13;
  const w15 = snapshot.stageWeights.T15;
  const w16 = snapshot.stageWeights.T16;

  // Inter-bank isolation is maximum (-74 dB to -80 dB) at T=12 trough, and intentionally opens
  // as the 3x2 tunable couplers engage to bridge Bank A and Bank B.
  const detuningBonus = clamp(params.detuning, 0, 1.2) * 5.0;
  const interBankIsolationDb = -(
    w12 * (74.0 + detuningBonus) +
    w13 * (22.0 + (1 - params.tensorCoupling) * 18.0) +
    w15 * 36.0 +
    w16 * (58.0 + snapshot.lattice.convergenceRatio * 14.0)
  );

  // Effective SQUID coupler exchange rate g_{3x2} in MHz
  const couplerExchangeMHz =
    (w13 * 1.0 + w15 * 0.65 + w16 * 0.85) * (8.0 + 34.0 * params.tensorCoupling);

  // Two-qubit gate time scales inversely with coupler exchange rate (ns)
  const twoQubitGateNs =
    couplerExchangeMHz > 1 ? clamp(1000 / (2 * couplerExchangeMHz), 14, 180) : 180;

  // Normalized magnetic flux bias Phi / Phi_0 through the central Berry pole loop
  const holonomicFluxPhi0 = Math.abs(snapshot.berryPhaseOverPi) * 0.5;

  // Error suppression factor Lambda from nested RG fixed-point convergence
  const residual = Math.max(0.001, snapshot.lattice.fixedPointResidual);
  const rawLambda = clamp(1.0 + (0.09 / residual) * snapshot.lattice.convergenceRatio, 1.0, 28.0);
  const qecLambdaFactor = 1.0 + (rawLambda - 1.0) * (0.15 * w15 + 1.0 * w16);

  // Effective logical error rate per cycle (drops sharply at T=16 nested lattice fixed point)
  const logicalErrorRate = clamp(
    (1 - snapshot.revivalFidelity) * 0.08 / Math.max(1, qecLambdaFactor * 0.5),
    0.00008,
    0.095
  );

  // Mixing chamber thermal dissipation load (uW) across active microwave lines
  const totalThermalLoadUw = Number(
    (4.2 + 1.6 * w13 * params.tensorCoupling + 2.4 * w15 * params.windingNumber + 3.1 * w16 * (params.rgDepth / 8)).toFixed(2)
  );

  // Frequency allocation plan across chip subsystems
  const baseDetuneGHz = params.detuning * 0.14;
  const frequencyPlan: FrequencyChannelSpec[] = [
    {
      channelId: 'CH-A01..07',
      blockName: 'Bank A (7Q)',
      freqGHz: Number((4.82 + 0.18 * params.sectorWeight7).toFixed(3)),
      anharmonicityMHz: -215,
      couplingMHz: Number((0.0 + 14.5 * w13 * params.tensorCoupling).toFixed(1)),
      t2Us: Number((82 + 24 * w16).toFixed(1)),
    },
    {
      channelId: 'CH-B01..05',
      blockName: 'Bank B (5Q)',
      freqGHz: Number((5.46 + baseDetuneGHz).toFixed(3)),
      anharmonicityMHz: -224,
      couplingMHz: Number((0.0 + 13.8 * w13 * params.tensorCoupling).toFixed(1)),
      t2Us: Number((76 + 22 * w16).toFixed(1)),
    },
    {
      channelId: 'BUS-3X2',
      blockName: '3×2 Coupler Core',
      freqGHz: Number((5.18 + 0.09 * params.tensorCoupling).toFixed(3)),
      anharmonicityMHz: -190,
      couplingMHz: Number(couplerExchangeMHz.toFixed(1)),
      t2Us: Number((95 + 38 * snapshot.tensor.isometryOverlap).toFixed(1)),
    },
    {
      channelId: 'HOL-01',
      blockName: 'Berry Pole Ring',
      freqGHz: Number((6.18 + 0.11 * (params.holonomyTheta / Math.PI)).toFixed(3)),
      anharmonicityMHz: -165,
      couplingMHz: Number((18.0 * params.windingNumber * (0.4 + 0.6 * w15)).toFixed(1)),
      t2Us: Number((128 + 46 * snapshot.holonomy.holonomyMagnitude).toFixed(1)),
    },
    {
      channelId: 'RG-100',
      blockName: '10×10 Stabilizers',
      freqGHz: Number((6.84 + 0.04 * params.rgDepth).toFixed(3)),
      anharmonicityMHz: -140,
      couplingMHz: Number((26.4 * snapshot.lattice.currentCoupling).toFixed(1)),
      t2Us: Number((160 + 95 * snapshot.lattice.convergenceRatio).toFixed(1)),
    },
    {
      channelId: 'IO-60RF',
      blockName: '60-Pad RF Bus',
      freqGHz: 7.42,
      anharmonicityMHz: 0,
      couplingMHz: Number((42.0 * (0.5 + 0.5 * snapshot.revivalFidelity)).toFixed(1)),
      t2Us: Number((210 + 110 * snapshot.revivalFidelity).toFixed(1)),
    },
  ];

  return {
    dieSizeMm: 18.0,
    mixingChamberMk: 15,
    activeRegisterQubits: 12,
    activeBusQubits: 6,
    stabilizerPlaquettes: 100,
    rfLaunchPads: 60,
    interBankIsolationDb,
    couplerExchangeMHz,
    twoQubitGateNs,
    holonomicFluxPhi0,
    qecLambdaFactor,
    logicalErrorRate,
    totalThermalLoadUw,
    defaultBlockId: getDefaultBlockForStage(snapshot.activeStage),
    frequencyPlan,
  };
}

/**
 * Hit-tests normalized die coordinates (normX, normY in [-1, 1]) to select a physical chip block.
 */
export function hitTestChipBlock(
  normX: number,
  normY: number,
  activeStage: StageId
): ChipBlockId {
  const maxAbs = Math.max(Math.abs(normX), Math.abs(normY));
  const radial = Math.hypot(normX, normY);

  // Outer perimeter 60-pad RF frame
  if (maxAbs > 0.86) {
    return 'io_perimeter_60';
  }

  if (activeStage === 'T12') {
    if (normX < -0.06) return 'bank_a_7q';
    if (normX > 0.06) return 'bank_b_5q';
    return 'crossbar_3x2';
  }

  if (activeStage === 'T13') {
    if (Math.abs(normX) < 0.52 && Math.abs(normY) < 0.58) {
      return 'crossbar_3x2';
    }
    return normX < 0 ? 'bank_a_7q' : 'bank_b_5q';
  }

  if (activeStage === 'T15') {
    if (radial < 0.78) {
      return 'flux_pole_ring';
    }
    return 'io_perimeter_60';
  }

  // T16: core (6) -> stabilizer array (100) -> RF perimeter (60)
  if (radial < 0.3) {
    return 'crossbar_3x2';
  }
  if (maxAbs < 0.72) {
    return 'stabilizer_100';
  }
  return 'io_perimeter_60';
}
