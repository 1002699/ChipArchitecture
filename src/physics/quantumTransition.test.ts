import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PARAMS,
  computeSectorDecomposition,
  computeTensorEmbedding,
  computeBerryHolonomy,
  computeNestedLatticeRG,
  evaluateQuantumTransition,
  generateDynamicalTrajectory,
} from './quantumTransition';

test('T=12 sector decomposition preserves 7+5=12 dimension and exact orthogonality', () => {
  const res = computeSectorDecomposition(0.6, 0.4, 0);
  assert.equal(res.dim7, 7);
  assert.equal(res.dim5, 5);
  assert.equal(res.totalDim, 12);
  assert.equal(res.interSectorCoherence, 0);
  assert.ok(Math.abs(res.weight7 + res.weight5 - 1) < 1e-9);

  // Verify off-diagonal inter-sector blocks of the 12x12 density matrix are identically zero
  for (let r = 0; r < 7; r++) {
    for (let c = 7; c < 12; c++) {
      assert.equal(res.densityBlocks[r][c], 0);
      assert.equal(res.densityBlocks[c][r], 0);
    }
  }
});

test('T=13 tensor embedding H_{3x2} has dimension 6 and normalized Schmidt coefficients', () => {
  const res = computeTensorEmbedding(0.55, 0.8);
  assert.equal(res.rows, 3);
  assert.equal(res.cols, 2);
  assert.equal(res.tensorDim, 6);

  const [l1, l2] = res.schmidtValues;
  assert.ok(Math.abs(l1 * l1 + l2 * l2 - 1) < 1e-9, 'Schmidt probabilities must sum to 1');
  assert.ok(res.entanglementEntropy >= 0 && res.entanglementEntropy <= Math.LN2 + 1e-9);

  // Zero coupling must yield separable product state (zero entanglement entropy)
  const separable = computeTensorEmbedding(0.55, 0);
  assert.ok(separable.entanglementEntropy < 1e-9);
});

test('T=15 Berry pole holonomy satisfies Gauss-Bonnet solid-angle law', () => {
  const theta0 = Math.PI / 2; // hemisphere => solid angle = 2*pi, gamma = -pi * n
  const res1 = computeBerryHolonomy(theta0, 1, 0.2);
  assert.ok(Math.abs(res1.solidAngle - 2 * Math.PI) < 1e-6);
  assert.ok(Math.abs(res1.berryPhaseRad + Math.PI) < 1e-6);

  const res2 = computeBerryHolonomy(theta0, 2, 0.2);
  assert.ok(Math.abs(res2.berryPhaseRad + 2 * Math.PI) < 1e-6);
});

test('T=16 nested lattice RG flow converges monotonically to (6, 100, 60) fixed point', () => {
  const shallow = computeNestedLatticeRG(1, 0.7, -1.2);
  const deep = computeNestedLatticeRG(7, 0.7, -1.2);
  assert.equal(deep.coreNodes, 6);
  assert.equal(deep.bulkPlaquettes, 100);
  assert.equal(deep.outerHarmonics, 60);
  assert.ok(deep.fixedPointResidual < shallow.fixedPointResidual);
  assert.ok(deep.convergenceRatio > shallow.convergenceRatio);
  assert.ok(Math.abs(deep.betaValue) < Math.abs(shallow.betaValue));
});

test('Unified transition moves from trough at T=12 to revival peak at T=16', () => {
  const trough = evaluateQuantumTransition(12, DEFAULT_PARAMS, 0);
  const embed = evaluateQuantumTransition(13, DEFAULT_PARAMS, 0);
  const holonomy = evaluateQuantumTransition(15, DEFAULT_PARAMS, 0);
  const revival = evaluateQuantumTransition(16, DEFAULT_PARAMS, 0);

  assert.equal(trough.activeStage, 'T12');
  assert.equal(embed.activeStage, 'T13');
  assert.equal(holonomy.activeStage, 'T15');
  assert.equal(revival.activeStage, 'T16');

  assert.ok(trough.revivalFidelity < 0.25, 'T=12 must be a revival trough');
  assert.ok(revival.revivalFidelity > 0.9, 'T=16 must achieve high revival fidelity');
  assert.ok(revival.revivalFidelity > holonomy.revivalFidelity);
  assert.ok(holonomy.revivalFidelity > embed.revivalFidelity);
  assert.ok(embed.revivalFidelity > trough.revivalFidelity);

  const curve = generateDynamicalTrajectory(DEFAULT_PARAMS, 40);
  assert.equal(curve.length, 41);
  assert.equal(curve[0].T, 12);
  assert.equal(curve[40].T, 16);
});
