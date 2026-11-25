import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAB_MODULES,
  FAB_MODULE_SUMMARIES,
  FAB_STEPS_1000,
  exportFabTravelerCsv,
  filterFabSteps,
  generateWaferDieMap,
  getCrossSectionAtStep,
  getFabStepTelemetry,
  getOperationBreakdown,
  getYieldCurveSeries,
} from './fabProcess1000';

test('Compiled fabrication flow produces exactly 1,000 contiguous steps across 12 modules', () => {
  assert.equal(FAB_STEPS_1000.length, 1000);
  assert.equal(FAB_MODULES.length, 12);
  assert.equal(FAB_MODULE_SUMMARIES.length, 12);
  assert.equal(FAB_STEPS_1000[0].stepNumber, 1);
  assert.equal(FAB_STEPS_1000[0].code, 'FAB-0001');
  assert.equal(FAB_STEPS_1000[999].stepNumber, 1000);
  assert.equal(FAB_STEPS_1000[999].code, 'FAB-1000');

  let sumSteps = 0;
  for (let i = 0; i < FAB_STEPS_1000.length; i++) {
    assert.equal(FAB_STEPS_1000[i].stepNumber, i + 1);
  }
  for (const mod of FAB_MODULES) {
    sumSteps += mod.stepCount;
  }
  assert.equal(sumSteps, 1000);
});

test('Cumulative yield decreases monotonically and stays within realistic semiconductor bounds', () => {
  const start = getFabStepTelemetry(1);
  const mid = getFabStepTelemetry(500);
  const end = getFabStepTelemetry(1000);

  assert.ok(start.cumulativeYieldPct >= mid.cumulativeYieldPct);
  assert.ok(mid.cumulativeYieldPct >= end.cumulativeYieldPct);
  assert.ok(end.cumulativeYieldPct > 70 && end.cumulativeYieldPct < 98);
  assert.equal(end.percentComplete, 100);
  assert.ok(end.cumulativeHours > 300);
});

test('Cross-section layers evolve physically from bare sapphire at Step 1 to 15 mK QEC chip at Step 1000', () => {
  const s1 = getCrossSectionAtStep(1);
  assert.equal(s1.nbGroundThicknessNm, 0);
  assert.equal(s1.flipChipBonded, 0);
  assert.equal(s1.thermalStageK, 300);
  assert.equal(s1.qecLoopActive, false);

  const s300 = getCrossSectionAtStep(300);
  assert.equal(s300.nbGroundThicknessNm, 200);
  assert.ok(s300.jjBridgeProgress > 0.4);
  assert.equal(s300.flipChipBonded, 0);

  const s1000 = getCrossSectionAtStep(1000);
  assert.equal(s1000.nbGroundThicknessNm, 200);
  assert.equal(s1000.cryoCmosLayerCount, 8);
  assert.equal(s1000.indiumBumpHeightUm, 7);
  assert.equal(s1000.flipChipBonded, 1);
  assert.equal(s1000.thermalStageK, 0.015);
  assert.equal(s1000.rfCalibrationActive, true);
  assert.equal(s1000.qecLoopActive, true);
});

test('Filtering, wafer map, yield curve, operation breakdown, and CSV export work deterministically', () => {
  const indiumSteps = filterFabSteps({
    query: 'indium',
    moduleId: 'ALL',
    waferTrack: 'ALL',
    operationType: 'ALL',
  });
  assert.ok(indiumSteps.length > 0);
  assert.ok(indiumSteps.every((s) => s.moduleId === 'M08' || s.moduleId === 'M09'));

  const cmosSteps = filterFabSteps({
    query: '',
    moduleId: 'ALL',
    waferTrack: '4K Cryo-AI CMOS',
    operationType: 'ALL',
  });
  assert.equal(cmosSteps.length, 150);

  const wafer = generateWaferDieMap(1000);
  assert.ok(wafer.length >= 25);
  assert.ok(wafer.some((d) => d.status === 'pass'));

  const series = getYieldCurveSeries(50);
  assert.equal(series.length, 50);
  assert.equal(series[0].step, 1);
  assert.equal(series[49].step, 1000);

  const ops = getOperationBreakdown();
  assert.equal(
    ops.reduce((acc, o) => acc + o.count, 0),
    1000
  );

  const csv = exportFabTravelerCsv();
  const lines = csv.split('\n');
  assert.equal(lines.length, 1001); // 1 header + 1000 step rows
  assert.ok(lines[1].startsWith('1,FAB-0001,M01'));
  assert.ok(lines[1000].startsWith('1000,FAB-1000,M12'));
});
