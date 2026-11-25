export type StageId = 'T12' | 'T13' | 'T15' | 'T16';

export type MorphismId = 'M12_13' | 'M13_15' | 'M15_16';

export interface TransitionParams {
  /** Weight of the 7-dimensional orthogonal sector H_7 (H_5 weight is 1 - p7) */
  sectorWeight7: number;
  /** Phase detuning across orthogonal modes & pole offset (rad) */
  detuning: number;
  /** Bipartite tensor entanglement coupling in H_{3x2} (0..1) */
  tensorCoupling: number;
  /** Polar angle theta_0 of the closed Berry holonomy contour C_pole (rad, 0.1..pi) */
  holonomyTheta: number;
  /** Topological winding number around C_pole (1..3) */
  windingNumber: number;
  /** Renormalization-group coarse-graining depth m (1..8) */
  rgDepth: number;
}

export const DEFAULT_PARAMS: TransitionParams = {
  sectorWeight7: 0.58,
  detuning: 0.42,
  tensorCoupling: 0.72,
  holonomyTheta: 1.18,
  windingNumber: 1,
  rgDepth: 5,
};

export interface StageSpec {
  id: StageId;
  tValue: number;
  shortLabel: string;
  epochLabel: string;
  title: string;
  statusGlyph: string;
  statusLabel: string;
  latex: string;
  underbraceLabel: string;
  formalEquation: string;
  summary: string;
  keyInvariantLatex: string;
  keyInvariantLabel: string;
}

export interface MorphismSpec {
  id: MorphismId;
  from: StageId;
  to: StageId;
  tMid: number;
  symbolLatex: string;
  name: string;
  description: string;
  operatorLatex: string;
}

export const STAGE_SPECS: readonly StageSpec[] = [
  {
    id: 'T12',
    tValue: 12,
    shortLabel: 'T = 12',
    epochLabel: 'Revival Trough',
    title: 'Orthogonal Sectors',
    statusGlyph: '●',
    statusLabel: 'TROUGH',
    latex: '\\bigoplus_{k \\in \\{7,5\\}} \\mathcal{H}_k',
    underbraceLabel: 'T=12: Orthogonal sectors',
    formalEquation:
      '\\rho_{12} = p_7 \\rho_{\\mathcal{H}_7} \\oplus p_5 \\rho_{\\mathcal{H}_5}, \\quad \\langle \\psi_7 | \\psi_5 \\rangle = 0, \\quad \\dim(\\mathcal{H}_7 \\oplus \\mathcal{H}_5) = 12',
    summary:
      'At the dynamical trough (T=12), the state fractures into two mutually orthogonal Hilbert subspaces of dimensions 7 and 5. Inter-sector coherence vanishes identically, minimizing the Loschmidt revival echo.',
    keyInvariantLatex: '\\|\\rho_{7,5}\\|_F = 0, \\quad d_7 + d_5 = 12',
    keyInvariantLabel: 'Block-diagonal orthogonality',
  },
  {
    id: 'T13',
    tValue: 13,
    shortLabel: 'T = 13',
    epochLabel: 'Bipartite Lifting',
    title: 'Tensor Embedding',
    statusGlyph: '◆',
    statusLabel: 'EMBEDDED',
    latex: '\\mathcal{H}_{3\\times 2}',
    underbraceLabel: 'T=13: Tensor embedding',
    formalEquation:
      '|\\Psi_{3\\times 2}\\rangle = \\sum_{i=1}^{2} \\lambda_i |u_i\\rangle_{\\mathbb{C}^3} \\otimes |v_i\\rangle_{\\mathbb{C}^2}, \\quad \\sum_{i=1}^{2} \\lambda_i^2 = 1',
    summary:
      'The quotient-embedding morphism compresses the 12-dimensional direct sum into a coupled qutrit-qubit tensor space of dimension 6, unlocking non-zero bipartite Schmidt entanglement entropy.',
    keyInvariantLatex: '\\dim(\\mathbb{C}^3 \\otimes \\mathbb{C}^2) = 6, \\quad S(\\rho_A) \\le \\ln 2',
    keyInvariantLabel: 'Schmidt rank & bipartite entropy',
  },
  {
    id: 'T15',
    tValue: 15,
    shortLabel: 'T = 15',
    epochLabel: 'Geometric Phase',
    title: 'Berry Pole Holonomy',
    statusGlyph: '◎',
    statusLabel: 'HOLONOMY',
    latex: '\\oint_{\\mathcal{C}_{\\text{pole}}} \\mathcal{A}_\\mu\\,dx^\\mu',
    underbraceLabel: 'T=15: Berry pole holonomy',
    formalEquation:
      '\\gamma(\\mathcal{C}_{\\text{pole}}) = \\oint_{\\mathcal{C}_{\\text{pole}}} i\\langle \\psi(\\mathbf{R}) | \\nabla_{\\mathbf{R}} \\psi(\\mathbf{R}) \\rangle \\cdot d\\mathbf{R} = -\\frac{n}{2}\\,\\Omega_{\\text{solid}}(\\theta_0)',
    summary:
      'Under gauge isomorphism, the bipartite manifold lifts around a central degeneracy pole. Adiabatic parallel transport around the closed loop accumulates a topologically protected Berry holonomy.',
    keyInvariantLatex: '\\gamma = -\\frac{n}{2}\\,2\\pi(1-\\cos\\theta_0)',
    keyInvariantLabel: 'Monopole solid-angle flux',
  },
  {
    id: 'T16',
    tValue: 16,
    shortLabel: 'T = 16',
    epochLabel: 'Constructive Revival',
    title: 'Nested Lattice Fixed Point',
    statusGlyph: '■',
    statusLabel: 'FIXED POINT',
    latex: '\\mathcal{L}_{\\text{renorm}}^{(6,100,60)}',
    underbraceLabel: 'T=16: Nested lattice fixed point',
    formalEquation:
      '\\mathcal{R}^m(g_0) \\xrightarrow{m \\to \\infty} g^*, \\quad \\beta(g^*) = 0, \\quad \\mathcal{L}_{\\text{renorm}}^{(6,100,60)} = \\bigl(N_{\\text{core}}{=}6,\\; N_{\\text{bulk}}{=}100,\\; N_{\\text{harm}}{=}60\\bigr)',
    summary:
      'Non-normal iterative renormalization collapses the holonomy trajectories onto a scale-invariant nested lattice with 6 core modes, 100 mesoscopic plaquettes, and 60 phase-locked revival harmonics.',
    keyInvariantLatex: '\\beta(g^*) = 0, \\quad (6,\\,10^2,\\,6{\\times}10)',
    keyInvariantLabel: 'Triple-scale RG fixed point',
  },
] as const;

export const MORPHISM_SPECS: readonly MorphismSpec[] = [
  {
    id: 'M12_13',
    from: 'T12',
    to: 'T13',
    tMid: 12.5,
    symbolLatex: '\\sqsupseteq_{\\times}',
    name: 'Tensor Contraction Embedding',
    description:
      'Projects the orthogonal direct sum H_7 ⊕ H_5 onto the bipartite tensor product H_{3×2}, converting classical sector probabilities into entangled Schmidt amplitudes.',
    operatorLatex: '\\Pi_{\\sqsupseteq_\\times} : \\mathcal{H}_7 \\oplus \\mathcal{H}_5 \\twoheadrightarrow \\mathbb{C}^3 \\otimes \\mathbb{C}^2',
  },
  {
    id: 'M13_15',
    from: 'T13',
    to: 'T15',
    tMid: 14.0,
    symbolLatex: '\\leftrightarrow\\,\\cong',
    name: 'Gauge-Bundle Isomorphism',
    description:
      'Identifies projective rays in H_{3×2} with sections of a U(1) principal bundle punctured by a conical degeneracy pole, inducing the Berry connection A_μ.',
    operatorLatex: '\\mathbb{P}(\\mathcal{H}_{3\\times 2}) \\;\\leftrightarrow\\; \\cong \\;\\mathcal{P}(S^2 \\setminus \\{\\text{pole}\\}, U(1))',
  },
  {
    id: 'M15_16',
    from: 'T15',
    to: 'T16',
    tMid: 15.5,
    symbolLatex: '\\ntrianglerighteq\\,\\cdots\\,\\text{⧈}',
    name: 'Non-Normal Nested RG Cascade',
    description:
      'Iterates non-normal coarse-graining blocks (⧈) across mesoscopic scales until phase-locked harmonics converge to the (6, 100, 60) renormalization fixed point.',
    operatorLatex: '\\mathcal{R}_{\\text{⧈}}^{(m)} : \\gamma(\\mathcal{C}_{\\text{pole}}) \\;\\ntrianglerighteq\\cdots\\text{⧈}\\; \\mathcal{L}_{\\text{renorm}}^{(6,100,60)}',
  },
] as const;

export const FULL_UNIFIED_LATEX =
  '\\underbrace{\\bigoplus_{k \\in \\{7,5\\}} \\mathcal{H}_k}_{\\text{T=12: Orthogonal sectors}} \\;\\xrightarrow{\\;\\sqsupseteq_{\\times}\\;}\\; \\underbrace{\\mathcal{H}_{3\\times 2}}_{\\text{T=13: Tensor embedding}} \\;\\xrightarrow{\\;\\leftrightarrow\\,\\cong\\;}\\; \\underbrace{\\oint_{\\mathcal{C}_{\\text{pole}}} \\mathcal{A}_\\mu\\,dx^\\mu}_{\\text{T=15: Berry pole holonomy}} \\;\\xrightarrow{\\;\\ntrianglerighteq\\;\\cdots\\;\\text{⧈}\\;}\\; \\underbrace{\\mathcal{L}_{\\text{renorm}}^{(6,100,60)}}_{\\text{T=16: Nested lattice fixed point}}';

export interface SectorDecompositionResult {
  dim7: number;
  dim5: number;
  totalDim: number;
  weight7: number;
  weight5: number;
  interSectorCoherence: number;
  sectorEntropy: number;
  modes7: Array<{ index: number; amplitude: number; phase: number; energy: number }>;
  modes5: Array<{ index: number; amplitude: number; phase: number; energy: number }>;
  densityBlocks: number[][];
}

export interface TensorEmbeddingResult {
  rows: number;
  cols: number;
  tensorDim: number;
  schmidtValues: [number, number];
  entanglementEntropy: number;
  maxEntanglementEntropy: number;
  purity: number;
  isometryOverlap: number;
  amplitudeMatrix: number[][];
}

export interface BerryHolonomyResult {
  theta0: number;
  windingNumber: number;
  solidAngle: number;
  berryPhaseRad: number;
  berryPhaseMod2Pi: number;
  berryPhaseOverPi: number;
  curvatureAtLoop: number;
  holonomyMagnitude: number;
  loopSamples: Array<{ phi: number; x: number; y: number; accumulatedPhase: number }>;
}

export interface NestedLatticeRGResult {
  coreNodes: number;
  bulkPlaquettes: number;
  outerHarmonics: number;
  rgDepth: number;
  fixedPointCoupling: number;
  currentCoupling: number;
  betaValue: number;
  fixedPointResidual: number;
  convergenceRatio: number;
  revivalAmplification: number;
  rgFlowHistory: Array<{ step: number; coupling: number; residual: number }>;
}

export interface EigenModeEntry {
  label: string;
  subspace: string;
  weight: number;
  phaseRad: number;
  coherence: number;
}

export interface QuantumStateSnapshot {
  T: number;
  activeStage: StageId;
  activeMorphism: MorphismId | null;
  stageWeights: Record<StageId, number>;
  revivalFidelity: number;
  coherenceOrder: number;
  effectiveDimension: number;
  entanglementEntropy: number;
  berryPhaseOverPi: number;
  rgConvergence: number;
  sector: SectorDecompositionResult;
  tensor: TensorEmbeddingResult;
  holonomy: BerryHolonomyResult;
  lattice: NestedLatticeRGResult;
  spectrum: EigenModeEntry[];
}

export interface CurvePoint {
  T: number;
  revivalFidelity: number;
  entanglementNormalized: number;
  berryPhaseNormalized: number;
  rgConvergence: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * T=12: Orthogonal sector decomposition H_7 ⊕ H_5.
 * Produces exact block-diagonal density matrix with zero off-diagonal inter-sector block.
 */
export function computeSectorDecomposition(
  sectorWeight7: number,
  detuning: number,
  animTime = 0
): SectorDecompositionResult {
  const p7 = clamp(sectorWeight7, 0.05, 0.95);
  const p5 = 1 - p7;
  const dim7 = 7;
  const dim5 = 5;
  const totalDim = dim7 + dim5;

  const modes7 = Array.from({ length: dim7 }, (_, idx) => {
    const raw = Math.exp(-0.18 * Math.abs(idx - 3));
    return {
      index: idx,
      raw,
      energy: (idx + 1) * 0.45,
      phase: (2 * Math.PI * idx) / dim7 + animTime * (0.65 + 0.12 * idx) + detuning * idx * 0.35,
    };
  });
  const sum7 = modes7.reduce((acc, m) => acc + m.raw, 0);
  const normModes7 = modes7.map((m) => ({
    index: m.index,
    amplitude: Math.sqrt((p7 * m.raw) / sum7),
    phase: m.phase,
    energy: m.energy,
  }));

  const modes5 = Array.from({ length: dim5 }, (_, idx) => {
    const raw = Math.exp(-0.22 * Math.abs(idx - 2));
    return {
      index: idx,
      raw,
      energy: (idx + 1) * 0.62 + detuning,
      phase: -(2 * Math.PI * idx) / dim5 - animTime * (0.8 + 0.15 * idx) - detuning * (idx + 1) * 0.4,
    };
  });
  const sum5 = modes5.reduce((acc, m) => acc + m.raw, 0);
  const normModes5 = modes5.map((m) => ({
    index: m.index,
    amplitude: Math.sqrt((p5 * m.raw) / sum5),
    phase: m.phase,
    energy: m.energy,
  }));

  // 12x12 density matrix magnitude: strictly block diagonal (7x7 and 5x5), zero cross-blocks
  const densityBlocks: number[][] = Array.from({ length: totalDim }, (_, r) =>
    Array.from({ length: totalDim }, (_, c) => {
      if (r < dim7 && c < dim7) {
        const decoh = Math.exp(-0.3 * detuning * Math.abs(r - c));
        return normModes7[r].amplitude * normModes7[c].amplitude * decoh;
      }
      if (r >= dim7 && c >= dim7) {
        const i = r - dim7;
        const j = c - dim7;
        const decoh = Math.exp(-0.3 * detuning * Math.abs(i - j));
        return normModes5[i].amplitude * normModes5[j].amplitude * decoh;
      }
      return 0;
    })
  );

  // Shannon / von Neumann sector entropy across H_7 and H_5
  const sectorEntropy = -(p7 * Math.log(p7) + p5 * Math.log(p5));

  return {
    dim7,
    dim5,
    totalDim,
    weight7: p7,
    weight5: p5,
    interSectorCoherence: 0,
    sectorEntropy,
    modes7: normModes7,
    modes5: normModes5,
    densityBlocks,
  };
}

/**
 * T=13: Tensor embedding H_{3x2} = C^3 ⊗ C^2 (dimension 6).
 * Exact Schmidt decomposition of a 3x2 bipartite quantum state.
 */
export function computeTensorEmbedding(
  sectorWeight7: number,
  tensorCoupling: number
): TensorEmbeddingResult {
  const kappa = clamp(tensorCoupling, 0, 1);
  const p7 = clamp(sectorWeight7, 0.05, 0.95);
  // Effective Schmidt angle theta_S in [0, pi/4]; balanced p7 & high kappa maximize entanglement
  const balanceFactor = 1 - Math.abs(2 * p7 - 1) * 0.45;
  const schmidtAngle = (Math.PI / 4) * kappa * balanceFactor;
  const lambda1 = Math.cos(schmidtAngle);
  const lambda2 = Math.sin(schmidtAngle);

  const l1Sq = lambda1 * lambda1;
  const l2Sq = lambda2 * lambda2;
  const eps = 1e-12;
  const entanglementEntropy =
    -(l1Sq > eps ? l1Sq * Math.log(l1Sq) : 0) - (l2Sq > eps ? l2Sq * Math.log(l2Sq) : 0);
  const maxEntanglementEntropy = Math.LN2;
  const purity = l1Sq * l1Sq + l2Sq * l2Sq;

  // Construct normalized 3x2 amplitude matrix M = U * diag(lambda1, lambda2) * V^T
  // where columns of U in R^{3x2} are orthonormal
  const u1 = [Math.sqrt(p7 * 0.72), Math.sqrt(p7 * 0.28), Math.sqrt((1 - p7) * 0.0)];
  const n1 = Math.hypot(u1[0], u1[1], u1[2]);
  const e1 = [u1[0] / n1, u1[1] / n1, 0];
  const e2 = [-e1[1] * 0.6, e1[0] * 0.6, 0.8];

  const phiV = 0.35 + 0.55 * kappa;
  const v1 = [Math.cos(phiV), Math.sin(phiV)];
  const v2 = [-Math.sin(phiV), Math.cos(phiV)];

  const amplitudeMatrix: number[][] = [0, 1, 2].map((r) =>
    [0, 1].map((c) => lambda1 * e1[r] * v1[c] + lambda2 * e2[r] * v2[c])
  );

  // Isometry overlap between 12D sector space and 6D tensor space
  const isometryOverlap = 0.5 + 0.5 * Math.sqrt(balanceFactor) * (0.45 + 0.55 * kappa);

  return {
    rows: 3,
    cols: 2,
    tensorDim: 6,
    schmidtValues: [lambda1, lambda2],
    entanglementEntropy,
    maxEntanglementEntropy,
    purity,
    isometryOverlap,
    amplitudeMatrix,
  };
}

/**
 * T=15: Berry pole holonomy ∮_{C_pole} A_μ dx^μ around a conical/monopole singularity.
 * Uses numerical contour integration verifying the Gauss-Bonnet solid-angle law.
 */
export function computeBerryHolonomy(
  holonomyTheta: number,
  windingNumber: number,
  detuning: number
): BerryHolonomyResult {
  const theta0 = clamp(holonomyTheta, 0.12, Math.PI - 0.08);
  const n = Math.max(1, Math.round(clamp(windingNumber, 1, 3)));
  const steps = 72;
  const dPhi = (2 * Math.PI * n) / steps;

  // Monopole Berry connection in spherical gauge (regular at north pole):
  // A_phi(theta) = -(1/2) * (1 - cos(theta))
  // Integrand: A_phi * dPhi -> total integral = -n * pi * (1 - cos(theta0)) = -(n/2) * Omega_solid
  let accumulated = 0;
  const loopSamples: Array<{ phi: number; x: number; y: number; accumulatedPhase: number }> = [];
  const sinTheta = Math.sin(theta0);
  const aPhi = -0.5 * (1 - Math.cos(theta0));

  for (let i = 0; i <= steps; i++) {
    const phi = i * dPhi;
    const radialMod = 1 + 0.06 * Math.min(1, detuning) * Math.cos(3 * phi);
    const rProj = (theta0 / Math.PI) * radialMod;
    loopSamples.push({
      phi,
      x: rProj * Math.cos(phi),
      y: rProj * Math.sin(phi),
      accumulatedPhase: accumulated,
    });
    if (i < steps) {
      accumulated += aPhi * dPhi;
    }
  }

  const solidAngle = 2 * Math.PI * (1 - Math.cos(theta0));
  const berryPhaseRad = accumulated;
  const twoPi = 2 * Math.PI;
  const berryPhaseMod2Pi = ((berryPhaseRad % twoPi) + twoPi) % twoPi;
  const berryPhaseOverPi = berryPhaseRad / Math.PI;
  // Berry curvature magnitude on unit Bloch sphere: |Omega_{theta,phi}| = (1/2) sin(theta)
  const curvatureAtLoop = 0.5 * sinTheta;
  const holonomyMagnitude = Math.abs(Math.cos(berryPhaseRad / 2));

  return {
    theta0,
    windingNumber: n,
    solidAngle,
    berryPhaseRad,
    berryPhaseMod2Pi,
    berryPhaseOverPi,
    curvatureAtLoop,
    holonomyMagnitude,
    loopSamples,
  };
}

/**
 * T=16: Nested lattice renormalization fixed point L_renorm^{(6,100,60)}.
 * Models iterative non-normal RG coarse-graining converging to g* with beta(g*) = 0.
 */
export function computeNestedLatticeRG(
  rgDepth: number,
  tensorCoupling: number,
  berryPhaseRad: number
): NestedLatticeRGResult {
  const m = Math.max(1, Math.min(8, Math.round(rgDepth)));
  // Fixed point g* = 60 / 100 = 0.60 (ratio of outer harmonics to bulk plaquettes, locked to 6 core modes)
  const gStar = 0.6;
  // Initial bare coupling perturbed by tensor coupling and geometric phase resonance
  const phaseResonance = 0.5 + 0.5 * Math.cos(berryPhaseRad);
  const g0 = 0.14 + 0.24 * tensorCoupling + 0.1 * phaseResonance;

  // Contractive RG map R(g) = g* + lambda_RG * (g - g*) + alpha * (g - g*)^2
  // where lambda_RG = 0.46 < 1 ensures rapid convergence to the UV/IR fixed point
  const lambdaRG = 0.46;
  const rgFlowHistory: Array<{ step: number; coupling: number; residual: number }> = [
    { step: 0, coupling: g0, residual: Math.abs(g0 - gStar) },
  ];

  let g = g0;
  for (let step = 1; step <= m; step++) {
    const delta = g - gStar;
    g = gStar + lambdaRG * delta - 0.12 * delta * delta;
    rgFlowHistory.push({
      step,
      coupling: g,
      residual: Math.abs(g - gStar),
    });
  }

  const residual = Math.abs(g - gStar);
  const initialResidual = Math.max(1e-6, Math.abs(g0 - gStar));
  const convergenceRatio = clamp(1 - residual / initialResidual, 0, 1);
  // Discrete beta function beta(g) = R(g) - g
  const nextDelta = g - gStar;
  const nextG = gStar + lambdaRG * nextDelta - 0.12 * nextDelta * nextDelta;
  const betaValue = nextG - g;

  // Constructive revival amplification from 60 harmonic locks on the 100-cell / 6-core lattice
  const revivalAmplification = clamp(0.76 + 0.24 * convergenceRatio * (0.82 + 0.18 * phaseResonance), 0, 1);

  return {
    coreNodes: 6,
    bulkPlaquettes: 100,
    outerHarmonics: 60,
    rgDepth: m,
    fixedPointCoupling: gStar,
    currentCoupling: g,
    betaValue,
    fixedPointResidual: residual,
    convergenceRatio,
    revivalAmplification,
    rgFlowHistory,
  };
}

/**
 * Determine closest labeled stage and active transition morphism for any T in [12, 16].
 */
export function classifyEpoch(T: number): { activeStage: StageId; activeMorphism: MorphismId | null } {
  const t = clamp(T, 12, 16);
  let activeStage: StageId = 'T12';
  if (t < 12.5) {
    activeStage = 'T12';
  } else if (t < 14.0) {
    activeStage = 'T13';
  } else if (t < 15.5) {
    activeStage = 'T15';
  } else {
    activeStage = 'T16';
  }

  let activeMorphism: MorphismId | null = null;
  if (t > 12.12 && t < 12.88) {
    activeMorphism = 'M12_13';
  } else if (t > 13.15 && t < 14.85) {
    activeMorphism = 'M13_15';
  } else if (t > 15.12 && t < 15.88) {
    activeMorphism = 'M15_16';
  }

  return { activeStage, activeMorphism };
}

/**
 * Smooth normalized blending weights for the 4 milestone epochs at continuous time T ∈ [12, 16].
 */
export function computeStageWeights(T: number): Record<StageId, number> {
  const t = clamp(T, 12, 16);
  // Piecewise-smooth hat functions peaking at 12, 13, 15, 16
  const w12 = 1 - smoothstep(12, 13, t);
  const w13 =
    t <= 13 ? smoothstep(12, 13, t) : 1 - smoothstep(13, 15, t);
  const w15 =
    t <= 13
      ? 0
      : t <= 15
      ? smoothstep(13, 15, t)
      : 1 - smoothstep(15, 16, t);
  const w16 = smoothstep(15, 16, t);

  const sum = w12 + w13 + w15 + w16 || 1;
  return {
    T12: w12 / sum,
    T13: w13 / sum,
    T15: w15 / sum,
    T16: w16 / sum,
  };
}

/**
 * Evaluates the full quantum-dynamical transition snapshot at continuous time T ∈ [12, 16].
 */
export function evaluateQuantumTransition(
  T: number,
  params: TransitionParams,
  animTime = 0
): QuantumStateSnapshot {
  const t = clamp(T, 12, 16);
  const weights = computeStageWeights(t);
  const { activeStage, activeMorphism } = classifyEpoch(t);

  const sector = computeSectorDecomposition(params.sectorWeight7, params.detuning, animTime);
  const tensor = computeTensorEmbedding(params.sectorWeight7, params.tensorCoupling);
  const holonomy = computeBerryHolonomy(params.holonomyTheta, params.windingNumber, params.detuning);
  const lattice = computeNestedLatticeRG(params.rgDepth, params.tensorCoupling, holonomy.berryPhaseRad);

  // Loschmidt Revival Fidelity F(T):
  // Trough near T=12 (~0.08..0.16), rising through tensor embedding T=13 (~0.42..0.56),
  // acquiring geometric phase coherence at T=15 (~0.72..0.84), peaking at nested RG fixed point T=16 (~0.92..0.99)
  const troughBase = 0.08 + 0.07 * Math.abs(2 * sector.weight7 - 1) + 0.02 * (1 - clamp(params.detuning, 0, 1));
  const embedFidelity = 0.38 + 0.22 * tensor.isometryOverlap;
  const holonomyFidelity = 0.66 + 0.16 * (0.5 + 0.5 * Math.sin(holonomy.theta0)) * (0.65 + 0.35 * holonomy.holonomyMagnitude);
  const revivalPeak = clamp(0.84 + 0.15 * lattice.revivalAmplification, 0.82, 0.995);

  const revivalFidelity = clamp(
    weights.T12 * troughBase +
      weights.T13 * embedFidelity +
      weights.T15 * holonomyFidelity +
      weights.T16 * revivalPeak,
    0,
    1
  );

  // Coherence order parameter (0 at orthogonal trough, rising toward 1 at fixed point)
  const coherenceOrder = clamp(
    weights.T12 * 0 +
      weights.T13 * (0.45 * params.tensorCoupling + 0.2) +
      weights.T15 * (0.72 + 0.18 * holonomy.curvatureAtLoop * 2) +
      weights.T16 * (0.88 + 0.12 * lattice.convergenceRatio),
    0,
    1
  );

  // Effective Hilbert / manifold dimension along the transition:
  // 12 (7+5) -> 6 (3x2) -> 2 (Bloch/pole manifold) -> 6 (renormalized core nodes)
  const effectiveDimension =
    weights.T12 * 12 + weights.T13 * 6 + weights.T15 * 2 + weights.T16 * 6;

  // Instantaneous entanglement entropy active across transition
  const entanglementEntropy =
    weights.T12 * 0 +
    weights.T13 * tensor.entanglementEntropy +
    weights.T15 * tensor.entanglementEntropy * 0.72 +
    weights.T16 * tensor.entanglementEntropy * (0.35 + 0.25 * lattice.convergenceRatio);

  // Accumulated Berry phase over pi (ramps smoothly across T=13->15 and locks at T=16)
  const holonomyRamp = smoothstep(13.0, 15.0, t);
  const berryPhaseOverPi = holonomy.berryPhaseOverPi * holonomyRamp;

  // RG fixed-point convergence ratio (activates T=15->16)
  const rgConvergence = lattice.convergenceRatio * smoothstep(14.8, 16.0, t);

  // Build representative spectrum table for active epoch
  const spectrum: EigenModeEntry[] =
    activeStage === 'T12'
      ? [
          ...sector.modes7.slice(0, 4).map((m) => ({
            label: `|7, ${m.index}⟩`,
            subspace: 'H₇ sector',
            weight: m.amplitude * m.amplitude,
            phaseRad: ((m.phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
            coherence: 0,
          })),
          ...sector.modes5.slice(0, 3).map((m) => ({
            label: `|5, ${m.index}⟩`,
            subspace: 'H₅ sector',
            weight: m.amplitude * m.amplitude,
            phaseRad: ((m.phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
            coherence: 0,
          })),
        ]
      : activeStage === 'T13'
      ? [0, 1, 2].flatMap((r) =>
          [0, 1].map((c) => {
            const amp = tensor.amplitudeMatrix[r][c];
            return {
              label: `|${r}⟩⊗|${c}⟩`,
              subspace: `H₃ₓ₂ (${r + 1},${c + 1})`,
              weight: amp * amp,
              phaseRad: (r * 0.65 + c * 1.1 + params.detuning) % (2 * Math.PI),
              coherence: params.tensorCoupling,
            };
          })
        )
      : activeStage === 'T15'
      ? [0, 1, 2, 3, 4, 5].map((idx) => {
          const sampleIdx = Math.floor((idx / 6) * (holonomy.loopSamples.length - 1));
          const sample = holonomy.loopSamples[sampleIdx];
          return {
            label: `C(φ=${((idx * 60) % 360)}°)`,
            subspace: 'Berry loop',
            weight: 1 / 6,
            phaseRad: Math.abs(sample.accumulatedPhase),
            coherence: holonomy.curvatureAtLoop * 2,
          };
        })
      : [0, 1, 2, 3, 4, 5].map((idx) => ({
          label: `L₆[${idx}] · 10×10`,
          subspace: `Harmonic ${idx * 10 + 1}..${(idx + 1) * 10}`,
          weight: (1 / 6) * (0.96 + 0.04 * Math.cos(idx)),
          phaseRad: ((holonomy.berryPhaseMod2Pi + (idx * Math.PI) / 3) % (2 * Math.PI)),
          coherence: lattice.convergenceRatio,
        }));

  return {
    T: t,
    activeStage,
    activeMorphism,
    stageWeights: weights,
    revivalFidelity,
    coherenceOrder,
    effectiveDimension,
    entanglementEntropy,
    berryPhaseOverPi,
    rgConvergence,
    sector,
    tensor,
    holonomy,
    lattice,
    spectrum,
  };
}

/**
 * Generates deterministic multi-channel curves across T ∈ [12, 16].
 */
export function generateDynamicalTrajectory(
  params: TransitionParams,
  steps = 80
): CurvePoint[] {
  const count = Math.max(8, steps);
  const points: CurvePoint[] = [];
  for (let i = 0; i <= count; i++) {
    const T = 12 + (4 * i) / count;
    const snap = evaluateQuantumTransition(T, params, 0);
    points.push({
      T,
      revivalFidelity: snap.revivalFidelity,
      entanglementNormalized: snap.entanglementEntropy / Math.LN2,
      berryPhaseNormalized: clamp(Math.abs(snap.berryPhaseOverPi) / 3, 0, 1),
      rgConvergence: snap.rgConvergence,
    });
  }
  return points;
}
