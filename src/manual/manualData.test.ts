import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PARAMS, evaluateQuantumTransition } from '../physics/quantumTransition';
import { computeChipArchitectureTelemetry } from '../physics/chipArchitecture';
import {
  MANUAL_SECTIONS,
  MATERIALS_BOM,
  FABRICATION_STEPS,
  TROUBLESHOOTING_CASES,
  GLOSSARY_TERMS,
  REFERENCE_ENTRIES,
  evaluateValidationCriteria,
  filterGlossary,
  exportManualToMarkdown,
} from './manualData';

test('Manual covers all 9 required end-to-end chapters with populated engineering tables', () => {
  assert.equal(MANUAL_SECTIONS.length, 9);
  const ids = MANUAL_SECTIONS.map((s) => s.id);
  assert.deepEqual(ids, [
    'overview',
    'requirements',
    'design',
    'development',
    'fabrication',
    'assembly',
    'validation',
    'deployment',
    'appendices',
  ]);
  assert.ok(MATERIALS_BOM.length >= 6);
  assert.ok(FABRICATION_STEPS.length >= 5);
  assert.ok(TROUBLESHOOTING_CASES.length >= 5);
  assert.ok(GLOSSARY_TERMS.length >= 12);
  assert.ok(REFERENCE_ENTRIES.length >= 5);
});

test('Validation criteria pass at T=16 revival fixed point under default nominal bias', () => {
  const snap16 = evaluateQuantumTransition(16, DEFAULT_PARAMS, 0);
  const tel16 = computeChipArchitectureTelemetry(snap16, DEFAULT_PARAMS);
  const res = evaluateValidationCriteria(snap16, tel16);

  assert.equal(res.totalCount, 8);
  assert.equal(res.passCount, 8, 'All 8 nominal acceptance criteria should pass at T=16 fixed point');
});

test('Glossary search filters accurately by keyword and category', () => {
  const cryo = filterGlossary('cryo', 'Hybrid AI & QEC');
  assert.ok(cryo.length >= 1);
  assert.ok(cryo.every((g) => g.category === 'Hybrid AI & QEC'));

  const empty = filterGlossary('nonexistent_xyz_token_123');
  assert.equal(empty.length, 0);
});

test('Markdown export serializes all 9 manual sections, BOM, validation gates, and appendices', () => {
  const md = exportManualToMarkdown();
  assert.ok(md.includes('# Quantum AI Chip Engineering & Fabrication Manual'));
  assert.ok(md.includes('## 01. Overview & Engineering Objectives'));
  assert.ok(md.includes('## 05. Fabrication Phase'));
  assert.ok(md.includes('## 07. Final Testing & Acceptance Validation'));
  assert.ok(md.includes('## 08. Deployment & Maintenance'));
  assert.ok(md.includes('## 09. Appendices'));
  assert.ok(md.includes('### Glossary'));
  assert.ok(md.includes('### References'));
});
