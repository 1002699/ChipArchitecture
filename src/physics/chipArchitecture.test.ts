import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PARAMS, evaluateQuantumTransition } from './quantumTransition';
import {
  CHIP_BLOCKS,
  computeChipArchitectureTelemetry,
  getDefaultBlockForStage,
  hitTestChipBlock,
} from './chipArchitecture';

test('Chip architecture maps all 4 unified equation stages to physical QPU hardware counts (12, 6, 100, 60)', () => {
  const snap16 = evaluateQuantumTransition(16, DEFAULT_PARAMS, 0);
  const hw = computeChipArchitectureTelemetry(snap16, DEFAULT_PARAMS);

  assert.equal(hw.activeRegisterQubits, 12);
  assert.equal(hw.activeBusQubits, 6);
  assert.equal(hw.stabilizerPlaquettes, 100);
  assert.equal(hw.rfLaunchPads, 60);
  assert.equal(CHIP_BLOCKS.length, 6);
  assert.equal(hw.frequencyPlan.length, 6);
});

test('Inter-bank isolation is strongest at T=12 trough and QEC Lambda peaks at T=16 fixed point', () => {
  const hw12 = computeChipArchitectureTelemetry(
    evaluateQuantumTransition(12, DEFAULT_PARAMS, 0),
    DEFAULT_PARAMS
  );
  const hw13 = computeChipArchitectureTelemetry(
    evaluateQuantumTransition(13, DEFAULT_PARAMS, 0),
    DEFAULT_PARAMS
  );
  const hw16 = computeChipArchitectureTelemetry(
    evaluateQuantumTransition(16, DEFAULT_PARAMS, 0),
    DEFAULT_PARAMS
  );

  // Stronger isolation = more negative dB at T=12 than when 3x2 couplers engage at T=13
  assert.ok(hw12.interBankIsolationDb < -70, 'T=12 orthogonal sectors must exceed 70 dB isolation');
  assert.ok(hw12.interBankIsolationDb < hw13.interBankIsolationDb);

  // Coupler exchange MHz engages at T=13
  assert.ok(hw13.couplerExchangeMHz > 20);
  assert.ok(hw12.couplerExchangeMHz < 0.1);

  // Error suppression Lambda peaks at T=16 nested lattice fixed point
  assert.ok(hw16.qecLambdaFactor > hw12.qecLambdaFactor);
  assert.ok(hw16.logicalErrorRate < hw12.logicalErrorRate);
});

test('Holonomic flux bias scales linearly with winding number at T=15', () => {
  const paramsN1 = { ...DEFAULT_PARAMS, windingNumber: 1 };
  const paramsN2 = { ...DEFAULT_PARAMS, windingNumber: 2 };
  const hw1 = computeChipArchitectureTelemetry(
    evaluateQuantumTransition(15, paramsN1, 0),
    paramsN1
  );
  const hw2 = computeChipArchitectureTelemetry(
    evaluateQuantumTransition(15, paramsN2, 0),
    paramsN2
  );
  assert.ok(Math.abs(hw2.holonomicFluxPhi0 - 2 * hw1.holonomicFluxPhi0) < 1e-6);
});

test('Die hit-testing selects expected physical chip subsystems across stages', () => {
  assert.equal(hitTestChipBlock(-0.92, 0.1, 'T12'), 'io_perimeter_60');
  assert.equal(hitTestChipBlock(-0.4, 0.0, 'T12'), 'bank_a_7q');
  assert.equal(hitTestChipBlock(0.4, 0.0, 'T12'), 'bank_b_5q');
  assert.equal(hitTestChipBlock(0.1, 0.1, 'T13'), 'crossbar_3x2');
  assert.equal(hitTestChipBlock(0.2, 0.2, 'T15'), 'flux_pole_ring');
  assert.equal(hitTestChipBlock(0.5, 0.5, 'T16'), 'stabilizer_100');
  assert.equal(getDefaultBlockForStage('T16'), 'stabilizer_100');
});
