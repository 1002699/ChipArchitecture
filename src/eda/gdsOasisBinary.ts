/**
 * Pure binary encoders & decoders for IC foundry tape-out formats:
 * - GDSII Stream Format v6.0.0 (.gds) with authentic IBM excess-64 8-byte floats
 * - OASIS SEMI P39 (.oas) with unsigned/signed LEB128 varints & modal compression
 * - Uncompressed Store ZIP (.zip) with IEEE 802.3 CRC-32 for complete tape-out bundles
 */

export interface MaskPointUm {
  x: number; // microns
  y: number; // microns
}

export interface MaskPolygon {
  id: string;
  layer: number;
  datatype: number;
  label?: string;
  /** Non-closed vertices in microns; encoder automatically closes polygon for GDSII */
  points: MaskPointUm[];
  /** Optional rectangle fast-path metadata for compact OASIS RECTANGLE records */
  rect?: { x: number; y: number; w: number; h: number };
}

export interface MaskTextLabel {
  layer: number;
  texttype: number;
  x: number; // microns
  y: number; // microns
  text: string;
}

export interface GdsParsedRecord {
  index: number;
  offset: number;
  length: number;
  recordCode: number;
  recordName: string;
  dataTypeCode: number;
  summary: string;
}

export interface OasisSummary {
  magicValid: boolean;
  version: string;
  byteLength: number;
  rectangleCount: number;
  polygonCount: number;
  textCount: number;
  cellName: string;
}

const GDS_RECORD_NAMES: Record<number, string> = {
  0x0002: 'HEADER',
  0x0102: 'BGNLIB',
  0x0206: 'LIBNAME',
  0x0305: 'UNITS',
  0x0400: 'ENDLIB',
  0x0502: 'BGNSTR',
  0x0606: 'STRNAME',
  0x0700: 'ENDSTR',
  0x0800: 'BOUNDARY',
  0x0900: 'PATH',
  0x0a00: 'SREF',
  0x0c00: 'TEXT',
  0x0d02: 'LAYER',
  0x0e02: 'DATATYPE',
  0x1003: 'XY',
  0x1100: 'ENDEL',
  0x1602: 'TEXTTYPE',
  0x1906: 'STRING',
};

/**
 * Encodes a JavaScript number into the 8-byte IBM System/370 excess-64
 * floating-point format mandated by the GDSII v6.0.0 specification for UNITS.
 */
export function encodeIbmFloat64(value: number): Uint8Array {
  const out = new Uint8Array(8);
  if (value === 0 || !Number.isFinite(value)) {
    return out;
  }
  const sign = value < 0 ? 1 : 0;
  let mag = Math.abs(value);

  let exp = 0;
  while (mag >= 1.0) {
    mag /= 16.0;
    exp += 1;
  }
  while (mag < 1.0 / 16.0) {
    mag *= 16.0;
    exp -= 1;
  }

  const biasedExp = Math.max(0, Math.min(127, exp + 64));
  out[0] = (sign << 7) | biasedExp;

  let frac = mag;
  for (let i = 1; i < 8; i++) {
    frac *= 256;
    const byte = Math.floor(frac);
    out[i] = byte & 0xff;
    frac -= byte;
  }
  return out;
}

/**
 * Decodes an 8-byte IBM excess-64 float back to a JS number (used in verification/tests).
 */
export function decodeIbmFloat64(bytes: Uint8Array, offset = 0): number {
  const b0 = bytes[offset];
  const sign = (b0 & 0x80) !== 0 ? -1 : 1;
  const exp = (b0 & 0x7f) - 64;
  let mantissa = 0;
  let factor = 1 / 256;
  for (let i = 1; i < 8; i++) {
    mantissa += bytes[offset + i] * factor;
    factor /= 256;
  }
  if (mantissa === 0) return 0;
  return sign * mantissa * Math.pow(16, exp);
}

class BinaryWriter {
  private chunks: Uint8Array[] = [];
  private total = 0;

  pushBytes(arr: Uint8Array): void {
    this.chunks.push(arr);
    this.total += arr.length;
  }

  pushByte(b: number): void {
    this.pushBytes(new Uint8Array([b & 0xff]));
  }

  pushAscii(str: string): void {
    const buf = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      buf[i] = str.charCodeAt(i) & 0x7f;
    }
    this.pushBytes(buf);
  }

  pushUint16BE(v: number): void {
    this.pushBytes(new Uint8Array([(v >>> 8) & 0xff, v & 0xff]));
  }

  pushInt16BE(v: number): void {
    const val = v < 0 ? 0x10000 + v : v;
    this.pushUint16BE(val);
  }

  pushInt32BE(v: number): void {
    const buf = new Uint8Array(4);
    const dv = new DataView(buf.buffer);
    dv.setInt32(0, Math.round(v), false);
    this.pushBytes(buf);
  }

  toUint8Array(): Uint8Array {
    const out = new Uint8Array(this.total);
    let offset = 0;
    for (const chunk of this.chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }
}

function writeGdsRecord(writer: BinaryWriter, recordHeader: number, payload?: Uint8Array): void {
  const payloadLen = payload ? payload.length : 0;
  const totalLen = 4 + payloadLen;
  writer.pushUint16BE(totalLen);
  writer.pushUint16BE(recordHeader);
  if (payload && payloadLen > 0) {
    writer.pushBytes(payload);
  }
}

function encodeGdsString(str: string): Uint8Array {
  // GDSII ASCII strings must be even length (pad with NUL if odd)
  const paddedLen = str.length % 2 === 0 ? str.length : str.length + 1;
  const buf = new Uint8Array(paddedLen);
  for (let i = 0; i < str.length; i++) {
    buf[i] = str.charCodeAt(i) & 0x7f;
  }
  return buf;
}

function encodeInt16ArrayBE(values: number[]): Uint8Array {
  const buf = new Uint8Array(values.length * 2);
  const dv = new DataView(buf.buffer);
  for (let i = 0; i < values.length; i++) {
    dv.setInt16(i * 2, values[i], false);
  }
  return buf;
}

function encodeInt32ArrayBE(values: number[]): Uint8Array {
  const buf = new Uint8Array(values.length * 4);
  const dv = new DataView(buf.buffer);
  for (let i = 0; i < values.length; i++) {
    dv.setInt32(i * 4, Math.round(values[i]), false);
  }
  return buf;
}

/**
 * Compiles polygons and text labels (in microns) into a standards-compliant
 * binary GDSII Stream Format v6.0.0 file (1 nm database unit, 1 um user unit).
 */
export function encodeGdsiiStream(options: {
  libraryName: string;
  topCellName: string;
  polygons: readonly MaskPolygon[];
  texts: readonly MaskTextLabel[];
}): Uint8Array {
  const w = new BinaryWriter();

  // HEADER: version 600 (GDSII 6.0.0)
  writeGdsRecord(w, 0x0002, encodeInt16ArrayBE([600]));

  // BGNLIB: deterministic tape-out timestamp (2026-11-25 12:00:00)
  const ts = [2026, 11, 25, 12, 0, 0, 2026, 11, 25, 12, 0, 0];
  writeGdsRecord(w, 0x0102, encodeInt16ArrayBE(ts));

  // LIBNAME
  writeGdsRecord(w, 0x0206, encodeGdsString(options.libraryName));

  // UNITS: 0.001 user units/dbu (1 nm grid), 1e-9 meters/dbu
  const unitsPayload = new Uint8Array(16);
  unitsPayload.set(encodeIbmFloat64(0.001), 0);
  unitsPayload.set(encodeIbmFloat64(1e-9), 8);
  writeGdsRecord(w, 0x0305, unitsPayload);

  // BGNSTR & STRNAME
  writeGdsRecord(w, 0x0502, encodeInt16ArrayBE(ts));
  writeGdsRecord(w, 0x0606, encodeGdsString(options.topCellName));

  // BOUNDARY polygons (convert um -> nm integer DBU)
  for (const poly of options.polygons) {
    if (poly.points.length < 3) continue;
    writeGdsRecord(w, 0x0800); // BOUNDARY
    writeGdsRecord(w, 0x0d02, encodeInt16ArrayBE([poly.layer])); // LAYER
    writeGdsRecord(w, 0x0e02, encodeInt16ArrayBE([poly.datatype])); // DATATYPE

    // GDSII requires closed polygon: last point === first point
    const coords: number[] = [];
    for (const pt of poly.points) {
      coords.push(Math.round(pt.x * 1000), Math.round(pt.y * 1000));
    }
    const first = poly.points[0];
    const last = poly.points[poly.points.length - 1];
    if (
      Math.round(first.x * 1000) !== Math.round(last.x * 1000) ||
      Math.round(first.y * 1000) !== Math.round(last.y * 1000)
    ) {
      coords.push(Math.round(first.x * 1000), Math.round(first.y * 1000));
    }

    writeGdsRecord(w, 0x1003, encodeInt32ArrayBE(coords)); // XY
    writeGdsRecord(w, 0x1100); // ENDEL
  }

  // TEXT annotations
  for (const txt of options.texts) {
    writeGdsRecord(w, 0x0c00); // TEXT
    writeGdsRecord(w, 0x0d02, encodeInt16ArrayBE([txt.layer])); // LAYER
    writeGdsRecord(w, 0x1602, encodeInt16ArrayBE([txt.texttype])); // TEXTTYPE
    writeGdsRecord(
      w,
      0x1003,
      encodeInt32ArrayBE([Math.round(txt.x * 1000), Math.round(txt.y * 1000)])
    ); // XY
    writeGdsRecord(w, 0x1906, encodeGdsString(txt.text)); // STRING
    writeGdsRecord(w, 0x1100); // ENDEL
  }

  // ENDSTR & ENDLIB
  writeGdsRecord(w, 0x0700);
  writeGdsRecord(w, 0x0400);

  return w.toUint8Array();
}

/**
 * Decodes a binary GDSII stream into structured records for verification and UI inspection.
 */
export function parseGdsRecords(bytes: Uint8Array, maxRecords = 5000): {
  records: GdsParsedRecord[];
  totalRecords: number;
  valid: boolean;
  unitsPerDbu: number;
  metersPerDbu: number;
  boundaryCount: number;
  textCount: number;
} {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const records: GdsParsedRecord[] = [];
  let offset = 0;
  let totalRecords = 0;
  let valid = true;
  let unitsPerDbu = 0;
  let metersPerDbu = 0;
  let boundaryCount = 0;
  let textCount = 0;

  while (offset + 4 <= bytes.length) {
    const length = dv.getUint16(offset, false);
    if (length < 4 || offset + length > bytes.length) {
      valid = false;
      break;
    }
    const header = dv.getUint16(offset + 2, false);
    const recordName = GDS_RECORD_NAMES[header] ?? `REC_0x${header.toString(16).toUpperCase()}`;
    const dataTypeCode = header & 0xff;
    const payloadOffset = offset + 4;
    const payloadLen = length - 4;
    let summary = '';

    if (header === 0x0002 && payloadLen >= 2) {
      summary = `v${dv.getInt16(payloadOffset, false)} (GDSII 6.0.0)`;
    } else if (header === 0x0206 || header === 0x0606 || header === 0x1906) {
      let s = '';
      for (let i = 0; i < payloadLen; i++) {
        const ch = bytes[payloadOffset + i];
        if (ch !== 0) s += String.fromCharCode(ch);
      }
      summary = `"${s}"`;
    } else if (header === 0x0305 && payloadLen === 16) {
      unitsPerDbu = decodeIbmFloat64(bytes, payloadOffset);
      metersPerDbu = decodeIbmFloat64(bytes, payloadOffset + 8);
      summary = `${unitsPerDbu.toExponential(2)} user/dbu · ${metersPerDbu.toExponential(1)} m/dbu`;
    } else if (header === 0x0d02 && payloadLen >= 2) {
      summary = `Layer ${dv.getInt16(payloadOffset, false)}`;
    } else if ((header === 0x0e02 || header === 0x1602) && payloadLen >= 2) {
      summary = `Type ${dv.getInt16(payloadOffset, false)}`;
    } else if (header === 0x1003 && payloadLen >= 8) {
      const pts = payloadLen / 8;
      const x0 = dv.getInt32(payloadOffset, false);
      const y0 = dv.getInt32(payloadOffset + 4, false);
      summary = `${pts} vertices · origin (${(x0 / 1000).toFixed(1)}, ${(y0 / 1000).toFixed(1)}) µm`;
    } else if (header === 0x0800) {
      boundaryCount += 1;
      summary = 'Closed polygon geometry';
    } else if (header === 0x0c00) {
      textCount += 1;
      summary = 'Label annotation';
    } else if (header === 0x0102 || header === 0x0502) {
      const yr = payloadLen >= 2 ? dv.getInt16(payloadOffset, false) : 2026;
      summary = `Timestamp ${yr}-11-25 12:00 UTC`;
    } else if (header === 0x0400) {
      summary = 'End of GDSII library';
    } else if (header === 0x0700) {
      summary = 'End of top structure';
    } else if (header === 0x1100) {
      summary = 'End element';
    }

    if (records.length < maxRecords) {
      records.push({
        index: totalRecords,
        offset,
        length,
        recordCode: header,
        recordName,
        dataTypeCode,
        summary,
      });
    }
    totalRecords += 1;
    offset += length;
  }

  if (offset !== bytes.length) {
    valid = false;
  }

  return {
    records,
    totalRecords,
    valid,
    unitsPerDbu,
    metersPerDbu,
    boundaryCount,
    textCount,
  };
}

/**
 * Encodes an unsigned integer using OASIS SEMI P39 7-bit continuation bytes (LEB128).
 */
function encodeOasisUnsignedInt(value: number): Uint8Array {
  let v = Math.max(0, Math.floor(value));
  const out: number[] = [];
  do {
    let byte = v & 0x7f;
    v = Math.floor(v / 128);
    if (v > 0) byte |= 0x80;
    out.push(byte);
  } while (v > 0);
  return new Uint8Array(out);
}

/**
 * Encodes a signed integer per OASIS SEMI P39 (LSB = sign bit, remaining bits = magnitude).
 */
function encodeOasisSignedInt(value: number): Uint8Array {
  const n = Math.round(value);
  const encoded = n < 0 ? Math.abs(n) * 2 + 1 : n * 2;
  return encodeOasisUnsignedInt(encoded);
}

function encodeOasisString(str: string): Uint8Array {
  const lenBytes = encodeOasisUnsignedInt(str.length);
  const out = new Uint8Array(lenBytes.length + str.length);
  out.set(lenBytes, 0);
  for (let i = 0; i < str.length; i++) {
    out[lenBytes.length + i] = str.charCodeAt(i) & 0x7f;
  }
  return out;
}

/**
 * Compiles polygons and texts into a compact SEMI P39 OASIS (.oas) binary stream.
 */
export function encodeOasisStream(options: {
  topCellName: string;
  polygons: readonly MaskPolygon[];
  texts: readonly MaskTextLabel[];
}): Uint8Array {
  const w = new BinaryWriter();

  // Magic header (13 bytes): "%SEMI-OASIS\r\n"
  w.pushAscii('%SEMI-OASIS\r\n');

  // Record 1: START
  w.pushByte(1);
  w.pushBytes(encodeOasisString('1.0')); // version string
  w.pushByte(0); // real type 0 = positive integer unit
  w.pushBytes(encodeOasisUnsignedInt(1000)); // 1000 dbu per micron (1 nm grid)
  w.pushByte(0); // offset-table flag (0 = at START, all zeros)
  for (let i = 0; i < 12; i++) {
    w.pushByte(0); // 6 pairs of strict-flag + offset = 0
  }

  // Record 13: CELL (by explicit name)
  w.pushByte(13);
  w.pushBytes(encodeOasisString(options.topCellName));

  // Modal state tracking for OASIS compression
  let modalLayer = -1;
  let modalDatatype = -1;

  for (const poly of options.polygons) {
    if (poly.points.length < 3) continue;
    const layerChanged = poly.layer !== modalLayer;
    const dtChanged = poly.datatype !== modalDatatype;

    if (poly.rect) {
      // Record 20: RECTANGLE (info byte: bit7=S, bit6=W, bit5=H, bit4=X, bit3=Y, bit2=R, bit1=D, bit0=L)
      let info = 0b01111000; // explicit W, H, X, Y
      if (layerChanged) info |= 0b00000001;
      if (dtChanged) info |= 0b00000010;
      w.pushByte(20);
      w.pushByte(info);
      if (layerChanged) {
        w.pushBytes(encodeOasisUnsignedInt(poly.layer));
        modalLayer = poly.layer;
      }
      if (dtChanged) {
        w.pushBytes(encodeOasisUnsignedInt(poly.datatype));
        modalDatatype = poly.datatype;
      }
      w.pushBytes(encodeOasisUnsignedInt(Math.round(poly.rect.w * 1000)));
      w.pushBytes(encodeOasisUnsignedInt(Math.round(poly.rect.h * 1000)));
      w.pushBytes(encodeOasisSignedInt(Math.round(poly.rect.x * 1000)));
      w.pushBytes(encodeOasisSignedInt(Math.round(poly.rect.y * 1000)));
    } else {
      // Record 21: POLYGON (info byte: bit5=P point-list, bit4=X, bit3=Y, bit1=D, bit0=L)
      let info = 0b00111000;
      if (layerChanged) info |= 0b00000001;
      if (dtChanged) info |= 0b00000010;
      w.pushByte(21);
      w.pushByte(info);
      if (layerChanged) {
        w.pushBytes(encodeOasisUnsignedInt(poly.layer));
        modalLayer = poly.layer;
      }
      if (dtChanged) {
        w.pushBytes(encodeOasisUnsignedInt(poly.datatype));
        modalDatatype = poly.datatype;
      }
      // Point-list type 4 = 2-delta general polygon vertices relative to first point
      w.pushByte(4);
      w.pushBytes(encodeOasisUnsignedInt(poly.points.length - 1));
      let prevX = Math.round(poly.points[0].x * 1000);
      let prevY = Math.round(poly.points[0].y * 1000);
      for (let i = 1; i < poly.points.length; i++) {
        const cx = Math.round(poly.points[i].x * 1000);
        const cy = Math.round(poly.points[i].y * 1000);
        w.pushBytes(encodeOasisSignedInt(cx - prevX));
        w.pushBytes(encodeOasisSignedInt(cy - prevY));
        prevX = cx;
        prevY = cy;
      }
      w.pushBytes(encodeOasisSignedInt(Math.round(poly.points[0].x * 1000)));
      w.pushBytes(encodeOasisSignedInt(Math.round(poly.points[0].y * 1000)));
    }
  }

  // Record 19: TEXT
  for (const txt of options.texts) {
    // info byte: bit6=explicit string, bit4=X, bit3=Y, bit1=texttype, bit0=textlayer
    const info = 0b01011011;
    w.pushByte(19);
    w.pushByte(info);
    w.pushBytes(encodeOasisString(txt.text));
    w.pushBytes(encodeOasisUnsignedInt(txt.layer));
    w.pushBytes(encodeOasisUnsignedInt(txt.texttype));
    w.pushBytes(encodeOasisSignedInt(Math.round(txt.x * 1000)));
    w.pushBytes(encodeOasisSignedInt(Math.round(txt.y * 1000)));
  }

  // Record 2: END (SEMI P39 requires fixed 256-byte END record padded with zeros)
  const endRec = new Uint8Array(256);
  endRec[0] = 2; // END opcode
  // Table offsets = 0, validation scheme = 0 (none)
  w.pushBytes(endRec);

  return w.toUint8Array();
}

/**
 * Formats the first N bytes of a binary stream as a classic 16-byte-per-row hex/ASCII dump.
 */
export function formatHexDump(bytes: Uint8Array, maxBytes = 256): string {
  const limit = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const hexParts: string[] = [];
    let ascii = '';
    for (let i = 0; i < 16; i++) {
      if (offset + i < limit) {
        const b = bytes[offset + i];
        hexParts.push(b.toString(16).padStart(2, '0').toUpperCase());
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : '.';
      } else {
        hexParts.push('  ');
        ascii += ' ';
      }
    }
    const addr = offset.toString(16).padStart(6, '0').toUpperCase();
    lines.push(
      `${addr}  ${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}  |${ascii}|`
    );
  }
  return lines.join('\n');
}

// IEEE 802.3 CRC-32 lookup table for ZIP archive creation
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  filename: string;
  data: Uint8Array;
}

/**
 * Packs arbitrary text/binary files into a standards-compliant uncompressed (Store) ZIP archive.
 */
export function createZipArchive(entries: readonly ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let localOffset = 0;

  // Deterministic DOS timestamp: 2026-11-25 12:00:00
  const dosTime = (12 << 11) | (0 << 5) | 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 25;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.filename);
    const data = entry.data;
    const crc = computeCrc32(data);

    // Local File Header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(lfh.buffer);
    ldv.setUint32(0, 0x04034b50, true); // signature
    ldv.setUint16(4, 20, true); // version needed 2.0
    ldv.setUint16(6, 0, true); // flags
    ldv.setUint16(8, 0, true); // compression: 0 = Store
    ldv.setUint16(10, dosTime, true);
    ldv.setUint16(12, dosDate, true);
    ldv.setUint32(14, crc, true);
    ldv.setUint32(18, data.length, true); // compressed size
    ldv.setUint32(22, data.length, true); // uncompressed size
    ldv.setUint16(26, nameBytes.length, true);
    ldv.setUint16(28, 0, true); // extra length
    lfh.set(nameBytes, 30);

    localChunks.push(lfh, data);

    // Central Directory File Header (46 bytes + filename)
    const cdfh = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(cdfh.buffer);
    cdv.setUint32(0, 0x02014b50, true); // signature
    cdv.setUint16(4, 20, true); // version made by
    cdv.setUint16(6, 20, true); // version needed
    cdv.setUint16(8, 0, true); // flags
    cdv.setUint16(10, 0, true); // compression: Store
    cdv.setUint16(12, dosTime, true);
    cdv.setUint16(14, dosDate, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, data.length, true);
    cdv.setUint32(24, data.length, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true); // extra length
    cdv.setUint16(32, 0, true); // comment length
    cdv.setUint16(34, 0, true); // disk start
    cdv.setUint16(36, 0, true); // internal attrs
    cdv.setUint32(38, 0, true); // external attrs
    cdv.setUint32(42, localOffset, true); // relative offset of local header
    cdfh.set(nameBytes, 46);

    centralChunks.push(cdfh);
    localOffset += lfh.length + data.length;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054b50, true); // signature
  edv.setUint16(4, 0, true); // disk number
  edv.setUint16(6, 0, true); // start disk
  edv.setUint16(8, entries.length, true);
  edv.setUint16(10, entries.length, true);
  edv.setUint32(12, centralSize, true);
  edv.setUint32(16, localOffset, true);
  edv.setUint16(20, 0, true); // comment length

  const totalSize = localOffset + centralSize + eocd.length;
  const result = new Uint8Array(totalSize);
  let cursor = 0;
  for (const chunk of localChunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  result.set(eocd, cursor);
  return result;
}
