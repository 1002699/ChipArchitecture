import type { StageId } from '../physics/quantumTransition';

export type WaferTrack =
  | 'QPU Sapphire'
  | 'Si Interposer'
  | '4K Cryo-AI CMOS'
  | '3D Package & Cryo';

export type FabOperationType =
  | 'Clean'
  | 'Deposition'
  | 'Lithography'
  | 'Etch'
  | 'Oxidation'
  | 'CMP & Bond'
  | 'Metrology'
  | 'Cryo & Test';

export type FabModuleId =
  | 'M01'
  | 'M02'
  | 'M03'
  | 'M04'
  | 'M05'
  | 'M06'
  | 'M07'
  | 'M08'
  | 'M09'
  | 'M10'
  | 'M11'
  | 'M12';

export interface FabStep {
  stepNumber: number; // 1..1000
  code: string; // FAB-0001..FAB-1000
  moduleId: FabModuleId;
  moduleName: string;
  waferTrack: WaferTrack;
  operationType: FabOperationType;
  title: string;
  tool: string;
  chamberEnv: string;
  temperatureK: number;
  pressureSpec: string;
  durationMin: number;
  stepYield: number; // 0.9990..0.99999
  criticalDimensionNm: number | null;
  specGate: string;
  targetLayer: string;
  equationStage: StageId | 'SYS';
}

export interface FabModuleMeta {
  id: FabModuleId;
  name: string;
  shortName: string;
  waferTrack: WaferTrack;
  startStep: number;
  endStep: number;
  stepCount: number;
  equationStage: StageId | 'SYS';
  accentHex: string;
  deliverable: string;
}

export interface FabModuleSummary extends FabModuleMeta {
  totalHours: number;
  moduleYieldPct: number;
  metrologyGates: number;
}

export interface CrossSectionState {
  sapphirePrepared: number; // 0..1
  nbGroundThicknessNm: number; // 0..200
  isolationTrenchDepth: number; // 0..1
  squidBusProgress: number; // 0..1
  holonomyRingProgress: number; // 0..1
  jjBridgeProgress: number; // 0..1
  activeEblBeam: boolean;
  airbridgeProgress: number; // 0..1
  siInterposerProgress: number; // 0..1
  tsvFillProgress: number; // 0..1
  cryoCmosLayerCount: number; // 0..8 BEOL layers
  indiumBumpHeightUm: number; // 0..7
  flipChipBonded: number; // 0..1 (0 = separated, 1 = bonded)
  copperCavityProgress: number; // 0..1
  cryoFlexProgress: number; // 0..1
  thermalStageK: number; // 300 down to 0.015
  rfCalibrationActive: boolean;
  qecLoopActive: boolean;
}

export interface WaferDieCell {
  id: string;
  row: number;
  col: number;
  xNorm: number;
  yNorm: number;
  isWitness: boolean;
  rnDeviationPct: number;
  predictedT2Us: number;
  status: 'pass' | 'marginal' | 'defect' | 'pending';
}

export interface FabStepTelemetry {
  step: FabStep;
  module: FabModuleMeta;
  percentComplete: number;
  cumulativeHours: number;
  cumulativeYieldPct: number;
  totalHoursAll: number;
  finalProjectedYieldPct: number;
  metrologyCompleted: number;
  totalMetrologyGates: number;
  crossSection: CrossSectionState;
  subsystemProgress: {
    reg7a5b: number;
    bus3x2: number;
    holPole: number;
    rg100: number;
    cryoAi: number;
    pkg60: number;
  };
}

interface SubSequenceTemplate {
  operationType: FabOperationType;
  action: string;
  tool: string;
  chamberEnv: string;
  temperatureK: number;
  pressureSpec: string;
  durationMin: number;
  stepYield: number;
  cdNm: number | null;
  specGate: string;
  targetLayer: string;
}

interface ModuleBlueprint {
  id: FabModuleId;
  name: string;
  shortName: string;
  waferTrack: WaferTrack;
  stepCount: number;
  equationStage: StageId | 'SYS';
  accentHex: string;
  deliverable: string;
  subBlocks: readonly {
    blockLabel: string;
    repeats: number;
    templates: readonly SubSequenceTemplate[];
  }[];
}

const MODULE_BLUEPRINTS: readonly ModuleBlueprint[] = [
  {
    id: 'M01',
    name: 'Substrate Qualification & UHV Surface Engineering',
    shortName: 'Substrate & Clean',
    waferTrack: 'QPU Sapphire',
    stepCount: 70,
    equationStage: 'T12',
    accentHex: '#475569',
    deliverable: 'Atomic-step C-plane sapphire & intrinsic Si wafers (Ra < 0.25 nm)',
    subBlocks: [
      {
        blockLabel: 'Incoming Wafer Metrology & Laser ID',
        repeats: 2,
        templates: [
          {
            operationType: 'Metrology',
            action: 'Four-point resistivity & thickness bow/warp mapping',
            tool: 'KLA Surfscan SP7 + Bow Mapper',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr N₂',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'ρ > 10 kΩ·cm; TTV < 1.5 μm',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Clean',
            action: 'Megasonic DI-H₂O particulate scrub & N₂ spin dry',
            tool: 'SCREEN FC-3100 Wet Bench',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.99995,
            cdNm: null,
            specGate: '< 5 particles ≥ 60 nm / wafer',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Clean',
            action: 'Piranha organic strip (3:1 H₂SO₄:H₂O₂) & QDR cascade',
            tool: 'SCREEN Acid Hood #2',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 393,
            pressureSpec: '760 Torr',
            durationMin: 22,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Contact angle < 4° hydrophilic',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Clean',
            action: 'SC-1 / SC-2 ionic metal removal & 5% BOE native oxide etch',
            tool: 'TEL Tactras Wet Cleaner',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 343,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Fe/Ni/Cu trace < 10⁹ atoms/cm²',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Metrology',
            action: 'Tapping-mode AFM atomic terrace roughness audit',
            tool: 'Bruker Dimension Icon AFM',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 25,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Surface Ra < 0.25 nm across 5×5 μm',
            targetLayer: 'Sapphire Carrier',
          },
        ],
      },
      {
        blockLabel: 'Zero-Layer Global Alignment Mark Lithography',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'HMDS vapor prime, SPR-220 resist spin & softbake',
            tool: 'TEL Lithius Coater Track',
            chamberEnv: 'ISO-4 Yellow Room',
            temperatureK: 383,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.9999,
            cdNm: 500,
            specGate: 'Resist uniformity ±1.2%',
            targetLayer: 'Global Alignment Marks',
          },
          {
            operationType: 'Lithography',
            action: '248 nm DUV alignment vernier & EBL fiducial exposure',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99985,
            cdNm: 250,
            specGate: 'Overlay mark contrast > 88%',
            targetLayer: 'Global Alignment Marks',
          },
          {
            operationType: 'Deposition',
            action: '10 nm Ti / 80 nm Au global EBL cross-mark evaporation',
            tool: 'Kurt Lesker PVD-75',
            chamberEnv: 'HV 2×10⁻⁷ Torr',
            temperatureK: 300,
            pressureSpec: '2e-7 Torr',
            durationMin: 35,
            stepYield: 0.99985,
            cdNm: 250,
            specGate: 'Film stress < 120 MPa tensile',
            targetLayer: 'Global Alignment Marks',
          },
          {
            operationType: 'Etch',
            action: 'Warm NMP ultrasonic lift-off & O₂ descum ash',
            tool: 'Matrix 106 Plasma Asher',
            chamberEnv: 'ISO-4 Etch Bay',
            temperatureK: 353,
            pressureSpec: '0.8 Torr O₂',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 250,
            specGate: 'Zero metal fencing under dark-field',
            targetLayer: 'Global Alignment Marks',
          },
          {
            operationType: 'Clean',
            action: 'UHV load-lock 400 °C thermal desorption & Ar soft-clean',
            tool: 'AJA Orion UHV Load-Lock',
            chamberEnv: 'UHV 5×10⁻¹⁰ Torr',
            temperatureK: 673,
            pressureSpec: '5e-10 Torr',
            durationMin: 45,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'H₂O/CO partial pressure < 10⁻¹⁰ Torr',
            targetLayer: 'Sapphire Carrier',
          },
        ],
      },
      {
        blockLabel: 'Sapphire Thermal Anneal & Surface Passivation',
        repeats: 6,
        templates: [
          {
            operationType: 'Oxidation',
            action: '1050 °C O₂ tube anneal for atomically flat sapphire terraces',
            tool: 'Thermco UHP Quartz Furnace',
            chamberEnv: 'UHP O₂ Furnace',
            temperatureK: 1323,
            pressureSpec: '760 Torr O₂',
            durationMin: 60,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Step height 0.21 nm mono-atomic',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Clean',
            action: 'HF vapor passivation pre-sputter transfer sequence',
            tool: 'SPTS Primaxx Vapor HF',
            chamberEnv: 'N₂ Glove Interface',
            temperatureK: 313,
            pressureSpec: '125 Torr',
            durationMin: 12,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Queue time to sputter < 15 min',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Metrology',
            action: 'Ellipsometry & XPS interface carbon/hydroxyl audit',
            tool: 'Woollam M-2000 + XPS',
            chamberEnv: 'UHV Metrology',
            temperatureK: 294,
            pressureSpec: '1e-9 Torr',
            durationMin: 20,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Surface carbon < 0.8 at.%',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Clean',
            action: 'Vacuum cassette transfer to UHV superconductor cluster',
            tool: 'Brooks Atmospheric-to-UHV Handler',
            chamberEnv: 'UHV Transfer Tunnel',
            temperatureK: 295,
            pressureSpec: '2e-9 Torr',
            durationMin: 8,
            stepYield: 0.99998,
            cdNm: null,
            specGate: 'Zero air break confirmed',
            targetLayer: 'Sapphire Carrier',
          },
          {
            operationType: 'Metrology',
            action: 'Pre-deposition RHEED crystallinity & flatness check',
            tool: 'Staib 20 kV RHEED Gun',
            chamberEnv: 'UHV Sputter Cluster',
            temperatureK: 295,
            pressureSpec: '3e-10 Torr',
            durationMin: 10,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Sharp Kikuchi streaks verified',
            targetLayer: 'Sapphire Carrier',
          },
        ],
      },
    ],
  },
  {
    id: 'M02',
    name: 'Base Superconductor & 7Q ⊕ 5Q Register Lithography',
    shortName: 'Nb Base & 7Q⊕5Q',
    waferTrack: 'QPU Sapphire',
    stepCount: 90,
    equationStage: 'T12',
    accentHex: '#0f172a',
    deliverable: '200 nm Nb/Ta ground plane, 7Q⊕5Q X-mon banks & -70 dB isolation trench',
    subBlocks: [
      {
        blockLabel: '200 nm High-RRR Niobium / Tantalum Sputter Stack',
        repeats: 6,
        templates: [
          {
            operationType: 'Deposition',
            action: 'Pre-sputter Nb/Ta target conditioning behind UHV shutter',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV 8×10⁻¹⁰ Torr',
            temperatureK: 300,
            pressureSpec: '2.5 mTorr Ar',
            durationMin: 15,
            stepYield: 0.99995,
            cdNm: null,
            specGate: '99.999% target purity; base P < 10⁻⁹ Torr',
            targetLayer: 'Nb Ground Plane',
          },
          {
            operationType: 'Deposition',
            action: 'DC magnetron sputter epitaxial α-Ta / Nb superconductor sub-layer',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV Sputter Chamber',
            temperatureK: 773,
            pressureSpec: '3.0 mTorr Ar',
            durationMin: 24,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'Thickness 200 ± 4 nm; RRR > 6.5',
            targetLayer: 'Nb Ground Plane',
          },
          {
            operationType: 'Metrology',
            action: 'XRD α-phase crystallinity & 4-point sheet resistance map',
            tool: 'Rigaku SmartLab XRD',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: '100% bcc α-phase; Tc ≥ 9.1 K (Nb)',
            targetLayer: 'Nb Ground Plane',
          },
          {
            operationType: 'Clean',
            action: 'Post-sputter N₂ cool-down & particulate laser scatter scan',
            tool: 'KLA Surfscan SP7',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 10,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Zero pinholes across 18×18 mm die',
            targetLayer: 'Nb Ground Plane',
          },
          {
            operationType: 'Metrology',
            action: 'Witness strip stress interferometry & film reflectance check',
            tool: 'Toho FLX-2320S Stress Gauge',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Compressive stress < 80 MPa',
            targetLayer: 'Nb Ground Plane',
          },
        ],
      },
      {
        blockLabel: 'REG-7A & REG-5B X-Mon Capacitor & CPW Litho/Etch',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'BARC bottom antireflective coat + UV-210 DUV resist spin',
            tool: 'TEL Lithius Track #1',
            chamberEnv: 'ISO-4 Yellow Room',
            temperatureK: 403,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.9999,
            cdNm: 350,
            specGate: 'Thickness 420 ± 5 nm',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Lithography',
            action: '248 nm DUV reticle exposure: 7Q + 5Q cross capacitors & 60 RF pads',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99975,
            cdNm: 350,
            specGate: 'Overlay ≤ 25 nm; CD 3σ ≤ 35 nm',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Etch',
            action: 'Cl₂/BCl₃/Ar anisotropic ICP-RIE Nb etch with optical endpoint',
            tool: 'Plasma-Therm Versaline ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 288,
            pressureSpec: '8 mTorr Cl₂/BCl₃',
            durationMin: 18,
            stepYield: 0.9997,
            cdNm: 350,
            specGate: 'Sidewall angle 87° ± 2°; over-etch 40 nm',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Clean',
            action: 'In-situ CF₄/O₂ fluorine passivation & solvent resist strip',
            tool: 'Plasma-Therm + Wet Strip',
            chamberEnv: 'ISO-4 Etch Bay',
            temperatureK: 333,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Zero chlorine corrosion spots',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Metrology',
            action: 'CD-SEM inspection of X-mon gap widths & 50 Ω CPW impedance',
            tool: 'Hitachi CG6300 CD-SEM',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '1e-6 Torr',
            durationMin: 22,
            stepYield: 0.9999,
            cdNm: 350,
            specGate: 'CPW gap 6.00 ± 0.04 μm; Z₀ = 50.0 ± 0.4 Ω',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
        ],
      },
      {
        blockLabel: 'Deep Substrate Isolation Trench (T=12 ZZ ≤ -70 dB)',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Thick AZ-4620 trench mask spin & hard-contact alignment',
            tool: 'SUSS MA8 / DUV Track',
            chamberEnv: 'ISO-4 Yellow Room',
            temperatureK: 373,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99985,
            cdNm: 1000,
            specGate: 'Mask protects Nb edges with 2 μm pullback',
            targetLayer: 'Nb Isolation Trench',
          },
          {
            operationType: 'Etch',
            action: 'Deep SF₆/Ar sapphire/substrate trench recess between Bank A & B',
            tool: 'Oxford Plasmalab 100 ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 293,
            pressureSpec: '5 mTorr SF₆/Ar',
            durationMin: 28,
            stepYield: 0.99975,
            cdNm: 1000,
            specGate: 'Trench depth 1.8 ± 0.1 μm; ZZ sim ≤ -71 dB',
            targetLayer: 'Nb Isolation Trench',
          },
          {
            operationType: 'Clean',
            action: 'HF/HCl dielectric sidewall cleanup to remove etch redeposition',
            tool: 'SCREEN Wet Bench #3',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Resonator witness Qi > 1.5×10⁶',
            targetLayer: 'Nb Isolation Trench',
          },
          {
            operationType: 'Metrology',
            action: 'White-light interferometry trench depth & sidewall profile',
            tool: 'Zygo NewView 9000',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99995,
            cdNm: 1000,
            specGate: 'Depth uniformity ±3% across die',
            targetLayer: 'Nb Isolation Trench',
          },
          {
            operationType: 'Metrology',
            action: 'Automated optical defect inspection across all 12 register cells',
            tool: 'KLA 2955 Broadband Inspector',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 350,
            specGate: 'Zero shorts or opens on 7Q⊕5Q banks',
            targetLayer: 'Nb Isolation Trench',
          },
        ],
      },
    ],
  },
  {
    id: 'M03',
    name: '3×2 SQUID Tunable-Coupler & Holonomy Ring Patterning',
    shortName: '3×2 Bus & Holonomy',
    waferTrack: 'QPU Sapphire',
    stepCount: 95,
    equationStage: 'T13',
    accentHex: '#2563eb',
    deliverable: '3×2 SQUID coupler pads, Z-flux lines, Purcell filters & C_pole ring',
    subBlocks: [
      {
        blockLabel: 'BUS-3X2 Tunable-Coupler Capacitive Network',
        repeats: 7,
        templates: [
          {
            operationType: 'Lithography',
            action: 'DUV resist coat & alignment to 7Q⊕5Q base Nb verniers',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.99985,
            cdNm: 220,
            specGate: 'Overlay ≤ 20 nm to M02 layer',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Etch',
            action: 'Precision BCl₃/Cl₂ trim etch of interdigitated coupler fingers',
            tool: 'Plasma-Therm Versaline ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 288,
            pressureSpec: '6 mTorr',
            durationMin: 16,
            stepYield: 0.99975,
            cdNm: 220,
            specGate: 'Coupling capacitance C_12 = 4.2 ± 0.1 fF',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Deposition',
            action: 'Conformal 15 nm ALD Al₂O₃ protective dielectric spacer',
            tool: 'Beneq TFS-200 ALD',
            chamberEnv: 'ISO-4 ALD Cluster',
            temperatureK: 473,
            pressureSpec: '1.2 Torr',
            durationMin: 32,
            stepYield: 0.9999,
            cdNm: 220,
            specGate: 'Breakdown field > 7 MV/cm; pinholes = 0',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Clean',
            action: 'Solvent strip & IPA vapor dry with zero-stiction ramp',
            tool: 'Tousimis Vapor Dryer',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 353,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero resist scum in 220 nm slots',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Metrology',
            action: 'CD-SEM & capacitive witness test of 3×2 bus matrix symmetry',
            tool: 'Hitachi CG6300 CD-SEM',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '1e-6 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 220,
            specGate: 'g_eff span verified 0–42 MHz',
            targetLayer: 'BUS-3X2 Couplers',
          },
        ],
      },
      {
        blockLabel: 'HOL-POLE Central Berry Flux-Pole Ring & Z-Bias Loops',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'High-NA DUV patterning of central C_pole flux-bias loop & return trace',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: 180,
            specGate: 'Loop area symmetry ±0.15% (Δγ < 0.005 rad)',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Deposition',
            action: '150 nm Nb flux-line overlay deposition after Ar ion-mill clean',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV 5×10⁻¹⁰ Torr',
            temperatureK: 310,
            pressureSpec: '2.8 mTorr Ar',
            durationMin: 26,
            stepYield: 0.99985,
            cdNm: 180,
            specGate: 'Contact resistance < 1 mΩ at 4 K',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Etch',
            action: 'Inductive shunt meander etch for balanced mutual inductance M_z',
            tool: 'Plasma-Therm Versaline ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 288,
            pressureSpec: '6 mTorr',
            durationMin: 15,
            stepYield: 0.9998,
            cdNm: 180,
            specGate: 'Mutual inductance M = 1.85 ± 0.03 pH',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Clean',
            action: 'Downstream O₂/N₂ plasma strip & DI megasonic rinse',
            tool: 'YES-G1000 Plasma Strip',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 343,
            pressureSpec: '0.6 Torr',
            durationMin: 14,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero residue around degeneracy pole',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Metrology',
            action: 'Laser profilometry & witness mutual-inductance probe verification',
            tool: 'Cascade Microtech RF Prober',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: 180,
            specGate: 'Flux crosstalk < 0.4% to adjacent qubits',
            targetLayer: 'HOL-POLE Flux Ring',
          },
        ],
      },
      {
        blockLabel: 'Multiplexed λ/4 Readout Resonators & Purcell Filters',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Expose 6-band multiplexed λ/4 CPW resonators (6.4–7.4 GHz)',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99985,
            cdNm: 250,
            specGate: 'Frequency spacing 120 ± 3 MHz',
            targetLayer: 'Readout & Purcell Filters',
          },
          {
            operationType: 'Etch',
            action: 'Anisotropic Nb etch of bandpass Purcell filter bus & couplers',
            tool: 'Plasma-Therm Versaline ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 288,
            pressureSpec: '7 mTorr',
            durationMin: 17,
            stepYield: 0.9998,
            cdNm: 250,
            specGate: 'κ_ext / 2π = 6.5 ± 0.4 MHz',
            targetLayer: 'Readout & Purcell Filters',
          },
          {
            operationType: 'Clean',
            action: 'Controlled BOE 10 s native oxide recess for high-Q resonator edges',
            tool: 'SCREEN Wet Bench #3',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 10,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Nb₂O₅ amorphous layer < 1.5 nm',
            targetLayer: 'Readout & Purcell Filters',
          },
          {
            operationType: 'Metrology',
            action: 'Automated optical linewidth & meander length verification',
            tool: 'KLA 2955 Broadband Inspector',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99995,
            cdNm: 250,
            specGate: 'Length error < 0.08% across 60 feeds',
            targetLayer: 'Readout & Purcell Filters',
          },
          {
            operationType: 'Metrology',
            action: 'Room-temp VNA S21 passband continuity audit on witness bar',
            tool: 'Keysight PNA-X 26.5 GHz',
            chamberEnv: 'RF Probe Station',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Feedline insertion loss < 0.3 dB/cm',
            targetLayer: 'Readout & Purcell Filters',
          },
        ],
      },
    ],
  },
  {
    id: 'M04',
    name: '100 keV E-Beam Lithography & Al/AlOₓ/Al Josephson Junctions',
    shortName: 'EBL & Josephson JJ',
    waferTrack: 'QPU Sapphire',
    stepCount: 105,
    equationStage: 'T15',
    accentHex: '#d97706',
    deliverable: '120×120 nm Al/AlOₓ/Al junctions (±2.5% Rn uniformity) + laser trim',
    subBlocks: [
      {
        blockLabel: 'MMA/PMMA Bilayer Resist & 100 keV Proximity-Corrected EBL',
        repeats: 7,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Spin MMA(8.5)MAA EL11 undercut copolymer & 180 °C bake',
            tool: 'CEE Apogee Precision Spinner',
            chamberEnv: 'ISO-4 EBL Prep',
            temperatureK: 453,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: 'Bottom resist 500 ± 8 nm',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Lithography',
            action: 'Spin 950K PMMA A4 imaging layer + Espacer anti-charging coat',
            tool: 'CEE Apogee Precision Spinner',
            chamberEnv: 'ISO-4 EBL Prep',
            temperatureK: 453,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: 'Top imaging layer 210 ± 4 nm',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Lithography',
            action: '100 keV Gaussian EBL write of Dolan/Manhattan JJ fingers (12Q + 9 SQUIDs)',
            tool: 'Raith EBPG5200 100 keV EBL',
            chamberEnv: 'HV 10⁻⁷ Torr Column',
            temperatureK: 294,
            pressureSpec: '1e-7 Torr',
            durationMin: 42,
            stepYield: 0.9996,
            cdNm: 120,
            specGate: 'Bridge CD 120 ± 4 nm; stitch error < 8 nm',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Clean',
            action: 'Cold (-5 °C) 3:1 IPA:H₂O high-contrast ultrasonic development',
            tool: 'Temperature-Controlled Dev Bath',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 268,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.9998,
            cdNm: 120,
            specGate: 'Clean 380 nm undercut without bridge sag',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Clean',
            action: 'Gentle 15 W downstream O₂ descum to remove PMMA footing',
            tool: 'Samco UV-1 / Asher',
            chamberEnv: 'ISO-4 EBL Prep',
            temperatureK: 300,
            pressureSpec: '0.3 Torr O₂',
            durationMin: 8,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: 'Zero organic residue on sapphire interface',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
        ],
      },
      {
        blockLabel: 'UHV Double-Angle Shadow Evaporation & Dry O₂ Oxidation',
        repeats: 7,
        templates: [
          {
            operationType: 'Clean',
            action: 'In-situ 300 eV Ar ion-mill bandage clean on Nb contact pads',
            tool: 'Plassys MEB550S UHV Evap',
            chamberEnv: 'UHV 4×10⁻¹⁰ Torr',
            temperatureK: 295,
            pressureSpec: '2e-4 Torr Ar',
            durationMin: 10,
            stepYield: 0.99985,
            cdNm: 120,
            specGate: 'Removes 6 nm NbOₓ for superconducting contact',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Deposition',
            action: '+28° e-beam evaporation of 25 nm 5N bottom Al electrode',
            tool: 'Plassys MEB550S UHV Evap',
            chamberEnv: 'UHV 2×10⁻¹⁰ Torr',
            temperatureK: 295,
            pressureSpec: '2e-10 Torr',
            durationMin: 14,
            stepYield: 0.9997,
            cdNm: 120,
            specGate: 'Rate 0.50 ± 0.02 nm/s; grain size > 35 nm',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Oxidation',
            action: 'Controlled static 1.2 mbar ultra-pure O₂ barrier growth (14 min)',
            tool: 'Plassys Oxidation Chamber',
            chamberEnv: 'UHV Static O₂',
            temperatureK: 295,
            pressureSpec: '1.200 mbar O₂',
            durationMin: 16,
            stepYield: 0.99955,
            cdNm: 120,
            specGate: 'AlOₓ tunnel barrier 1.50 ± 0.04 nm; Jc = 1.4 μA/μm²',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Deposition',
            action: '-28° counter-electrode 45 nm Al evaporation + Al bandage patch',
            tool: 'Plassys MEB550S UHV Evap',
            chamberEnv: 'UHV 3×10⁻¹⁰ Torr',
            temperatureK: 295,
            pressureSpec: '3e-10 Torr',
            durationMin: 18,
            stepYield: 0.9997,
            cdNm: 120,
            specGate: 'Overlap area 120×120 nm ± 3%',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Oxidation',
            action: 'In-situ 10 mbar O₂ capping passivation prior to chamber vent',
            tool: 'Plassys Load-Lock',
            chamberEnv: 'Controlled O₂',
            temperatureK: 295,
            pressureSpec: '10 mbar O₂',
            durationMin: 10,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: 'Stabilizes top Al₂O₃ against atmospheric aging',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
        ],
      },
      {
        blockLabel: 'Lift-Off, 4-Point Rn Screening & Laser Frequency Trimming',
        repeats: 7,
        templates: [
          {
            operationType: 'Clean',
            action: '80 °C Remover PG / NMP lift-off & gentle IPA vortex rinse',
            tool: 'ISO-4 Lift-Off Solvent Bath',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 353,
            pressureSpec: '760 Torr',
            durationMin: 35,
            stepYield: 0.9998,
            cdNm: 120,
            specGate: '100% clean bridge release; zero Al ears',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Metrology',
            action: 'Low-voltage FE-SEM junction area measurement on witness coupons',
            tool: 'Zeiss GeminiSEM 500',
            chamberEnv: 'HV Metrology',
            temperatureK: 294,
            pressureSpec: '5e-7 Torr',
            durationMin: 22,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: 'Area CV < 2.2% wafer-wide',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Metrology',
            action: 'Automated 4-point room-temp Rn probe across 12 register & 9 SQUID JJs',
            tool: 'FormFactor CM300xi Auto-Prober',
            chamberEnv: 'ESD-Safe Probe Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 28,
            stepYield: 0.99975,
            cdNm: 120,
            specGate: 'Ambegaokar-Baratoff Rn within ±2.5% of target',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Oxidation',
            action: 'LASIQ localized 532 nm laser anneal trimming for frequency collision removal',
            tool: 'Laser-Anneal Junction Trimmer',
            chamberEnv: 'ISO-4 Optical Stage',
            temperatureK: 294,
            pressureSpec: '760 Torr N₂',
            durationMin: 24,
            stepYield: 0.99985,
            cdNm: 120,
            specGate: 'Predicted f_01 accuracy ±12 MHz (4.8–5.6 GHz)',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
          {
            operationType: 'Metrology',
            action: 'Post-trim Rn verification & ESD diode continuity logging',
            tool: 'FormFactor CM300xi Auto-Prober',
            chamberEnv: 'ESD-Safe Probe Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 120,
            specGate: '100% collision-free Bank A/B & 3×2 spectrum',
            targetLayer: 'Al/AlOₓ/Al Josephson JJ',
          },
        ],
      },
    ],
  },
  {
    id: 'M05',
    name: 'Superconducting Airbridges & Surface TLS Passivation',
    shortName: 'Airbridges & TLS',
    waferTrack: 'QPU Sapphire',
    stepCount: 80,
    equationStage: 'T15',
    accentHex: '#0284c7',
    deliverable: 'Al/Nb CPW ground airbridges suppressing slotline modes < 9 GHz',
    subBlocks: [
      {
        blockLabel: 'Grayscale Reflow Arch Scaffold Lithography',
        repeats: 6,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Spin 3.2 μm PMGI/AZ-1518 sacrificial bridge scaffold resist',
            tool: 'TEL Lithius Track #2',
            chamberEnv: 'ISO-4 Yellow Room',
            temperatureK: 373,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.9999,
            cdNm: 1200,
            specGate: 'Arch height 3.0 ± 0.15 μm',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Lithography',
            action: 'Expose airbridge landing pads spanning 60 RF CPW & flux crossings',
            tool: 'Heidelberg MLA150 Direct-Write',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 22,
            stepYield: 0.99985,
            cdNm: 1200,
            specGate: 'Overlay ≤ 250 nm to CPW ground edges',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Oxidation',
            action: '140 °C controlled thermal reflow shaping smooth parabolic arches',
            tool: 'Precision Hotplate Oven',
            chamberEnv: 'ISO-4 Yellow Room',
            temperatureK: 413,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: 1200,
            specGate: 'Arch tangent slope < 42° for continuous metal',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Clean',
            action: 'Ar ion-mill landing-pad oxide strip inside UHV load-lock',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV 5×10⁻¹⁰ Torr',
            temperatureK: 295,
            pressureSpec: '3e-4 Torr Ar',
            durationMin: 12,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero resistive barrier at bridge anchors',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Deposition',
            action: '320 nm thick Al/Nb superconducting airbridge span deposition',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV Sputter Chamber',
            temperatureK: 300,
            pressureSpec: '3.0 mTorr Ar',
            durationMin: 24,
            stepYield: 0.9998,
            cdNm: 1200,
            specGate: 'Bridge span continuity 100%; thickness 320 nm',
            targetLayer: 'CPW Airbridges',
          },
        ],
      },
      {
        blockLabel: 'Bridge Patterning, Dry Release & Post-Fab TLS Cleanup',
        repeats: 10,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Second-layer bridge protection mask spin & align',
            tool: 'Heidelberg MLA150 Direct-Write',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: 1500,
            specGate: 'Covers all 240 CPW ground-stitch bridges',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Etch',
            action: 'Selective wet/dry Al field etch leaving arched bridges intact',
            tool: 'Plasma-Therm ICP / Selective Bath',
            chamberEnv: 'ISO-4 Etch Bay',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99985,
            cdNm: 1500,
            specGate: 'Zero undercut of Nb resonator edges',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Clean',
            action: 'Critical-point CO₂ dry release of sacrificial bridge scaffold',
            tool: 'Tousimis Autosamdri-931 CPD',
            chamberEnv: 'Supercritical CO₂',
            temperatureK: 308,
            pressureSpec: '1250 psi CO₂',
            durationMin: 26,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'Zero collapsed airbridges across 18×18 mm die',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Clean',
            action: 'Self-limiting HF-vapor surface oxide thinning for TLS reduction',
            tool: 'SPTS Primaxx Vapor HF',
            chamberEnv: 'Controlled N₂',
            temperatureK: 308,
            pressureSpec: '100 Torr',
            durationMin: 12,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Preserves Al/AlOₓ JJ while cleaning Nb surface',
            targetLayer: 'CPW Airbridges',
          },
          {
            operationType: 'Metrology',
            action: '3D confocal & tilted-SEM airbridge clearance & slotline audit',
            tool: 'Keyence VK-X3000 + SEM',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 1500,
            specGate: 'Bridge air-gap 2.8 ± 0.2 μm; zero slot modes < 9 GHz',
            targetLayer: 'CPW Airbridges',
          },
        ],
      },
    ],
  },
  {
    id: 'M06',
    name: 'Intrinsic Si Interposer & Nb-Lined TSV Fabrication',
    shortName: 'Si Interposer & TSV',
    waferTrack: 'Si Interposer',
    stepCount: 95,
    equationStage: 'T16',
    accentHex: '#0891b2',
    deliverable: '10×10 nested stabilizer interposer, 40 μm Nb TSVs & 60 RF launches',
    subBlocks: [
      {
        blockLabel: 'Bosch DRIE 40 μm Through-Silicon Vias (TSVs)',
        repeats: 7,
        templates: [
          {
            operationType: 'Lithography',
            action: 'Thick 8 μm AZ-9260 TSV hardmask coat & 10×10 plaquette grid align',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.9999,
            cdNm: 4000,
            specGate: 'Via array pitch 120 ± 0.5 μm',
            targetLayer: 'Si Interposer TSVs',
          },
          {
            operationType: 'Etch',
            action: 'Bosch cyclic SF₆/C₄F₈ DRIE deep silicon via etch (300 μm depth)',
            tool: 'SPTS Rapier-S DRIE',
            chamberEnv: 'ISO-4 Deep Etch',
            temperatureK: 278,
            pressureSpec: '35 mTorr SF₆/C₄F₈',
            durationMin: 48,
            stepYield: 0.99975,
            cdNm: 4000,
            specGate: 'Aspect ratio 7.5:1; scallop < 80 nm',
            targetLayer: 'Si Interposer TSVs',
          },
          {
            operationType: 'Clean',
            action: 'O₂ polymer descum + wet EKC-265 sidewall smoothing',
            tool: 'SCREEN Wet Bench #4',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 338,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero fluorocarbon residue inside vias',
            targetLayer: 'Si Interposer TSVs',
          },
          {
            operationType: 'Deposition',
            action: '35 nm conformal ALD Al₂O₃ + 250 nm ALD/CVD superconducting Nb liner',
            tool: 'Veeco Fiji ALD + CVD Nb',
            chamberEnv: 'ISO-4 ALD Cluster',
            temperatureK: 573,
            pressureSpec: '0.5 Torr',
            durationMin: 55,
            stepYield: 0.9998,
            cdNm: 4000,
            specGate: 'Step coverage > 85% at via bottom; Tc > 8.6 K',
            targetLayer: 'Si Interposer TSVs',
          },
          {
            operationType: 'Metrology',
            action: 'IR through-wafer microscopy & cross-section witness TSV continuity',
            tool: 'Confocal IR Microscope',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 4000,
            specGate: 'TSV resistance < 0.5 Ω at 4 K; 100% open-free',
            targetLayer: 'Si Interposer TSVs',
          },
        ],
      },
      {
        blockLabel: '10×10 Nested Stabilizer Plaquette Routing (RG-100)',
        repeats: 6,
        templates: [
          {
            operationType: 'Deposition',
            action: 'Sputter 250 nm Nb front-side stabilizer routing & ground shield',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV Sputter Chamber',
            temperatureK: 300,
            pressureSpec: '3.0 mTorr Ar',
            durationMin: 22,
            stepYield: 0.99985,
            cdNm: 500,
            specGate: 'Uniformity ±2% across 150 mm Si wafer',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'Lithography',
            action: 'DUV pattern 10×10 nested plaquette bus & 60 perimeter RF fanout traces',
            tool: 'ASML PAS 5500/850 DUV',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99985,
            cdNm: 450,
            specGate: 'Differential skew < 1.2 ps across 60 channels',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'Etch',
            action: 'Cl₂/BCl₃ ICP-RIE pattern of interposer CPWs & mode-suppressing ground',
            tool: 'Plasma-Therm Versaline ICP',
            chamberEnv: 'ISO-4 Dry Etch',
            temperatureK: 288,
            pressureSpec: '8 mTorr',
            durationMin: 18,
            stepYield: 0.9998,
            cdNm: 450,
            specGate: '50 Ω impedance ±1%; box modes > 14 GHz',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Temporary glass carrier bond, backside grind to 300 μm & CMP reveal',
            tool: 'DISCO DGP8761 + Applied Mirra CMP',
            chamberEnv: 'ISO-5 Back-End Bay',
            temperatureK: 310,
            pressureSpec: '760 Torr',
            durationMin: 40,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'TSV tips exposed cleanly; TTV < 2 μm',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'Metrology',
            action: 'Backside 60-pad RF TDR impedance & flying-probe continuity test',
            tool: 'Keysight TDR + Flying Prober',
            chamberEnv: 'RF Probe Station',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 24,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'All 60 RF launches 50 ± 1.5 Ω; zero shorts',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
        ],
      },
      {
        blockLabel: 'Backside Redistribution Layer & Cryo-Ground Ring',
        repeats: 6,
        templates: [
          {
            operationType: 'Deposition',
            action: 'Backside 300 nm Nb/Ti/Au ground plane & 60 perimeter wirebond pads',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV Sputter Chamber',
            temperatureK: 300,
            pressureSpec: '2.5 mTorr Ar',
            durationMin: 24,
            stepYield: 0.99985,
            cdNm: 1000,
            specGate: 'Au pad finish 80 nm wirebond-ready',
            targetLayer: '60-Pad RF Perimeter',
          },
          {
            operationType: 'Lithography',
            action: 'Back-to-front IR aligned patterning of 60 SMPM RF launch pads',
            tool: 'EVG 6200 NT IR Aligner',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: 1000,
            specGate: 'Back-to-front registration ≤ 0.8 μm',
            targetLayer: '60-Pad RF Perimeter',
          },
          {
            operationType: 'Etch',
            action: 'Selective RDL etch & carrier debond in warm solvent bath',
            tool: 'EVG 805 Debonder',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 353,
            pressureSpec: '760 Torr',
            durationMin: 25,
            stepYield: 0.99985,
            cdNm: 1000,
            specGate: 'Zero wafer micro-cracks after release',
            targetLayer: '60-Pad RF Perimeter',
          },
          {
            operationType: 'Clean',
            action: 'Final ultrasonic IPA/DI interposer clean & N₂ dry',
            tool: 'SCREEN Wet Bench #4',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Zero organic residue prior to UBM',
            targetLayer: '60-Pad RF Perimeter',
          },
          {
            operationType: 'Metrology',
            action: '3D white-light coplanarity scan of 18×18 mm interposer die sites',
            tool: 'Zygo NewView 9000',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Die bow < 0.4 μm across 18 mm span',
            targetLayer: '60-Pad RF Perimeter',
          },
        ],
      },
    ],
  },
  {
    id: 'M07',
    name: '28 nm FD-SOI 4 K Cryo-CMOS AI Accelerator Flow',
    shortName: '28nm Cryo-AI ASIC',
    waferTrack: '4K Cryo-AI CMOS',
    stepCount: 150,
    equationStage: 'SYS',
    accentHex: '#4f46e5',
    deliverable: '4 K 28 nm FD-SOI INT4 neural QEC decoder & holonomic pulse sequencer',
    subBlocks: [
      {
        blockLabel: 'FEOL: UTBB-SOI STI, Cryo-Vt Back-Gate Wells & HKMG Gate Stack',
        repeats: 10,
        templates: [
          {
            operationType: 'Lithography',
            action: '193 nm ArF immersion lithography for UTBB-SOI active fins & STI',
            tool: 'ASML NXT:1980Di Immersion',
            chamberEnv: 'ISO-3 CMOS Litho',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.99985,
            cdNm: 28,
            specGate: 'CD 28.0 ± 1.2 nm; overlay ≤ 4 nm',
            targetLayer: '28nm FD-SOI FEOL',
          },
          {
            operationType: 'Etch',
            action: 'Shallow trench isolation etch, HDP-SiO₂ fill & STI CMP planarization',
            tool: 'Lam Kiyo + Applied Reflexion',
            chamberEnv: 'ISO-3 CMOS Etch/CMP',
            temperatureK: 310,
            pressureSpec: '12 mTorr',
            durationMin: 26,
            stepYield: 0.99985,
            cdNm: 28,
            specGate: '7 nm UTBB channel thickness ±0.4 nm',
            targetLayer: '28nm FD-SOI FEOL',
          },
          {
            operationType: 'Oxidation',
            action: 'Back-gate ground-plane implant (B/P) & millisecond laser RTA for 4 K Vt',
            tool: 'Applied VIISta + Laser Anneal',
            chamberEnv: 'ISO-3 Implant/RTA',
            temperatureK: 1273,
            pressureSpec: '1e-6 Torr',
            durationMin: 20,
            stepYield: 0.99985,
            cdNm: 28,
            specGate: '4 K threshold tunable 0.18–0.32 V via FBB',
            targetLayer: '28nm FD-SOI FEOL',
          },
          {
            operationType: 'Deposition',
            action: 'ALD HfO₂ high-k dielectric + TiN/W metal gate & SiN spacer stack',
            tool: 'ASM Pulsar ALD + Lam Etch',
            chamberEnv: 'ISO-3 Gate Cluster',
            temperatureK: 593,
            pressureSpec: '1.0 Torr',
            durationMin: 28,
            stepYield: 0.9998,
            cdNm: 28,
            specGate: 'EOT = 1.15 nm; zero gate-leakage spikes at 4 K',
            targetLayer: '28nm FD-SOI FEOL',
          },
          {
            operationType: 'Metrology',
            action: 'Inline OCD scatterometry & NiPtSi silicide sheet-R audit',
            tool: 'KLA SpectraFilm F1 OCD',
            chamberEnv: 'ISO-3 Metrology',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99995,
            cdNm: 28,
            specGate: '64-MAC systolic transistor matching < 1.8%',
            targetLayer: '28nm FD-SOI FEOL',
          },
        ],
      },
      {
        blockLabel: 'BEOL M1–M8 Copper Dual-Damascene (Systolic AI & SRAM Fabric)',
        repeats: 16,
        templates: [
          {
            operationType: 'Deposition',
            action: 'PECVD ultra-low-k SiCOH ILD dielectric & SiCN etch-stop deposition',
            tool: 'Applied Producer GT PECVD',
            chamberEnv: 'ISO-3 BEOL Cluster',
            temperatureK: 623,
            pressureSpec: '4.5 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: 45,
            specGate: 'Dielectric k = 2.55 ± 0.05',
            targetLayer: 'Cryo-AI BEOL M1–M8',
          },
          {
            operationType: 'Lithography',
            action: '193 nm immersion dual-damascene trench & via patterning (MAC/SRAM)',
            tool: 'ASML NXT:1980Di Immersion',
            chamberEnv: 'ISO-3 CMOS Litho',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 14,
            stepYield: 0.99985,
            cdNm: 45,
            specGate: 'Via-to-trench overlay ≤ 5 nm',
            targetLayer: 'Cryo-AI BEOL M1–M8',
          },
          {
            operationType: 'Etch',
            action: 'Fluorocarbon low-k trench/via RIE + wet post-etch polymer clean',
            tool: 'Lam Flex + Wet Strip',
            chamberEnv: 'ISO-3 CMOS Etch',
            temperatureK: 293,
            pressureSpec: '20 mTorr C₄F₈/Ar',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: 45,
            specGate: 'Zero low-k sidewall plasma damage',
            targetLayer: 'Cryo-AI BEOL M1–M8',
          },
          {
            operationType: 'Deposition',
            action: 'PVD TaN/Ta barrier, Cu seed & void-free electrochemical Cu plating',
            tool: 'Lam Sabre 3D ECP',
            chamberEnv: 'ISO-3 Plating Bay',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 22,
            stepYield: 0.99985,
            cdNm: 45,
            specGate: 'Zero seam voids; Cu RRR > 12 at 4 K',
            targetLayer: 'Cryo-AI BEOL M1–M8',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Multi-platen Cu & barrier CMP planarization + post-CMP brush clean',
            tool: 'Applied Reflexion LK CMP',
            chamberEnv: 'ISO-3 CMP Bay',
            temperatureK: 300,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: 45,
            specGate: 'Dishing < 15 nm; zero shorting residuals',
            targetLayer: 'Cryo-AI BEOL M1–M8',
          },
        ],
      },
      {
        blockLabel: '4 K Cryo-Prober Screening of Neural QEC Decoder & Pulse Sequencer',
        repeats: 4,
        templates: [
          {
            operationType: 'Deposition',
            action: 'Passivation SiN/SiO₂ top coat & Al bondpad opening etch',
            tool: 'Applied PECVD + Lam Etch',
            chamberEnv: 'ISO-3 BEOL Cluster',
            temperatureK: 653,
            pressureSpec: '3.0 Torr',
            durationMin: 22,
            stepYield: 0.9999,
            cdNm: 500,
            specGate: 'Hermetic pad seal; pad contact < 50 mΩ',
            targetLayer: '4K Cryo-AI ASIC',
          },
          {
            operationType: 'Cryo & Test',
            action: '300 K wafer sort of 64-MAC INT4 systolic array & 512 KB SRAM',
            tool: 'Advantest V93000 SoC Tester',
            chamberEnv: 'Probe Test Floor',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 24,
            stepYield: 0.9996,
            cdNm: null,
            specGate: '100% MAC & SRAM BIST pass',
            targetLayer: '4K Cryo-AI ASIC',
          },
          {
            operationType: 'Cryo & Test',
            action: '4 K closed-cycle cryo-prober sweep of back-gate Vt & static leakage',
            tool: 'Lake Shore CRX-4K Cryo-Prober',
            chamberEnv: '4 K Vacuum Chamber',
            temperatureK: 4.0,
            pressureSpec: '1e-6 Torr',
            durationMin: 45,
            stepYield: 0.9995,
            cdNm: null,
            specGate: 'Active power ≤ 1.15 W @ 4 K; zero kink effect',
            targetLayer: '4K Cryo-AI ASIC',
          },
          {
            operationType: 'Cryo & Test',
            action: '4 K synthetic syndrome-stream latency benchmark (10×10 plaquette)',
            tool: 'Lake Shore CRX-4K + FPGA Gen',
            chamberEnv: '4 K Vacuum Chamber',
            temperatureK: 4.0,
            pressureSpec: '1e-6 Torr',
            durationMin: 35,
            stepYield: 0.9997,
            cdNm: null,
            specGate: 'Decoder latency < 420 ns (spec < 450 ns)',
            targetLayer: '4K Cryo-AI ASIC',
          },
          {
            operationType: 'Metrology',
            action: 'Known-Good-Die (KGD) wafer map binning & cryo-calibration EEPROM tag',
            tool: 'MES Wafer Binning Server',
            chamberEnv: 'Test Engineering',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'KGD lot serialized for 4 K stage pairing',
            targetLayer: '4K Cryo-AI ASIC',
          },
        ],
      },
    ],
  },
  {
    id: 'M08',
    name: 'Under-Bump Metallurgy & Indium Flip-Chip 3D Integration',
    shortName: 'Indium Flip-Chip',
    waferTrack: '3D Package & Cryo',
    stepCount: 80,
    equationStage: 'T16',
    accentHex: '#0d9488',
    deliverable: '10 μm-pitch superconducting In bump bonds (< 0.8 μm alignment)',
    subBlocks: [
      {
        blockLabel: 'Ti/Pt/Au Under-Bump Metallurgy & 7 μm Indium Pillar Plating',
        repeats: 8,
        templates: [
          {
            operationType: 'Deposition',
            action: 'Sputter 20 nm Ti / 50 nm Pt / 30 nm Au UBM diffusion barrier',
            tool: 'Evatec Clusterline 200 UHV',
            chamberEnv: 'UHV Sputter Chamber',
            temperatureK: 300,
            pressureSpec: '2.5 mTorr Ar',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: 10000,
            specGate: 'Prevents AuIn₂ brittle intermetallic growth',
            targetLayer: 'Indium Micro-Bumps',
          },
          {
            operationType: 'Lithography',
            action: '12 μm negative-tone NR9 bump-mold lithography (10 μm pitch)',
            tool: 'EVG 6200 NT Aligner',
            chamberEnv: 'ISO-4 Litho Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.99985,
            cdNm: 6000,
            specGate: 'Via opening 6.0 ± 0.2 μm across 1,400 bumps/die',
            targetLayer: 'Indium Micro-Bumps',
          },
          {
            operationType: 'Deposition',
            action: 'Sulfamate electroplating / thermal evap of 7.0 μm high-purity Indium',
            tool: 'Nexx Stratus In Plater / Evap',
            chamberEnv: 'ISO-4 Plating Bay',
            temperatureK: 298,
            pressureSpec: '760 Torr',
            durationMin: 34,
            stepYield: 0.99975,
            cdNm: 6000,
            specGate: 'Bump height 7.0 ± 0.35 μm; coplanarity < 0.5 μm',
            targetLayer: 'Indium Micro-Bumps',
          },
          {
            operationType: 'Clean',
            action: 'Resist mold strip & selective seed etch preserving Indium pillars',
            tool: 'ISO-4 Wet Bench #5',
            chamberEnv: 'ISO-4 Wet Deck',
            temperatureK: 313,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: 6000,
            specGate: 'Zero undercut; pristine pillar geometry',
            targetLayer: 'Indium Micro-Bumps',
          },
          {
            operationType: 'Metrology',
            action: '3D laser bump coplanarity & missing-bump automated inspection',
            tool: 'Camtek Eagle G5 3D AOI',
            chamberEnv: 'ISO-4 Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: 6000,
            specGate: '100% bump presence; max height Δ < 0.45 μm',
            targetLayer: 'Indium Micro-Bumps',
          },
        ],
      },
      {
        blockLabel: 'Formic-Acid Surface Activation & Sub-Micron Flip-Chip Bonding',
        repeats: 8,
        templates: [
          {
            operationType: 'Clean',
            action: 'Formic-acid vapor (HCOOH) in-situ reduction of native In₂O₃ skin',
            tool: 'SET FC150 Fluxless Chamber',
            chamberEnv: 'N₂/HCOOH Vapor',
            temperatureK: 393,
            pressureSpec: '50 Torr',
            durationMin: 12,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Fluxless oxide-free metallic In contact',
            targetLayer: '3D Flip-Chip Stack',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Dual-camera IR split-prism optical alignment of QPU over Si interposer',
            tool: 'SET FC150 Sub-Micron Bonder',
            chamberEnv: 'ISO-4 Bonding Cell',
            temperatureK: 294,
            pressureSpec: '760 Torr N₂',
            durationMin: 18,
            stepYield: 0.9998,
            cdNm: 800,
            specGate: 'XY registration ≤ 0.6 μm; tilt < 15 μrad',
            targetLayer: '3D Flip-Chip Stack',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Thermocompression bond (28 N force @ 85 °C, 90 s dwell) to 7 μm cavity',
            tool: 'SET FC150 Sub-Micron Bonder',
            chamberEnv: 'N₂ Shroud',
            temperatureK: 358,
            pressureSpec: '760 Torr N₂',
            durationMin: 15,
            stepYield: 0.99965,
            cdNm: 800,
            specGate: 'Final gap 7.0 ± 0.3 μm; preserves Al/AlOₓ JJ Rn',
            targetLayer: '3D Flip-Chip Stack',
          },
          {
            operationType: 'Metrology',
            action: '3D X-ray laminography tomography across all 1,400 In micro-bumps',
            tool: 'Nordson DAGE Quadra 7 X-Ray',
            chamberEnv: 'Metrology Bay',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 24,
            stepYield: 0.99985,
            cdNm: 800,
            specGate: '100% wet-bonded; zero bridges or voids',
            targetLayer: '3D Flip-Chip Stack',
          },
          {
            operationType: 'Metrology',
            action: 'Daisy-chain witness bump resistance & cryogenic thermal-shock coupon QC',
            tool: '4-Point Kelvin + LN₂ Dip',
            chamberEnv: '77 K Witness Test',
            temperatureK: 77,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero opens after 5× 300 K ↔ 77 K cycles',
            targetLayer: '3D Flip-Chip Stack',
          },
        ],
      },
    ],
  },
  {
    id: 'M09',
    name: 'Singulation, OFHC Copper Cavity & 60-Pad Wirebonding',
    shortName: 'Cavity & Wirebond',
    waferTrack: '3D Package & Cryo',
    stepCount: 70,
    equationStage: 'T16',
    accentHex: '#b45309',
    deliverable: '18×18 mm die mounted in gold-plated OFHC Cu cavity + Cryoperm shield',
    subBlocks: [
      {
        blockLabel: 'Stealth Dicing & Gold-Plated OFHC Copper Sample Cavity Mount',
        repeats: 7,
        templates: [
          {
            operationType: 'Clean',
            action: 'Protective photoresist coat & UV dicing-tape lamination',
            tool: 'Nitto Tape Mounter',
            chamberEnv: 'ISO-5 Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero debris ingress into 7 μm cavity',
            targetLayer: 'OFHC Copper Cavity',
          },
          {
            operationType: 'Etch',
            action: 'Stealth laser kerf + precision diamond blade singulation to 18×18 mm',
            tool: 'DISCO DFL7361 Laser Dicer',
            chamberEnv: 'ISO-5 Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 22,
            stepYield: 0.99975,
            cdNm: null,
            specGate: 'Edge chipping < 8 μm; die size 18.00 ± 0.02 mm',
            targetLayer: 'OFHC Copper Cavity',
          },
          {
            operationType: 'Clean',
            action: 'UV tape release, heated solvent resist strip & vacuum bakeout',
            tool: 'ISO-4 Packaging Wet Bench',
            chamberEnv: 'ISO-4 Packaging',
            temperatureK: 343,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Pristine Au wirebond pads',
            targetLayer: 'OFHC Copper Cavity',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Mount QPU stack onto non-magnetic Au-plated OFHC Cu cavity w/ GE varnish',
            tool: 'Precision Die Attach Jig',
            chamberEnv: 'ISO-5 Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Zero ferromagnetic fasteners; Cu RRR > 150',
            targetLayer: 'OFHC Copper Cavity',
          },
          {
            operationType: 'Metrology',
            action: 'Cavity lid resonance check & PCB Rogers RO4350B launch alignment',
            tool: 'Optical Comparator + VNA',
            chamberEnv: 'RF Packaging Lab',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Fundamental box mode > 11.5 GHz',
            targetLayer: 'OFHC Copper Cavity',
          },
        ],
      },
      {
        blockLabel: '60× 50 Ω Al-Si Wirebonding, IR Absorber & Magnetic Shielding',
        repeats: 7,
        templates: [
          {
            operationType: 'CMP & Bond',
            action: 'Ultrasonic wedge wirebond 60× 50 Ω RF launches (25 μm Al-1%Si)',
            tool: 'Hesse Bondjet BJ820 Wedge Bonder',
            chamberEnv: 'ESD-Safe Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 28,
            stepYield: 0.99975,
            cdNm: null,
            specGate: 'Loop length < 450 μm (L < 0.4 nH); 60/60 pads',
            targetLayer: '60× RF Wirebonds',
          },
          {
            operationType: 'CMP & Bond',
            action: 'High-density ground-stitch wirebonding around perimeter RF return ring',
            tool: 'Hesse Bondjet BJ820 Wedge Bonder',
            chamberEnv: 'ESD-Safe Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 24,
            stepYield: 0.99985,
            cdNm: null,
            specGate: '180 perimeter ground stitches; zero ground bounce',
            targetLayer: '60× RF Wirebonds',
          },
          {
            operationType: 'Metrology',
            action: 'Automated optical loop height & witness pull-test destruct audit',
            tool: 'Nordson DAGE 4000 Pull Tester',
            chamberEnv: 'Packaging QC Lab',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 16,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Pull strength > 6.5 gf; zero lifted heels',
            targetLayer: '60× RF Wirebonds',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Install Eccosorb CR-124 IR light-tight baffle & Indium gasket seal',
            tool: 'Cryo-Package Assembly Bench',
            chamberEnv: 'ISO-5 Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 18,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'IR stray photon attenuation > 90 dB',
            targetLayer: 'Cryoperm-10 Shield',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Enclose sample box in dual-layer Al + Cryoperm-10 magnetic shield',
            tool: 'Cryo-Package Assembly Bench',
            chamberEnv: 'ISO-5 Packaging',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Residual DC magnetic field < 0.5 mG inside cavity',
            targetLayer: 'Cryoperm-10 Shield',
          },
        ],
      },
    ],
  },
  {
    id: 'M10',
    name: 'Cryo-Harness Integration & Dilution Cryostat Cooldown',
    shortName: 'Cryostat & 15mK',
    waferTrack: '3D Package & Cryo',
    stepCount: 65,
    equationStage: 'SYS',
    accentHex: '#0369a1',
    deliverable: '60-line NbTi RF wiring, 4 K Cryo-AI stage & 15 mK stable MXC base',
    subBlocks: [
      {
        blockLabel: '4 K Cryo-AI ASIC Stage & 60-Line Superconducting NbTi Loom',
        repeats: 7,
        templates: [
          {
            operationType: 'CMP & Bond',
            action: 'Torque 15 mK QPU shield onto OFHC Cu MXC cold finger w/ Au foil',
            tool: 'Bluefors XLD-1000 Cryostat',
            chamberEnv: 'Cryo Integration Bay',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 22,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Thermal boundary conductance > 15 mW/K',
            targetLayer: '15 mK MXC Cold Stage',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Mount 4 K 28 nm FD-SOI AI decoder PCB on 4 K plate w/ Cu thermal strap',
            tool: 'Bluefors XLD-1000 Cryostat',
            chamberEnv: 'Cryo Integration Bay',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 24,
            stepYield: 0.9999,
            cdNm: null,
            specGate: '4 K cooling margin > 1.5 W @ 1.2 W load',
            targetLayer: '4K Cryo-AI Stage',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Terminate 60× NbTi cryo-flex coax lines & staged -60 dB attenuators',
            tool: 'Torque-Controlled SMPM Driver',
            chamberEnv: 'Cryo Integration Bay',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 35,
            stepYield: 0.99985,
            cdNm: null,
            specGate: '20 dB @ 4K + 20 dB @ 800mK + 20 dB @ 15mK',
            targetLayer: '60-Ch NbTi Cryo-Flex',
          },
          {
            operationType: 'CMP & Bond',
            action: 'Install 15 mK TWPA, dual cryogenic circulators & 4 K HEMT amplifiers',
            tool: 'Cryo RF Integration Bench',
            chamberEnv: 'Cryo Integration Bay',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 28,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Reverse isolation ≥ 40 dB; HEMT Tn < 2.2 K',
            targetLayer: 'TWPA + HEMT Readout',
          },
          {
            operationType: 'Metrology',
            action: 'Room-temp 60-channel VNA S11/S21 continuity & isolation sweep',
            tool: 'Keysight PNA-X + RF Switch',
            chamberEnv: 'Cryo Integration Bay',
            temperatureK: 295,
            pressureSpec: '760 Torr',
            durationMin: 20,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'All 60 RF lines verified open/short-free',
            targetLayer: '60-Ch NbTi Cryo-Flex',
          },
        ],
      },
      {
        blockLabel: 'OVC Evacuation, He Leak Check & 40-Hour Cooldown to 15 mK',
        repeats: 6,
        templates: [
          {
            operationType: 'Cryo & Test',
            action: 'Close radiation shields (15 mK, 100 mK, 4 K, 50 K) & pump OVC',
            tool: 'Pfeiffer HiCube Turbo Station',
            chamberEnv: 'OVC High Vacuum',
            temperatureK: 295,
            pressureSpec: '5e-7 mbar',
            durationMin: 45,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'OVC base pressure < 10⁻⁶ mbar',
            targetLayer: 'Cryostat Thermal Stack',
          },
          {
            operationType: 'Metrology',
            action: 'Helium mass-spectrometer leak audit on OVC & ³He/⁴He circulation loop',
            tool: 'INFICON UL1000 He Leak Det',
            chamberEnv: 'OVC High Vacuum',
            temperatureK: 295,
            pressureSpec: '1e-9 mbar·L/s',
            durationMin: 25,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Leak rate < 1×10⁻⁹ mbar·L/s',
            targetLayer: 'Cryostat Thermal Stack',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Pulse-tube precool ramp (300 K → 4 K) with thermal-shock rate cap',
            tool: 'Cryomech PT420 Pulse Tube',
            chamberEnv: '4 K Precool Stage',
            temperatureK: 4.0,
            pressureSpec: '1e-7 mbar',
            durationMin: 180,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'Cooldown rate ≤ 15 K/hr across In CTE band',
            targetLayer: 'Cryostat Thermal Stack',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Condense ³He/⁴He mixture & engage dilution circulation to 15 mK',
            tool: 'Bluefors Gas Handling System',
            chamberEnv: '15 mK Dilution Stage',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 140,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'MXC base T ≤ 15.0 mK; still power 18 mW',
            targetLayer: '15 mK MXC Cold Stage',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Verify 4 K Cryo-AI ASIC power-up thermal isolation at 15 mK MXC',
            tool: 'Lake Shore 372 AC Bridge',
            chamberEnv: '15 mK / 4 K Active',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 30,
            stepYield: 0.9999,
            cdNm: null,
            specGate: 'MXC ΔT < 0.8 mK under 1.1 W 4 K AI load',
            targetLayer: '15 mK MXC Cold Stage',
          },
        ],
      },
    ],
  },
  {
    id: 'M11',
    name: 'Cryogenic Spectroscopy, Gate Bring-Up & Berry Tomography',
    shortName: 'Cryo RF & Berry',
    waferTrack: '3D Package & Cryo',
    stepCount: 60,
    equationStage: 'T15',
    accentHex: '#7c3aed',
    deliverable: 'Calibrated 12Q registers, 18 ns 3×2 CZ gates & Berry holonomy lock',
    subBlocks: [
      {
        blockLabel: 'Resonator Spectroscopy, Two-Tone Discovery & Coherence Audit',
        repeats: 6,
        templates: [
          {
            operationType: 'Cryo & Test',
            action: 'Single-photon power VNA sweep locating all 6-band readout resonators',
            tool: 'Keysight PNA-X + TWPA Pump',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'TWPA gain ≥ 21 dB; all resonators Qi > 1.2×10⁶',
            targetLayer: 'Readout & Purcell Filters',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Two-tone qubit spectroscopy & Bank A (7Q) ⊕ Bank B (5Q) flux map',
            tool: 'Zurich SHFQA / 10 GS/s AWG',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 24,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'All 12 qubits + 9 SQUIDs locked; ZZ ≤ -70 dB @ T=12',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Rabi π-pulse, DRAG derivative weighting & Ramsey/Echo T₁/T₂ survey',
            tool: '10 GS/s AWG Rack',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 26,
            stepYield: 0.99975,
            cdNm: null,
            specGate: 'Mean T₂ ≥ 100 μs; 1Q RB fidelity ≥ 99.92%',
            targetLayer: 'REG-7A / REG-5B X-mons',
          },
          {
            operationType: 'Cryo & Test',
            action: '3×2 SQUID coupler flux-pulse distortion pre-emphasis & CZ tune-up',
            tool: '10 GS/s AWG + Flux DAC',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 30,
            stepYield: 0.9997,
            cdNm: null,
            specGate: '2Q CZ duration ≤ 20 ns; interleaved RB ≥ 99.4%',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Metrology',
            action: 'Single-shot dispersive IQ discriminator training on 4 K Cryo-AI',
            tool: '4 K Cryo-CMOS + Host FPGA',
            chamberEnv: '15 mK / 4 K Loop',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 22,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Assignment fidelity ≥ 99.1% in 320 ns',
            targetLayer: '4K Cryo-AI ASIC',
          },
        ],
      },
      {
        blockLabel: 'Holonomic Berry Phase Tomography Around C_pole (T=15)',
        repeats: 6,
        templates: [
          {
            operationType: 'Cryo & Test',
            action: 'Adiabatic loop synthesis tracing closed contour C_pole (θ = 0.42π)',
            tool: '4 K Holonomic Pulse Sequencer',
            chamberEnv: '15 mK / 4 K Loop',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 20,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Flux bias Φ = 0.310 Φ₀ deterministic',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Spin-echo dynamical phase cancellation & pure Berry phase extraction',
            tool: 'Zurich SHFQA + 4 K Sequencer',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 24,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'Gauss-Bonnet γ_B error |Δγ| < 0.005 rad',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Amplitude-jitter robustness sweep (±5% drive perturbation test)',
            tool: '10 GS/s AWG Rack',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 18,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'First-order geometric immunity confirmed',
            targetLayer: 'HOL-POLE Flux Ring',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Cross-Entropy Benchmarking (XEB) on 3×2 entangled core + holonomy',
            tool: 'Host GPU + Cryo-AI Cluster',
            chamberEnv: '15 mK / 4 K / 300 K',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 26,
            stepYield: 0.9998,
            cdNm: null,
            specGate: 'Cycle XEB fidelity ≥ 98.8%',
            targetLayer: 'BUS-3X2 Couplers',
          },
          {
            operationType: 'Metrology',
            action: 'Commit calibrated Hamiltonian & holonomy lookup tables to 4 K SRAM',
            tool: 'Quantum-AI Runtime Orchestrator',
            chamberEnv: '4 K Cryo-AI Stage',
            temperatureK: 4.0,
            pressureSpec: '1e-8 mbar',
            durationMin: 12,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'CRC-32 verified across 60 RF channels',
            targetLayer: '4K Cryo-AI ASIC',
          },
        ],
      },
    ],
  },
  {
    id: 'M12',
    name: 'Closed-Loop QEC Λ Validation & Cryo-AI Deployment',
    shortName: 'QEC Λ & Sign-Off',
    waferTrack: '3D Package & Cryo',
    stepCount: 40,
    equationStage: 'T16',
    accentHex: '#059669',
    deliverable: 'Verified (6, 100, 60) nested RG fixed point, Λ ≥ 2.5× & 8/8 gate release',
    subBlocks: [
      {
        blockLabel: '4 K Neural QEC Decoder Loop & Nested RG Λ Scaling',
        repeats: 4,
        templates: [
          {
            operationType: 'Cryo & Test',
            action: 'Flash INT4 quantized neural decoder weights into 4 K FD-SOI SRAM',
            tool: '4 K Cryo-AI Host Link',
            chamberEnv: '4 K Cryo-AI Stage',
            temperatureK: 4.0,
            pressureSpec: '1e-8 mbar',
            durationMin: 14,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Zero bit errors; inference latency 385 ns',
            targetLayer: '4K Cryo-AI ASIC',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Run continuous 1 μs stabilizer cycles on 10×10 nested plaquette grid',
            tool: 'QRA-(6,100,60) Closed Loop',
            chamberEnv: '15 mK ↔ 4 K Active',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 30,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Zero syndrome backlog across 10⁶ shots',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Measure renormalization depth scaling (m = 2 → 8) error suppression Λ',
            tool: 'QRA-(6,100,60) Closed Loop',
            chamberEnv: '15 mK ↔ 4 K Active',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 32,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Λ ≥ 2.50× / round; ε_L ≤ 0.500% / cycle',
            targetLayer: 'RG-100 Plaquette Interposer',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Execute hybrid variational Quantum-AI inference & gradient update benchmark',
            tool: '300 K GPU + 4 K AI + 15 mK QPU',
            chamberEnv: 'Full Cryo-AI Stack',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 28,
            stepYield: 0.99985,
            cdNm: null,
            specGate: 'Revival fidelity F(T=16) ≥ 95.0% sustained',
            targetLayer: 'Complete Quantum AI Chip',
          },
          {
            operationType: 'Metrology',
            action: 'MXC calorimetric heat-load audit across all 60 active RF channels',
            tool: 'Lake Shore 372 + Heater Calibration',
            chamberEnv: '15 mK MXC',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 22,
            stepYield: 0.99995,
            cdNm: null,
            specGate: 'Total MXC dissipation ≤ 12.0 μW (nominal 6.14 μW)',
            targetLayer: '15 mK MXC Cold Stage',
          },
        ],
      },
      {
        blockLabel: '24-Hour Soak Stability & Final 8/8 Lot Sign-Off',
        repeats: 4,
        templates: [
          {
            operationType: 'Cryo & Test',
            action: 'Autonomous hourly Ramsey frequency-lock & Z-flux drift compensation soak',
            tool: 'Quantum-AI Runtime Daemon',
            chamberEnv: '15 mK ↔ 4 K Active',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 60,
            stepYield: 0.9999,
            cdNm: null,
            specGate: '24-hr uptime > 99.6%; zero TLS jump faults',
            targetLayer: 'Complete Quantum AI Chip',
          },
          {
            operationType: 'Metrology',
            action: 'Automated 8/8 acceptance gate scorecard verification (VAL-01..VAL-08)',
            tool: 'Automated Acceptance Evaluator',
            chamberEnv: 'QA Verification Rack',
            temperatureK: 0.015,
            pressureSpec: '1e-8 mbar',
            durationMin: 18,
            stepYield: 0.99995,
            cdNm: null,
            specGate: '8 / 8 mandatory cryogenic & AI gates PASS',
            targetLayer: 'Complete Quantum AI Chip',
          },
          {
            operationType: 'Metrology',
            action: 'Archive full 1,000-step MES genealogy, SEM/X-ray & RB datasets',
            tool: 'Fab MES Genealogy Vault',
            chamberEnv: 'Cleanroom Data Center',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 15,
            stepYield: 0.99998,
            cdNm: null,
            specGate: '100% traceability from wafer boule to cryostat',
            targetLayer: 'Complete Quantum AI Chip',
          },
          {
            operationType: 'Cryo & Test',
            action: 'Register hardware calibration JSON netlist on production Quantum-AI API',
            tool: 'Quantum-AI Scheduler Node',
            chamberEnv: 'Production Rack',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 12,
            stepYield: 0.99998,
            cdNm: null,
            specGate: 'Smoke-test variational & QEC job passed',
            targetLayer: 'Complete Quantum AI Chip',
          },
          {
            operationType: 'Metrology',
            action: 'Final engineering review & QRA-(6, 100, 60) production lot release',
            tool: 'FAB QA Sign-Off Board',
            chamberEnv: 'Engineering Release',
            temperatureK: 294,
            pressureSpec: '760 Torr',
            durationMin: 10,
            stepYield: 1.0,
            cdNm: null,
            specGate: 'Lot QRA-6-100-60 released for deployment',
            targetLayer: 'Complete Quantum AI Chip',
          },
        ],
      },
    ],
  },
];

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

function clamp01(v: number): number {
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

function progressBetween(step: number, start: number, end: number): number {
  if (step < start) return 0;
  if (step >= end) return 1;
  return clamp01((step - start) / Math.max(1, end - start));
}

function compileFabricationDatabase(): {
  steps: readonly FabStep[];
  modules: readonly FabModuleMeta[];
  moduleSummaries: readonly FabModuleSummary[];
  cumulativeHours: readonly number[];
  cumulativeYieldPct: readonly number[];
  cumulativeMetrology: readonly number[];
} {
  const steps: FabStep[] = [];
  const modules: FabModuleMeta[] = [];
  const moduleSummaries: FabModuleSummary[] = [];
  const cumulativeHours: number[] = [];
  const cumulativeYieldPct: number[] = [];
  const cumulativeMetrology: number[] = [];

  let cursor = 1;
  let runningMin = 0;
  let runningYield = 1.0;
  let runningMetrology = 0;

  for (const bp of MODULE_BLUEPRINTS) {
    const startStep = cursor;
    let modMin = 0;
    let modYield = 1.0;
    let modMetrology = 0;

    for (const block of bp.subBlocks) {
      for (let cycle = 1; cycle <= block.repeats; cycle++) {
        for (const tpl of block.templates) {
          const stepNumber = cursor++;
          const cycleSuffix =
            block.repeats > 1 ? ` [Pass ${cycle}/${block.repeats}]` : '';
          const title = `${block.blockLabel}: ${tpl.action}${cycleSuffix}`;

          // Slight deterministic process variation across passes so every step has distinct realistic timing
          const durationMin = Math.max(
            5,
            Math.round(tpl.durationMin * (0.94 + ((stepNumber * 7) % 13) * 0.01))
          );

          const step: FabStep = {
            stepNumber,
            code: `FAB-${pad4(stepNumber)}`,
            moduleId: bp.id,
            moduleName: bp.name,
            waferTrack: bp.waferTrack,
            operationType: tpl.operationType,
            title,
            tool: tpl.tool,
            chamberEnv: tpl.chamberEnv,
            temperatureK: tpl.temperatureK,
            pressureSpec: tpl.pressureSpec,
            durationMin,
            stepYield: tpl.stepYield,
            criticalDimensionNm: tpl.cdNm,
            specGate: tpl.specGate,
            targetLayer: tpl.targetLayer,
            equationStage: bp.equationStage,
          };

          steps.push(step);
          runningMin += durationMin;
          runningYield *= tpl.stepYield;
          if (tpl.operationType === 'Metrology') {
            runningMetrology += 1;
            modMetrology += 1;
          }
          modMin += durationMin;
          modYield *= tpl.stepYield;

          cumulativeHours.push(Number((runningMin / 60).toFixed(1)));
          cumulativeYieldPct.push(Number((runningYield * 100).toFixed(2)));
          cumulativeMetrology.push(runningMetrology);
        }
      }
    }

    const endStep = cursor - 1;
    const count = endStep - startStep + 1;
    const meta: FabModuleMeta = {
      id: bp.id,
      name: bp.name,
      shortName: bp.shortName,
      waferTrack: bp.waferTrack,
      startStep,
      endStep,
      stepCount: count,
      equationStage: bp.equationStage,
      accentHex: bp.accentHex,
      deliverable: bp.deliverable,
    };
    modules.push(meta);
    moduleSummaries.push({
      ...meta,
      totalHours: Number((modMin / 60).toFixed(1)),
      moduleYieldPct: Number((modYield * 100).toFixed(2)),
      metrologyGates: modMetrology,
    });
  }

  return {
    steps,
    modules,
    moduleSummaries,
    cumulativeHours,
    cumulativeYieldPct,
    cumulativeMetrology,
  };
}

const COMPILED = compileFabricationDatabase();

export const FAB_STEPS_1000: readonly FabStep[] = COMPILED.steps;
export const FAB_MODULES: readonly FabModuleMeta[] = COMPILED.modules;
export const FAB_MODULE_SUMMARIES: readonly FabModuleSummary[] = COMPILED.moduleSummaries;

export function getCrossSectionAtStep(stepNumber: number): CrossSectionState {
  const s = Math.max(1, Math.min(FAB_STEPS_1000.length, Math.round(stepNumber)));
  const activeStep = FAB_STEPS_1000[s - 1];

  // Thermal curve settles from 300 K down to 4 K then 0.015 K during M10
  let thermalStageK = 300;
  if (s >= 870 && s < 888) {
    const p = progressBetween(s, 870, 888);
    thermalStageK = Number((300 * Math.pow(4 / 300, p)).toFixed(2));
  } else if (s >= 888 && s < 896) {
    const p = progressBetween(s, 888, 896);
    thermalStageK = Number((4 * Math.pow(0.015 / 4, p)).toFixed(4));
  } else if (s >= 896) {
    thermalStageK = 0.015;
  }

  return {
    sapphirePrepared: progressBetween(s, 1, 70),
    nbGroundThicknessNm: Math.round(200 * progressBetween(s, 71, 100)),
    isolationTrenchDepth: progressBetween(s, 130, 160),
    squidBusProgress: progressBetween(s, 161, 200),
    holonomyRingProgress: progressBetween(s, 201, 255),
    jjBridgeProgress: progressBetween(s, 256, 340),
    activeEblBeam: s >= 256 && s <= 325 && (activeStep.operationType === 'Lithography' || activeStep.operationType === 'Deposition'),
    airbridgeProgress: progressBetween(s, 361, 430),
    siInterposerProgress: progressBetween(s, 441, 470),
    tsvFillProgress: progressBetween(s, 455, 515),
    cryoCmosLayerCount: Math.min(8, Math.floor(8 * progressBetween(s, 536, 665))),
    indiumBumpHeightUm: Number((7.0 * progressBetween(s, 686, 725)).toFixed(2)),
    flipChipBonded: progressBetween(s, 726, 755),
    copperCavityProgress: progressBetween(s, 766, 835),
    cryoFlexProgress: progressBetween(s, 836, 875),
    thermalStageK,
    rfCalibrationActive: s >= 901,
    qecLoopActive: s >= 961,
  };
}

export function getFabStepTelemetry(stepNumber: number): FabStepTelemetry {
  const s = Math.max(1, Math.min(FAB_STEPS_1000.length, Math.round(stepNumber)));
  const idx = s - 1;
  const step = FAB_STEPS_1000[idx];
  const module =
    FAB_MODULES.find((m) => m.id === step.moduleId) ?? FAB_MODULES[0];
  const totalSteps = FAB_STEPS_1000.length;

  return {
    step,
    module,
    percentComplete: Number(((s / totalSteps) * 100).toFixed(1)),
    cumulativeHours: COMPILED.cumulativeHours[idx],
    cumulativeYieldPct: COMPILED.cumulativeYieldPct[idx],
    totalHoursAll: COMPILED.cumulativeHours[totalSteps - 1],
    finalProjectedYieldPct: COMPILED.cumulativeYieldPct[totalSteps - 1],
    metrologyCompleted: COMPILED.cumulativeMetrology[idx],
    totalMetrologyGates: COMPILED.cumulativeMetrology[totalSteps - 1],
    crossSection: getCrossSectionAtStep(s),
    subsystemProgress: {
      reg7a5b: Math.round(progressBetween(s, 71, 160) * 100),
      bus3x2: Math.round(progressBetween(s, 161, 345) * 100),
      holPole: Math.round(progressBetween(s, 200, 360) * 100),
      rg100: Math.round(progressBetween(s, 441, 760) * 100),
      cryoAi: Math.round(progressBetween(s, 536, 685) * 100),
      pkg60: Math.round(progressBetween(s, 766, 1000) * 100),
    },
  };
}

export function getYieldCurveSeries(samples = 100): readonly {
  step: number;
  yieldPct: number;
  tempK: number;
  moduleId: FabModuleId;
}[] {
  const total = FAB_STEPS_1000.length;
  const out: {
    step: number;
    yieldPct: number;
    tempK: number;
    moduleId: FabModuleId;
  }[] = [];
  for (let i = 0; i < samples; i++) {
    const stepIdx = Math.min(
      total - 1,
      Math.round((i / (samples - 1)) * (total - 1))
    );
    const st = FAB_STEPS_1000[stepIdx];
    out.push({
      step: st.stepNumber,
      yieldPct: COMPILED.cumulativeYieldPct[stepIdx],
      tempK: st.temperatureK,
      moduleId: st.moduleId,
    });
  }
  return out;
}

export function getOperationBreakdown(): readonly {
  type: FabOperationType;
  count: number;
  hours: number;
}[] {
  const map = new Map<FabOperationType, { count: number; min: number }>();
  for (const s of FAB_STEPS_1000) {
    const cur = map.get(s.operationType) ?? { count: 0, min: 0 };
    cur.count += 1;
    cur.min += s.durationMin;
    map.set(s.operationType, cur);
  }
  return Array.from(map.entries())
    .map(([type, v]) => ({
      type,
      count: v.count,
      hours: Number((v.min / 60).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Generates a deterministic 150 mm wafer map (32 candidate 18x18 mm QRA-(6,100,60) dies)
 * whose parametric pass/marginal/defect status evolves realistically across steps 1..1000.
 */
export function generateWaferDieMap(stepNumber: number): readonly WaferDieCell[] {
  const s = Math.max(1, Math.min(FAB_STEPS_1000.length, Math.round(stepNumber)));
  const cells: WaferDieCell[] = [];
  let idx = 0;

  // 7x7 grid masked to a circular 150 mm wafer (radius <= 3.15 die pitches)
  for (let r = -3; r <= 3; r++) {
    for (let c = -3; c <= 3; c++) {
      const dist = Math.hypot(r, c);
      if (dist > 3.15) continue;
      idx += 1;
      const isWitness = Math.abs(r) === 2 && Math.abs(c) === 2;
      // Deterministic pseudo-random radial + die-index variation
      const hash = Math.sin(idx * 12.9898 + r * 78.233 + c * 37.719) * 43758.5453;
      const u = hash - Math.floor(hash);
      const radialPenalty = (dist / 3.15) * 0.9;
      const rnDeviationPct = Number(((u - 0.5) * 4.2 + radialPenalty * 0.8).toFixed(2));
      const predictedT2Us = Math.round(188 - radialPenalty * 42 - Math.abs(rnDeviationPct) * 8);

      let status: WaferDieCell['status'] = 'pending';
      if (s < 160) {
        status = 'pending';
      } else {
        // Defect failure threshold scales with step progress
        const defectTriggerStep = Math.round(180 + u * 820);
        const isEdgeDefect = dist > 2.85 && u < 0.24;
        const isRandomDefect = Math.abs(rnDeviationPct) > 2.45 && u < 0.22;
        if ((isEdgeDefect || isRandomDefect) && s >= defectTriggerStep) {
          status = 'defect';
        } else if (Math.abs(rnDeviationPct) > 1.85 && s >= 340) {
          status = 'marginal';
        } else {
          status = 'pass';
        }
      }

      cells.push({
        id: `D${String(idx).padStart(2, '0')}`,
        row: r + 3,
        col: c + 3,
        xNorm: c / 3.5,
        yNorm: r / 3.5,
        isWitness,
        rnDeviationPct,
        predictedT2Us,
        status,
      });
    }
  }
  return cells;
}

export interface FabFilterOptions {
  query: string;
  moduleId: FabModuleId | 'ALL';
  waferTrack: WaferTrack | 'ALL';
  operationType: FabOperationType | 'ALL';
}

export function filterFabSteps(options: FabFilterOptions): readonly FabStep[] {
  const q = options.query.trim().toLowerCase();
  return FAB_STEPS_1000.filter((s) => {
    if (options.moduleId !== 'ALL' && s.moduleId !== options.moduleId) {
      return false;
    }
    if (options.waferTrack !== 'ALL' && s.waferTrack !== options.waferTrack) {
      return false;
    }
    if (
      options.operationType !== 'ALL' &&
      s.operationType !== options.operationType
    ) {
      return false;
    }
    if (!q) return true;
    return (
      s.code.toLowerCase().includes(q) ||
      String(s.stepNumber) === q ||
      s.title.toLowerCase().includes(q) ||
      s.tool.toLowerCase().includes(q) ||
      s.targetLayer.toLowerCase().includes(q) ||
      s.specGate.toLowerCase().includes(q) ||
      s.moduleName.toLowerCase().includes(q)
    );
  });
}

export function exportFabTravelerCsv(steps: readonly FabStep[] = FAB_STEPS_1000): string {
  const esc = (v: string | number | null): string => {
    const str = v === null ? '' : String(v);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = [
    'Step',
    'Code',
    'Module',
    'ModuleName',
    'WaferTrack',
    'Operation',
    'Title',
    'Tool',
    'Environment',
    'TempK',
    'Pressure',
    'DurationMin',
    'StepYield',
    'CD_nm',
    'SpecGate',
    'TargetLayer',
    'EquationStage',
  ].join(',');

  const rows = steps.map((s) =>
    [
      s.stepNumber,
      s.code,
      s.moduleId,
      s.moduleName,
      s.waferTrack,
      s.operationType,
      s.title,
      s.tool,
      s.chamberEnv,
      s.temperatureK,
      s.pressureSpec,
      s.durationMin,
      s.stepYield,
      s.criticalDimensionNm,
      s.specGate,
      s.targetLayer,
      s.equationStage,
    ]
      .map(esc)
      .join(',')
  );

  return [header, ...rows].join('\n');
}
