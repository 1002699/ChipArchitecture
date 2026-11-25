import { useEffect, useMemo, useRef, useState } from 'react';
import {
  generateWaferDieMap,
  type FabStepTelemetry,
  type WaferDieCell,
} from '../fabrication/fabProcess1000';

export type FabVisualMode = 'cross-section' | 'litho-masks' | 'wafer-map';

interface WaferCrossSectionCanvasProps {
  telemetry: FabStepTelemetry;
  isPlaying: boolean;
  visualMode: FabVisualMode;
  onChangeVisualMode: (mode: FabVisualMode) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function renderCrossSection(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  telemetry: FabStepTelemetry,
  phase: number
) {
  const cs = telemetry.crossSection;
  const step = telemetry.step.stepNumber;

  // Clinical lab canvas background with subtle engineering grid
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  const grid = 28;
  for (let gx = 0; gx < w; gx += grid) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += grid) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Left QPU Flip-Chip Stack geometry + Right 4K Cryo-AI ASIC geometry
  const padX = Math.max(24, w * 0.04);
  const leftW = Math.min(w * 0.62, w - 230);
  const leftX = padX;
  const rightX = leftX + leftW + 46;
  const rightW = Math.max(150, w - rightX - padX);

  // Dynamic vertical offset: sapphire wafer descends to meet Si interposer during M08 flip-chip bond
  const bondLerp = cs.flipChipBonded;
  const baseSiY = Math.round(h * 0.56);
  const siH = 70;
  const bumpH = Math.max(0, cs.indiumBumpHeightUm * 4.0);
  const gapUnbonded = 66;
  const currentGap = gapUnbonded * (1 - bondLerp) + 28 * bondLerp;

  const nbH = Math.max(0, (cs.nbGroundThicknessNm / 200) * 18);
  const sapphireH = 58;
  const sapphireY = baseSiY - currentGap - nbH - sapphireH;

  // 1. Cryoperm-10 & OFHC Copper 15 mK Cavity Enclosure (M09+)
  if (cs.copperCavityProgress > 0.02) {
    const p = cs.copperCavityProgress;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 1.15);

    // Outer Cryoperm-10 magnetic shield frame
    if (p > 0.65) {
      drawRoundedRect(
        ctx,
        leftX - 14,
        sapphireY - 22,
        leftW + 28,
        baseSiY + siH - sapphireY + 56,
        10
      );
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#475569';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(
        'CRYOPERM-10 DUAL MAGNETIC SHIELD · < 0.5 mG',
        leftX,
        sapphireY - 28
      );
    }

    // Gold-plated OFHC Copper base plate under Si interposer
    const cuY = baseSiY + siH + 2;
    drawRoundedRect(ctx, leftX - 6, cuY, leftW + 12, 22, 4);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'GOLD-PLATED OFHC COPPER 15 mK CAVITY · 60× 50 Ω RF LAUNCHES',
      leftX + leftW / 2,
      cuY + 14.5
    );
    ctx.textAlign = 'left';

    // 60x Al-Si RF wirebonds arching from copper PCB edge onto Si interposer
    if (p > 0.45) {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        const startX = side < 0 ? leftX - 4 : leftX + leftW + 4;
        const endX = side < 0 ? leftX + 18 : leftX + leftW - 18;
        ctx.beginPath();
        ctx.moveTo(startX, cuY + 4);
        ctx.quadraticCurveTo(
          (startX + endX) / 2,
          baseSiY + siH - 22,
          endX,
          baseSiY + siH - 3
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 2. Intrinsic Silicon Interposer + Nb-Lined TSVs (M06+)
  if (cs.siInterposerProgress > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, cs.siInterposerProgress * 1.2);
    drawRoundedRect(ctx, leftX, baseSiY, leftW, siH, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Nb-lined TSVs drilling top-to-bottom through Si
    if (cs.tsvFillProgress > 0.02) {
      const tsvPositions = [0.1, 0.28, 0.72, 0.9];
      const drillH = siH * cs.tsvFillProgress;
      for (const frac of tsvPositions) {
        const vx = leftX + leftW * frac;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(vx - 8, baseSiY, 16, drillH);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx - 8, baseSiY);
        ctx.lineTo(vx - 8, baseSiY + drillH);
        ctx.moveTo(vx + 8, baseSiY);
        ctx.lineTo(vx + 8, baseSiY + drillH);
        ctx.stroke();

        if (cs.tsvFillProgress > 0.65) {
          ctx.fillStyle = '#1e293b';
          ctx.font = '600 8.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('TSV', vx, baseSiY + siH / 2 + 3);
        }
      }
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Intrinsic Si Interposer · 10×10 Stabilizer Routing',
      leftX + leftW / 2,
      baseSiY + 32
    );
    ctx.fillStyle = '#475569';
    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillText(
      `ρ > 10 kΩ·cm · Nb TSV Fill ${Math.round(cs.tsvFillProgress * 100)}%`,
      leftX + leftW / 2,
      baseSiY + 50
    );
    ctx.textAlign = 'left';
    ctx.restore();
  } else {
    // Placeholder guide showing where interposer will dock later
    drawRoundedRect(ctx, leftX, baseSiY, leftW, siH, 4);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Si Interposer & 10×10 TSV Array — Fabricated in Module M06 (Steps 441–535)',
      leftX + leftW / 2,
      baseSiY + 41
    );
    ctx.textAlign = 'left';
  }

  // 3. Superconducting Indium Micro-Bumps (M08+)
  if (bumpH > 0.5) {
    const bumpFracs = [0.08, 0.2, 0.33, 0.67, 0.8, 0.92];
    for (const frac of bumpFracs) {
      const bx = leftX + leftW * frac;
      const topAnchor = sapphireY + sapphireH + nbH;
      const drawH = bondLerp > 0.1 ? currentGap : Math.min(bumpH, currentGap - 4);
      const drawY = bondLerp > 0.1 ? topAnchor : baseSiY - drawH;

      drawRoundedRect(ctx, bx - 9, drawY, 18, Math.max(8, drawH), 4);
      ctx.fillStyle = '#0891b2';
      ctx.fill();
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('In', bx, drawY + Math.max(8, drawH) / 2 + 3);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillText(
      bondLerp >= 0.95
        ? '7.0 μm Vacuum Cavity · Bonded'
        : `In Pillars ${cs.indiumBumpHeightUm.toFixed(1)} μm`,
      leftX + leftW / 2,
      baseSiY - currentGap / 2 + 3
    );
    ctx.textAlign = 'left';
  }

  // 4. C-Plane Sapphire Qubit Carrier Wafer (M01+)
  drawRoundedRect(ctx, leftX, sapphireY, leftW, sapphireH, 4);
  ctx.fillStyle = cs.sapphirePrepared > 0.5 ? '#eff6ff' : '#f1f5f9';
  ctx.fill();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Surface cleaning/anneal sweep animation during M01
  if (step <= 70) {
    const sweepX = leftX + ((step / 70) * leftW);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.12)';
    ctx.fillRect(leftX, sapphireY, sweepX - leftX, sapphireH);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sweepX, sapphireY - 6);
    ctx.lineTo(sweepX, sapphireY + sapphireH + 6);
    ctx.stroke();
  }

  ctx.fillStyle = '#1e3a8a';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'C-Plane Sapphire Qubit Carrier Wafer (525 μm)',
    leftX + leftW / 2,
    sapphireY + 21
  );
  ctx.fillStyle = '#3b82f6';
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    `tan δ < 10⁻⁶ · Ra < 0.25 nm · Surface Conditioning ${Math.round(cs.sapphirePrepared * 100)}%`,
    leftX + leftW / 2,
    sapphireY + 37
  );
  ctx.textAlign = 'left';

  // 5. 200 nm Nb/Ta Base Metalization, Isolation Trench, 3x2 Bus & Al/AlOx/Al Josephson Junction
  if (nbH > 0.5) {
    const nbY = sapphireY + sapphireH;
    const trenchW = cs.isolationTrenchDepth > 0 ? 16 : 0;
    const centerGap = leftW * 0.14;
    const seg1W = leftW * 0.34 - trenchW / 2;

    // Bank A (7Q) Nb ground & X-mon pad
    ctx.fillStyle = '#334155';
    ctx.fillRect(leftX, nbY, seg1W, nbH);

    // Deep isolation trench between Bank A and central 3x2 bus
    if (cs.isolationTrenchDepth > 0) {
      const tx = leftX + seg1W;
      const recess = 8 * cs.isolationTrenchDepth;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx, sapphireY + sapphireH - recess, trenchW, recess + nbH);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, sapphireY + sapphireH - recess, trenchW, recess + nbH);
    }

    // 3x2 SQUID Coupler Pads (cobalt blue)
    const busLeftX = leftX + seg1W + trenchW;
    const busPadW = (leftW - 2 * (seg1W + trenchW) - centerGap) / 2;
    ctx.fillStyle = cs.squidBusProgress > 0.1 ? '#2563eb' : '#334155';
    ctx.fillRect(busLeftX, nbY, busPadW, nbH);
    ctx.fillRect(busLeftX + busPadW + centerGap, nbY, busPadW, nbH);

    // Bank B (5Q) Nb ground
    const rightSegX = leftX + leftW - seg1W;
    ctx.fillStyle = '#334155';
    ctx.fillRect(rightSegX, nbY, seg1W, nbH);

    // Al/AlOx/Al Josephson Junction Bridge (120 nm golden-amber in center gap)
    if (cs.jjBridgeProgress > 0.02) {
      const jjX = busLeftX + busPadW;
      const jjW = centerGap * cs.jjBridgeProgress;
      ctx.fillStyle = '#d97706';
      ctx.fillRect(jjX + (centerGap - jjW) / 2, nbY + nbH * 0.28, jjW, nbH * 0.45);
      // 1.5 nm AlOx tunnel barrier highlight
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(jjX + centerGap / 2 - 1.5, nbY + nbH * 0.25, 3, nbH * 0.5);
    }

    // Active 100 keV E-Beam / Shadow Evaporation cone during M04
    if (cs.activeEblBeam) {
      const jjCenterX = leftX + leftW / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.beginPath();
      ctx.moveTo(jjCenterX - 34, nbY + nbH + 38);
      ctx.lineTo(jjCenterX - 4, nbY + nbH);
      ctx.lineTo(jjCenterX + 4, nbY + nbH);
      ctx.lineTo(jjCenterX + 34, nbY + nbH + 38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(jjCenterX - 22, nbY + nbH + 36);
      ctx.lineTo(jjCenterX, nbY + nbH);
      ctx.moveTo(jjCenterX + 22, nbY + nbH + 36);
      ctx.lineTo(jjCenterX, nbY + nbH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b45309';
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('±28° SHADOW EVAP / 100 keV EBL', jjCenterX, nbY + nbH + 52);
      ctx.restore();
    }

    // Superconducting CPW Airbridges (M05+)
    if (cs.airbridgeProgress > 0.05) {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.2;
      const archXs = [leftX + leftW * 0.26, leftX + leftW * 0.74];
      for (const ax of archXs) {
        ctx.beginPath();
        ctx.moveTo(ax - 16, nbY + nbH);
        ctx.quadraticCurveTo(
          ax,
          nbY + nbH + 15 * cs.airbridgeProgress,
          ax + 16,
          nbY + nbH
        );
        ctx.stroke();
      }
    }
  }

  // 6. Right-Side 4 K 28 nm FD-SOI Cryo-AI ASIC Stack (M07+)
  const cmosY = h * 0.25;
  const cmosH = 195;
  drawRoundedRect(ctx, rightX, cmosY, rightW, cmosH, 7);
  ctx.fillStyle = cs.cryoCmosLayerCount > 0 ? '#ffffff' : '#f1f5f9';
  ctx.fill();
  ctx.strokeStyle = cs.cryoCmosLayerCount > 0 ? '#4f46e5' : '#cbd5e1';
  ctx.lineWidth = cs.cryoCmosLayerCount > 0 ? 1.6 : 1;
  ctx.stroke();

  ctx.fillStyle = cs.cryoCmosLayerCount > 0 ? '#312e81' : '#94a3b8';
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('4 K Cryo-AI ASIC', rightX + rightW / 2, cmosY + 22);
  ctx.fillStyle = cs.cryoCmosLayerCount > 0 ? '#4f46e5' : '#94a3b8';
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    `28 nm FD-SOI · BEOL M${cs.cryoCmosLayerCount}/8`,
    rightX + rightW / 2,
    cmosY + 38
  );

  // Draw UTBB-SOI substrate + 8 progressive Copper BEOL metal layers M1..M8
  const stackPad = 14;
  const stackW = rightW - stackPad * 2;
  const feolY = cmosY + cmosH - 34;
  drawRoundedRect(ctx, rightX + stackPad, feolY, stackW, 20, 3);
  ctx.fillStyle = step >= 536 ? '#e0e7ff' : '#e2e8f0';
  ctx.fill();
  ctx.strokeStyle = step >= 536 ? '#6366f1' : '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = step >= 536 ? '#3730a3' : '#94a3b8';
  ctx.font = '600 8.5px "IBM Plex Mono", monospace';
  ctx.fillText('UTBB-SOI 4K-Vt FEOL', rightX + rightW / 2, feolY + 13);

  for (let m = 1; m <= 8; m++) {
    const ly = feolY - m * 14 - 4;
    const built = m <= cs.cryoCmosLayerCount;
    ctx.fillStyle = built ? (m >= 7 ? '#d97706' : '#4f46e5') : '#f1f5f9';
    ctx.globalAlpha = built ? 0.85 : 0.45;
    ctx.fillRect(rightX + stackPad + 4, ly, stackW - 8, 8);
    ctx.globalAlpha = 1;
    if (built && (m === 1 || m === 4 || m === 8)) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 7.5px "IBM Plex Mono", monospace';
      ctx.fillText(
        m === 8 ? 'M8 POWER/IO' : m === 4 ? 'M4 64-MAC AI' : 'M1 SRAM',
        rightX + rightW / 2,
        ly + 6.5
      );
    }
  }
  ctx.textAlign = 'left';

  // 7. Superconducting NbTi Cryo-Flex Coax Bridge (M10+) & Live QEC Pulses (M11–M12)
  if (cs.cryoFlexProgress > 0.05) {
    const startX = leftX + leftW + 6;
    const startY = baseSiY + siH * 0.45;
    const endX = rightX;
    const endY = cmosY + cmosH * 0.56;

    const drawLink = (dy: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(startX, startY + dy);
      ctx.bezierCurveTo(
        startX + 24,
        startY + dy,
        endX - 24,
        endY + dy,
        endX,
        endY + dy
      );
      ctx.stroke();
    };
    drawLink(-8, '#2563eb');
    drawLink(8, '#0891b2');

    // Animated syndrome & feedback pulse packets when calibrated
    if (cs.rfCalibrationActive) {
      const tPulse = (phase * 0.8) % 1;
      const px = startX + (endX - startX) * tPulse;
      const py = startY + (endY - startY) * tPulse;
      ctx.fillStyle = cs.qecLoopActive ? '#059669' : '#2563eb';
      ctx.beginPath();
      ctx.arc(px, py - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      const pxBack = endX - (endX - startX) * tPulse;
      const pyBack = endY - (endY - startY) * tPulse;
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(pxBack, pyBack + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0e7490';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NbTi', (startX + endX) / 2, Math.min(startY, endY) - 16);
    ctx.fillText('Flex', (startX + endX) / 2, Math.min(startY, endY) - 6);
    ctx.textAlign = 'left';
  }

  // Top-left & Top-right calibrated instrument overlays
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${telemetry.step.code} · ${telemetry.module.id} ${telemetry.module.shortName.toUpperCase()}`,
    16,
    22
  );

  ctx.textAlign = 'right';
  const thermalLabel =
    cs.thermalStageK < 1
      ? `STAGE: ${(cs.thermalStageK * 1000).toFixed(1)} mK MXC`
      : `STAGE: ${cs.thermalStageK.toFixed(0)} K`;
  ctx.fillStyle = cs.thermalStageK < 1 ? '#059669' : '#2563eb';
  ctx.fillText(thermalLabel, w - 16, 22);
  ctx.textAlign = 'left';

  // Bottom legend strip
  const legY = h - 16;
  const legendItems = [
    { color: '#334155', label: 'Nb 200nm' },
    { color: '#2563eb', label: '3×2 Bus' },
    { color: '#d97706', label: 'Al/AlOₓ JJ' },
    { color: '#0891b2', label: 'In Bumps' },
    { color: '#4f46e5', label: '28nm Cryo-AI' },
  ];
  let lx = 16;
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.fillRect(lx, legY - 8, 9, 9);
    ctx.fillStyle = '#475569';
    ctx.fillText(item.label, lx + 13, legY);
    lx += ctx.measureText(item.label).width + 28;
  }
}

function renderLithoMasks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  telemetry: FabStepTelemetry,
  phase: number
) {
  const cs = telemetry.crossSection;
  const step = telemetry.step.stepNumber;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  const dieSize = Math.min(w - 250, h - 76, 368);
  const dieX = Math.max(24, (w - 210 - dieSize) / 2);
  const dieY = Math.max(36, (h - dieSize) / 2 + 8);

  // 18x18 mm Die Reticle Frame
  drawRoundedRect(ctx, dieX, dieY, dieSize, dieSize, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // M06: 10x10 RG-100 Nested Stabilizer Plaquette Grid
  if (cs.siInterposerProgress > 0.05) {
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.55 * cs.siInterposerProgress;
    const inset = dieSize * 0.1;
    const inner = dieSize - inset * 2;
    const cell = inner / 10;
    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 0.8;
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(dieX + inset + i * cell, dieY + inset);
      ctx.lineTo(dieX + inset + i * cell, dieY + inset + inner);
      ctx.moveTo(dieX + inset, dieY + inset + i * cell);
      ctx.lineTo(dieX + inset + inner, dieY + inset + i * cell);
      ctx.stroke();
    }
    ctx.restore();
  }

  // M02: 7Q Bank A (left) and 5Q Bank B (right) X-Mon Crosses + Deep Isolation Trench
  if (cs.nbGroundThicknessNm > 10) {
    const drawXmon = (cx: number, cy: number, arm: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();
    };

    const bankACoords = [
      [0.22, 0.24],
      [0.22, 0.41],
      [0.22, 0.59],
      [0.22, 0.76],
      [0.34, 0.32],
      [0.34, 0.5],
      [0.34, 0.68],
    ];
    for (const [fx, fy] of bankACoords) {
      drawXmon(dieX + dieSize * fx, dieY + dieSize * fy, dieSize * 0.032, '#1e293b');
    }

    const bankBCoords = [
      [0.78, 0.26],
      [0.78, 0.5],
      [0.78, 0.74],
      [0.66, 0.38],
      [0.66, 0.62],
    ];
    for (const [fx, fy] of bankBCoords) {
      drawXmon(dieX + dieSize * fx, dieY + dieSize * fy, dieSize * 0.032, '#334155');
    }

    // Isolation trench vertical moat
    if (cs.isolationTrenchDepth > 0.05) {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(dieX + dieSize * 0.42, dieY + dieSize * 0.14);
      ctx.lineTo(dieX + dieSize * 0.42, dieY + dieSize * 0.86);
      ctx.moveTo(dieX + dieSize * 0.58, dieY + dieSize * 0.14);
      ctx.lineTo(dieX + dieSize * 0.58, dieY + dieSize * 0.86);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // M03: Central 3x2 SQUID Tunable-Coupler Core & HOL-POLE Flux Ring
  const cx = dieX + dieSize * 0.5;
  const cy = dieY + dieSize * 0.5;
  if (cs.squidBusProgress > 0.05) {
    ctx.strokeStyle = '#2563eb';
    ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
    ctx.lineWidth = 1.6;
    const rows = 3;
    const cols = 2;
    const gap = dieSize * 0.095;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = cx + (c - 0.5) * gap;
        const by = cy + (r - 1) * gap;
        drawRoundedRect(ctx, bx - 9, by - 9, 18, 18, 3);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (cs.holonomyRingProgress > 0.05) {
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, dieSize * 0.175, 0, Math.PI * 2 * cs.holonomyRingProgress);
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // M04: EBL Josephson Junction Markers (12Q + 9 SQUIDs)
  if (cs.jjBridgeProgress > 0.05) {
    ctx.fillStyle = '#d97706';
    const pts = 21;
    const visiblePts = Math.floor(pts * cs.jjBridgeProgress);
    for (let i = 0; i < visiblePts; i++) {
      const ang = (i / pts) * Math.PI * 2;
      const rad = i < 12 ? dieSize * 0.31 : dieSize * 0.11;
      ctx.fillRect(cx + Math.cos(ang) * rad - 2.5, cy + Math.sin(ang) * rad - 2.5, 5, 5);
    }
  }

  // M08/M09: 60 Perimeter 50 Ohm RF Wirebond Pads (15 per edge)
  const padActive = step >= 110;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 15; i++) {
      const frac = 0.09 + (i / 14) * 0.82;
      let px = dieX;
      let py = dieY;
      if (side === 0) {
        px = dieX + dieSize * frac;
        py = dieY + 4;
      } else if (side === 1) {
        px = dieX + dieSize - 8;
        py = dieY + dieSize * frac;
      } else if (side === 2) {
        px = dieX + dieSize * frac;
        py = dieY + dieSize - 8;
      } else {
        px = dieX + 4;
        py = dieY + dieSize * frac;
      }
      ctx.fillStyle =
        cs.copperCavityProgress > 0.45
          ? '#d97706'
          : padActive
            ? '#64748b'
            : '#e2e8f0';
      ctx.fillRect(px, py, 4, 4);
    }
  }

  // Active litho stepper scan line during lithography/etch steps
  if (
    telemetry.step.operationType === 'Lithography' ||
    telemetry.step.operationType === 'Etch'
  ) {
    const scanY = dieY + ((phase * 0.6 + (step % 40) / 40) % 1) * dieSize;
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dieX, scanY);
    ctx.lineTo(dieX + dieSize, scanY);
    ctx.stroke();
  }

  // Right-side Reticle Mask Stack Checklist
  const listX = dieX + dieSize + 24;
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Reticle Mask Stack (18×18 mm)', listX, dieY + 14);

  const maskLayers = [
    { code: 'L01', label: 'Nb Ground & 7Q⊕5Q', active: cs.nbGroundThicknessNm > 0, color: '#1e293b' },
    { code: 'L02', label: 'T=12 Isolation Trench', active: cs.isolationTrenchDepth > 0, color: '#0284c7' },
    { code: 'L03', label: '3×2 SQUID Bus Pads', active: cs.squidBusProgress > 0, color: '#2563eb' },
    { code: 'L04', label: 'HOL-POLE Flux Ring', active: cs.holonomyRingProgress > 0, color: '#d97706' },
    { code: 'L05', label: '100keV EBL Al/AlOₓ JJ', active: cs.jjBridgeProgress > 0, color: '#b45309' },
    { code: 'L06', label: 'CPW Airbridges', active: cs.airbridgeProgress > 0, color: '#0ea5e9' },
    { code: 'L07', label: '10×10 Si TSV Interposer', active: cs.siInterposerProgress > 0, color: '#0891b2' },
    { code: 'L08', label: '10μm Indium Bumps', active: cs.indiumBumpHeightUm > 0, color: '#0d9488' },
    { code: 'L09', label: '60× RF Launch Bonds', active: cs.copperCavityProgress > 0.45, color: '#d97706' },
  ];

  maskLayers.forEach((ml, i) => {
    const ry = dieY + 38 + i * 26;
    ctx.fillStyle = ml.active ? ml.color : '#e2e8f0';
    ctx.fillRect(listX, ry - 8, 10, 10);
    ctx.fillStyle = ml.active ? '#0f172a' : '#94a3b8';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillText(ml.code, listX + 16, ry);
    ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ml.label, listX + 44, ry);
  });

  // Top title readout
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillText(
    `MASK LAYER VIEW · ${telemetry.step.code} (${telemetry.step.targetLayer})`,
    16,
    22
  );
}

function renderWaferMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  telemetry: FabStepTelemetry,
  dies: readonly WaferDieCell[],
  selectedDieId: string | null
) {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  const radius = Math.min((w - 240) / 2, (h - 60) / 2);
  const cx = Math.max(radius + 26, (w - 210) / 2);
  const cy = h / 2 + 8;

  // 150 mm Sapphire/Si Wafer Disk with primary orientation flat at bottom
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Notch/flat accent
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.24, cy + radius - 2);
  ctx.lineTo(cx + radius * 0.24, cy + radius - 2);
  ctx.stroke();
  ctx.restore();

  const pitch = (radius * 1.72) / 7;
  const cellSize = pitch * 0.86;

  let passCount = 0;
  let marginalCount = 0;
  let defectCount = 0;

  for (const d of dies) {
    if (d.status === 'pass') passCount++;
    else if (d.status === 'marginal') marginalCount++;
    else if (d.status === 'defect') defectCount++;

    const dx = cx + (d.col - 3) * pitch - cellSize / 2;
    const dy = cy + (d.row - 3) * pitch - cellSize / 2;

    let fill = '#e2e8f0';
    let stroke = '#cbd5e1';
    let textColor = '#475569';
    if (d.status === 'pass') {
      fill = d.isWitness ? '#dbeafe' : '#dcfce7';
      stroke = d.isWitness ? '#2563eb' : '#16a34a';
      textColor = d.isWitness ? '#1e40af' : '#166534';
    } else if (d.status === 'marginal') {
      fill = '#fef3c7';
      stroke = '#d97706';
      textColor = '#92400e';
    } else if (d.status === 'defect') {
      fill = '#fee2e2';
      stroke = '#dc2626';
      textColor = '#991b1b';
    }

    drawRoundedRect(ctx, dx, dy, cellSize, cellSize, 3);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = d.id === selectedDieId ? '#0f172a' : stroke;
    ctx.lineWidth = d.id === selectedDieId ? 2.2 : 1.1;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '600 8px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(d.isWitness ? 'WIT' : d.id, dx + cellSize / 2, dy + cellSize / 2 + 3);
  }
  ctx.textAlign = 'left';

  // Right-side Parametric Wafer Summary
  const infoX = cx + radius + 28;
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('150 mm Wafer Yield Map', infoX, cy - radius + 18);

  ctx.fillStyle = '#475569';
  ctx.font = '500 9.5px "IBM Plex Mono", monospace';
  ctx.fillText(`Step ${telemetry.step.stepNumber} / 1000`, infoX, cy - radius + 36);
  ctx.fillText(`Candidate Dies: ${dies.length}`, infoX, cy - radius + 54);
  ctx.fillText(`Compound Yield: ${telemetry.cumulativeYieldPct.toFixed(1)}%`, infoX, cy - radius + 72);

  const stats = [
    { glyph: '●', label: `PASS (${passCount})`, color: '#15803d' },
    { glyph: '▲', label: `MARGINAL (${marginalCount})`, color: '#b45309' },
    { glyph: '✖', label: `DEFECT (${defectCount})`, color: '#b91c1c' },
    { glyph: '■', label: 'WITNESS COUPON (4)', color: '#1d4ed8' },
  ];
  stats.forEach((st, i) => {
    const sy = cy - radius + 106 + i * 22;
    ctx.fillStyle = st.color;
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText(`${st.glyph} ${st.label}`, infoX, sy);
  });

  const activeDie =
    dies.find((d) => d.id === selectedDieId) ?? dies[Math.floor(dies.length / 2)];
  if (activeDie) {
    const boxY = cy + 32;
    drawRoundedRect(ctx, infoX, boxY, Math.max(150, w - infoX - 18), 84, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText(
      `INSPECTING DIE ${activeDie.id}${activeDie.isWitness ? ' (WIT)' : ''}`,
      infoX + 10,
      boxY + 20
    );
    ctx.fillStyle = '#475569';
    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.fillText(
      `JJ Rn Δ: ${activeDie.rnDeviationPct >= 0 ? '+' : ''}${activeDie.rnDeviationPct.toFixed(2)}%`,
      infoX + 10,
      boxY + 40
    );
    ctx.fillText(`Est. T₂: ${activeDie.predictedT2Us} μs`, infoX + 10, boxY + 57);
    ctx.fillText(`Bin: ${activeDie.status.toUpperCase()}`, infoX + 10, boxY + 74);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  ctx.fillText('150 mm WAFER LOT #QRA-6-100-60 · 18×18 mm RETICLE', 16, 22);
}

export function WaferCrossSectionCanvas({
  telemetry,
  isPlaying,
  visualMode,
  onChangeVisualMode,
}: WaferCrossSectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedDieId, setSelectedDieId] = useState<string | null>('D19');
  const phaseRef = useRef<number>(0);

  const waferDies = useMemo(
    () => generateWaferDieMap(telemetry.step.stepNumber),
    [telemetry.step.stepNumber]
  );

  // Render on demand; gently animate only when actively playing or when 15mK QEC loop pulses are active
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const paint = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      if (visualMode === 'cross-section') {
        renderCrossSection(ctx, rect.width, rect.height, telemetry, phaseRef.current);
      } else if (visualMode === 'litho-masks') {
        renderLithoMasks(ctx, rect.width, rect.height, telemetry, phaseRef.current);
      } else {
        renderWaferMap(ctx, rect.width, rect.height, telemetry, waferDies, selectedDieId);
      }
      ctx.restore();
    };

    paint();

    const onResize = () => paint();
    window.addEventListener('resize', onResize);

    if (!isPlaying) {
      return () => window.removeEventListener('resize', onResize);
    }

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      if (now - lastTs >= 60) {
        phaseRef.current += (now - lastTs) / 1000;
        lastTs = now;
        paint();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(rafId);
    };
  }, [telemetry, visualMode, isPlaying, waferDies, selectedDieId]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (visualMode !== 'wafer-map') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const radius = Math.min((rect.width - 240) / 2, (rect.height - 60) / 2);
    const cx = Math.max(radius + 26, (rect.width - 210) / 2);
    const cy = rect.height / 2 + 8;
    const pitch = (radius * 1.72) / 7;
    const half = (pitch * 0.86) / 2;

    for (const d of waferDies) {
      const dx = cx + (d.col - 3) * pitch;
      const dy = cy + (d.row - 3) * pitch;
      if (Math.abs(x - dx) <= half && Math.abs(y - dy) <= half) {
        setSelectedDieId(d.id);
        return;
      }
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Interactive Wafer Fabrication &amp; Layer Simulator
          </h2>
          <p className="text-xs text-slate-500">
            Visual build state compiled from Step {telemetry.step.stepNumber} of 1,000
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Fabrication visual viewport mode"
          className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md"
        >
          {(
            [
              { id: 'cross-section', label: 'Cross-Section Stack' },
              { id: 'litho-masks', label: 'Die Litho Masks' },
              { id: 'wafer-map', label: 'Wafer Yield Map' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={visualMode === tab.id}
              onClick={() => onChangeVisualMode(tab.id)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                visualMode === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex-1 min-h-[340px] lg:min-h-[390px] w-full">
        <canvas
          ref={canvasRef}
          data-testid="fab-wafer-canvas"
          data-visual-mode={visualMode}
          data-step={telemetry.step.stepNumber}
          onClick={handleCanvasClick}
          className={`w-full h-full block ${visualMode === 'wafer-map' ? 'cursor-crosshair' : 'cursor-default'}`}
        />
      </div>
    </section>
  );
}
