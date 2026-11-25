import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeIbmFloat64,
  encodeIbmFloat64,
  parseGdsRecords,
} from './gdsOasisBinary';
import {
  buildTapeOutZipBundle,
  compileChipTapeOutPackage,
} from './tapeoutCompiler';

test('IBM excess-64 float encoding round-trips GDSII UNITS accurately', () => {
  const userUnits = encodeIbmFloat64(0.001);
  const metersPerDbu = encodeIbmFloat64(1e-9);
  assert.ok(Math.abs(decodeIbmFloat64(userUnits) - 0.001) < 1e-12);
  assert.ok(Math.abs(decodeIbmFloat64(metersPerDbu) - 1e-9) < 1e-18);
});

test('compiles all 11 industry-standard IC tape-out file extensions from the TS model', () => {
  const pkg = compileChipTapeOutPackage();
  const extensions = pkg.artifacts.map((a) => a.extension);
  assert.deepEqual(extensions, [
    '.sv',
    '.v',
    '.vhd',
    '.vg',
    '.sdc',
    '.lib',
    '.lef',
    '.def',
    '.sdf',
    '.gds',
    '.oas',
  ]);
  for (const art of pkg.artifacts) {
    assert.ok(art.byteLength > 100, `Expected ${art.filename} to be non-empty`);
  }
});

test('binary .gds stream parses cleanly as valid GDSII v6.0.0 with exact geometry counts', () => {
  const pkg = compileChipTapeOutPackage();
  const gdsArtifact = pkg.artifacts.find((a) => a.id === 'gds');
  assert.ok(gdsArtifact?.binaryContent);

  const parsed = parseGdsRecords(gdsArtifact.binaryContent, 10000);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.records[0].recordName, 'HEADER');
  assert.equal(parsed.records[1].recordName, 'BGNLIB');
  assert.equal(parsed.records[2].recordName, 'LIBNAME');
  assert.equal(parsed.records[3].recordName, 'UNITS');
  assert.equal(parsed.records[parsed.records.length - 1].recordName, 'ENDLIB');
  assert.ok(Math.abs(parsed.unitsPerDbu - 0.001) < 1e-9);
  assert.ok(Math.abs(parsed.metersPerDbu - 1e-9) < 1e-16);
  assert.equal(parsed.boundaryCount, pkg.polygons.length);
  assert.equal(parsed.textCount, pkg.texts.length);
});

test('binary .oas stream carries valid SEMI P39 magic header and compresses smaller than .gds', () => {
  const pkg = compileChipTapeOutPackage();
  const oasArtifact = pkg.artifacts.find((a) => a.id === 'oas');
  assert.ok(oasArtifact?.binaryContent);

  const magic = new TextDecoder().decode(oasArtifact.binaryContent.slice(0, 13));
  assert.equal(magic, '%SEMI-OASIS\r\n');
  assert.ok(
    pkg.oasByteLength < pkg.gdsByteLength,
    `Expected OASIS (${pkg.oasByteLength} B) < GDSII (${pkg.gdsByteLength} B)`
  );
  assert.ok(pkg.oasCompressionRatio > 25);
});

test('DEF floorplan specifies 18x18 mm die and 60 I/O pins, and ZIP bundle contains all 11 files', () => {
  const pkg = compileChipTapeOutPackage();
  const defText = pkg.artifacts.find((a) => a.id === 'def')?.textContent ?? '';
  assert.ok(defText.includes('DIEAREA ( 0 0 ) ( 18000000 18000000 ) ;'));
  assert.ok(defText.includes('PINS 60 ;'));

  const zip = buildTapeOutZipBundle(pkg);
  // Local File Header magic PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  // End of Central Directory signature PK\x05\x06 at end - 22
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);

  // Verify every filename appears inside the ZIP central directory
  const zipLatin = new TextDecoder('latin1').decode(zip);
  for (const art of pkg.artifacts) {
    assert.ok(zipLatin.includes(art.filename), `ZIP missing ${art.filename}`);
  }
});
