import { useEffect, useRef, useState } from 'react';
import {
  STAGE_SPECS,
  clamp,
  type QuantumStateSnapshot,
  type TransitionParams,
} from '../physics/quantumTransition';
import {
  CHIP_BLOCKS,
  STAGE_HARDWARE_SUBTITLES,
  hitTestChipBlock,
  type ChipArchitectureTelemetry,
  type ChipBlockId,
  type ChipViewMode,
} from '../physics/chipArchitecture';
import type { CanvasLayerOptions } from './ControlDeck';

interface QuantumCanvasStageProps {
  snapshot: QuantumStateSnapshot;
  telemetry: ChipArchitectureTelemetry;
  params: TransitionParams;
  layers: CanvasLayerOptions;
  viewMode: ChipViewMode;
  selectedBlockId: ChipBlockId;
  isPlaying: boolean;
  onChangeViewMode: (mode: ChipViewMode) => void;
  onSelectBlock: (id: ChipBlockId) => void;
  onAdjustHolonomyTheta: (theta: number) => void;
}

interface ProbeState {
  active: boolean;
  xPx: number;
  yPx: number;
  mmX: number;
  mmY: number;
  radius: number;
  angleRad: number;
}

export function QuantumCanvasStage({
  snapshot,
  telemetry,
  params,
  layers,
  viewMode,
  selectedBlockId,
  isPlaying,
  onChangeViewMode,
  onSelectBlock,
  onAdjustHolonomyTheta,
}: QuantumCanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [probe, setProbe] = useState<ProbeState>({
    active: false,
    xPx: 0,
    yPx: 0,
    mmX: 0,
    mmY: 0,
    radius: 0,
    angleRad: 0,
  });
  const isDraggingLoopRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const dirtyRef = useRef(true);

  const stateRef = useRef({
    snapshot,
    telemetry,
    params,
    layers,
    viewMode,
    selectedBlockId,
    isPlaying,
    probe,
  });
  stateRef.current = {
    snapshot,
    telemetry,
    params,
    layers,
    viewMode,
    selectedBlockId,
    isPlaying,
    probe,
  };
  dirtyRef.current = true;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    let animClock = 0;
    let width = 800;
    let height = 460;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(360, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirtyRef.current = true;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const drawXmonQubit = (
      x: number,
      y: number,
      arm: number,
      stroke: string,
      fill: string,
      phase: number,
      isDie: boolean
    ) => {
      const t = Math.max(2.6, arm * 0.36);
      ctx.save();
      ctx.translate(x, y);

      // X-mon superconducting cross geometry
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-t, -arm);
      ctx.lineTo(t, -arm);
      ctx.lineTo(t, -t);
      ctx.lineTo(arm, -t);
      ctx.lineTo(arm, t);
      ctx.lineTo(t, t);
      ctx.lineTo(t, arm);
      ctx.lineTo(-t, arm);
      ctx.lineTo(-t, t);
      ctx.lineTo(-arm, t);
      ctx.lineTo(-arm, -t);
      ctx.lineTo(-t, -t);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Josephson junction indicator + rotating microwave phase vector
      if (isDie) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-1.5, -1.5, 3, 3);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(phase) * (arm * 0.82), Math.sin(phase) * (arm * 0.82));
      ctx.stroke();

      ctx.restore();
    };

    const drawDieSubstrateAnd60Pads = (
      w: number,
      h: number,
      cx: number,
      cy: number,
      dieHalf: number,
      snap: QuantumStateSnapshot,
      mode: ChipViewMode,
      selectedBlk: ChipBlockId,
      clock: number
    ) => {
      const isDie = mode === 'die';
      // Backdrop grid
      ctx.fillStyle = isDie ? '#f8fafc' : '#ffffff';
      ctx.fillRect(0, 0, w, h);

      const step = 32;
      ctx.strokeStyle = isDie ? '#eef2f6' : '#f1f5f9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = cx % step; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = cy % step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();

      const left = cx - dieHalf;
      const top = cy - dieHalf;
      const size = dieHalf * 2;
      const chamfer = 14;

      // Chamfered 18x18 mm Silicon Interposer Die Body
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(left + chamfer, top);
      ctx.lineTo(left + size - chamfer, top);
      ctx.lineTo(left + size, top + chamfer);
      ctx.lineTo(left + size, top + size - chamfer);
      ctx.lineTo(left + size - chamfer, top + size);
      ctx.lineTo(left + chamfer, top + size);
      ctx.lineTo(left, top + size - chamfer);
      ctx.lineTo(left, top + chamfer);
      ctx.closePath();

      ctx.fillStyle = isDie ? '#ffffff' : 'rgba(248, 250, 252, 0.55)';
      ctx.fill();
      ctx.strokeStyle = selectedBlk === 'io_perimeter_60' ? '#2563eb' : '#94a3b8';
      ctx.lineWidth = selectedBlk === 'io_perimeter_60' ? 2 : 1.5;
      ctx.stroke();

      // Inner active cavity boundary (Nb ground plane frame)
      const cavityInset = 24;
      ctx.strokeStyle = isDie ? '#cbd5e1' : '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        left + cavityInset,
        top + cavityInset,
        size - cavityInset * 2,
        size - cavityInset * 2
      );

      // 4 Corner Alignment Fiducials
      const fidOffset = 13;
      const corners = [
        [left + fidOffset, top + fidOffset],
        [left + size - fidOffset, top + fidOffset],
        [left + fidOffset, top + size - fidOffset],
        [left + size - fidOffset, top + size - fidOffset],
      ];
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      corners.forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.moveTo(fx - 3.5, fy);
        ctx.lineTo(fx + 3.5, fy);
        ctx.moveTo(fx, fy - 3.5);
        ctx.lineTo(fx, fy + 3.5);
        ctx.stroke();
      });

      // 60 Calibrated 50-Ohm RF Wirebond Launch Pads (15 per edge = 60 total)
      const perEdge = 15;
      const span = size - 58;
      const startOffset = 29;
      const padW = 5.5;
      const padL = 11;
      const lockStrength = snap.stageWeights.T16;

      for (let edge = 0; edge < 4; edge++) {
        for (let i = 0; i < perEdge; i++) {
          const globalIdx = edge * perEdge + i;
          const isMajor = globalIdx % 10 === 0;
          const frac = i / (perEdge - 1);
          const pos = startOffset + frac * span;
          const pulse = 0.5 + 0.5 * Math.cos(clock * 1.5 - (globalIdx % 10) * 0.35);

          let px = 0;
          let py = 0;
          let pw = 0;
          let ph = 0;
          let tx = 0;
          let ty = 0;

          if (edge === 0) {
            px = left + pos - padW / 2;
            py = top + 3;
            pw = padW;
            ph = padL;
            tx = left + pos;
            ty = top + cavityInset;
          } else if (edge === 1) {
            px = left + size - padL - 3;
            py = top + pos - padW / 2;
            pw = padL;
            ph = padW;
            tx = left + size - cavityInset;
            ty = top + pos;
          } else if (edge === 2) {
            px = left + size - pos - padW / 2;
            py = top + size - padL - 3;
            pw = padW;
            ph = padL;
            tx = left + size - pos;
            ty = top + size - cavityInset;
          } else {
            px = left + 3;
            py = top + size - pos - padW / 2;
            pw = padL;
            ph = padW;
            tx = left + cavityInset;
            ty = top + size - pos;
          }

          if (lockStrength > 0.25) {
            ctx.fillStyle = isMajor
              ? '#2563eb'
              : `rgba(217, 119, 6, ${(0.45 + 0.45 * pulse * lockStrength).toFixed(2)})`;
          } else {
            ctx.fillStyle = isMajor ? '#d97706' : isDie ? '#cbd5e1' : '#e2e8f0';
          }
          ctx.fillRect(px, py, pw, ph);

          // Microstrip launch stub into ground plane
          ctx.strokeStyle =
            lockStrength > 0.35 && isMajor
              ? 'rgba(37, 99, 235, 0.55)'
              : 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = isMajor ? 1.2 : 0.8;
          ctx.beginPath();
          ctx.moveTo(px + pw / 2, py + ph / 2);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      }

      // Dimension callout along top edge of die
      ctx.fillStyle = '#64748b';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('DIE 18.0×18.0 mm · 60 RF I/O · 15 mK', left + 2, top - 8);

      ctx.restore();
    };

    const drawRegisterBanksT12 = (
      cx: number,
      cy: number,
      cavityHalf: number,
      alpha: number,
      snap: QuantumStateSnapshot,
      tel: ChipArchitectureTelemetry,
      showTraces: boolean,
      mode: ChipViewMode,
      selectedBlk: ChipBlockId,
      clock: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const isDie = mode === 'die';

      const sep = cavityHalf * 0.46;
      const r7 = cavityHalf * (0.28 + 0.07 * snap.sector.weight7);
      const r5 = cavityHalf * (0.28 + 0.07 * snap.sector.weight5);
      const leftX = cx - sep;
      const rightX = cx + sep;

      // Grounded Nb isolation trench down center of silicon die
      const trenchW = 10;
      ctx.fillStyle = isDie ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(cx - trenchW / 2, cy - cavityHalf * 0.84, trenchW, cavityHalf * 1.68);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy - cavityHalf * 0.86);
      ctx.lineTo(cx, cy + cavityHalf * 0.86);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#475569';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Nb TRENCH · ${tel.interBankIsolationDb.toFixed(1)} dB`, cx, cy - cavityHalf * 0.9);

      // Bank A (7Q) silicon pocket
      ctx.strokeStyle =
        selectedBlk === 'bank_a_7q' ? '#2563eb' : 'rgba(37, 99, 235, 0.35)';
      ctx.fillStyle = 'rgba(37, 99, 235, 0.04)';
      ctx.lineWidth = selectedBlk === 'bank_a_7q' ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.roundRect(leftX - r7 - 24, cy - r7 - 24, (r7 + 24) * 2, (r7 + 24) * 2, 8);
      ctx.fill();
      ctx.stroke();

      // Bank B (5Q) silicon pocket
      ctx.strokeStyle =
        selectedBlk === 'bank_b_5q' ? '#0891b2' : 'rgba(8, 145, 178, 0.35)';
      ctx.fillStyle = 'rgba(8, 145, 178, 0.04)';
      ctx.lineWidth = selectedBlk === 'bank_b_5q' ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.roundRect(rightX - r5 - 24, cy - r5 - 24, (r5 + 24) * 2, (r5 + 24) * 2, 8);
      ctx.fill();
      ctx.stroke();

      // Bank A: 7 X-mon transmons + CPW bus ring
      if (showTraces) {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(leftX, cy, r7, 0, Math.PI * 2);
        ctx.stroke();
      }
      snap.sector.modes7.forEach((m, i) => {
        const ang = (2 * Math.PI * i) / 7 - Math.PI / 2;
        const nx = leftX + Math.cos(ang) * r7;
        const ny = cy + Math.sin(ang) * r7;
        const phase = m.phase + clock * (0.55 + 0.07 * i);

        if (showTraces) {
          ctx.strokeStyle = 'rgba(37, 99, 235, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(leftX, cy);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
        drawXmonQubit(nx, ny, 7 + m.amplitude * 9, '#2563eb', '#eff6ff', phase, isDie);
      });

      // Bank B: 5 X-mon transmons + CPW bus ring
      if (showTraces) {
        ctx.strokeStyle = 'rgba(8, 145, 178, 0.30)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(rightX, cy, r5, 0, Math.PI * 2);
        ctx.stroke();
      }
      snap.sector.modes5.forEach((m, i) => {
        const ang = (2 * Math.PI * i) / 5 - Math.PI / 2;
        const nx = rightX + Math.cos(ang) * r5;
        const ny = cy + Math.sin(ang) * r5;
        const phase = m.phase - clock * (0.68 + 0.08 * i);

        if (showTraces) {
          ctx.strokeStyle = 'rgba(8, 145, 178, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rightX, cy);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
        drawXmonQubit(nx, ny, 7 + m.amplitude * 9, '#0891b2', '#ecfeff', phase, isDie);
      });

      // Bank CAD labels
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#1e3a8a';
      ctx.textAlign = 'center';
      ctx.fillText('REG-7A · BANK A (7Q)', leftX, cy + r7 + 39);
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText(`p₇=${snap.sector.weight7.toFixed(2)} · 4.92 GHz`, leftX, cy + r7 + 52);

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#164e63';
      ctx.fillText('REG-5B · BANK B (5Q)', rightX, cy + r5 + 39);
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText(`p₅=${snap.sector.weight5.toFixed(2)} · 5.52 GHz`, rightX, cy + r5 + 52);

      ctx.restore();
    };

    const drawTunableCrossbarT13 = (
      cx: number,
      cy: number,
      cavityHalf: number,
      alpha: number,
      snap: QuantumStateSnapshot,
      tel: ChipArchitectureTelemetry,
      showTraces: boolean,
      mode: ChipViewMode,
      selectedBlk: ChipBlockId,
      clock: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const isDie = mode === 'die';

      const colGap = cavityHalf * 0.56;
      const rowGap = cavityHalf * 0.42;
      const gridW = colGap;
      const gridH = rowGap * 2;
      const startX = cx - gridW / 2;
      const startY = cy - gridH / 2;

      // Flip-chip sapphire crossbar island
      ctx.fillStyle = isDie ? 'rgba(241, 245, 249, 0.85)' : 'rgba(248, 250, 252, 0.6)';
      ctx.strokeStyle = selectedBlk === 'crossbar_3x2' ? '#2563eb' : '#94a3b8';
      ctx.lineWidth = selectedBlk === 'crossbar_3x2' ? 2 : 1.2;
      ctx.beginPath();
      ctx.roundRect(startX - 54, startY - 40, gridW + 108, gridH + 80, 8);
      ctx.fill();
      ctx.stroke();

      // Fan-in microstrip traces from Bank A (west) and Bank B (east) into 3x2 crossbar
      if (showTraces) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.1;
        for (let r = 0; r < 3; r++) {
          const ny = startY + r * rowGap;
          ctx.beginPath();
          ctx.moveTo(cx - cavityHalf + 6, ny);
          ctx.lineTo(startX - 18, ny);
          ctx.moveTo(startX + colGap + 18, ny);
          ctx.lineTo(cx + cavityHalf - 6, ny);
          ctx.stroke();
        }

        // Tunable SQUID coupler buses between 3 rows and 2 columns
        const [l1, l2] = snap.tensor.schmidtValues;
        const entNorm = clamp(snap.tensor.entanglementEntropy / Math.LN2, 0, 1);

        for (let r1 = 0; r1 < 3; r1++) {
          for (let r2 = 0; r2 < 3; r2++) {
            const x1 = startX;
            const y1 = startY + r1 * rowGap;
            const x2 = startX + colGap;
            const y2 = startY + r2 * rowGap;
            const isRowMatch = r1 === r2;
            const strength = isRowMatch ? 0.3 + 0.6 * l1 : 0.1 + 0.6 * entNorm * l2;
            ctx.strokeStyle = isRowMatch
              ? `rgba(37, 99, 235, ${strength.toFixed(2)})`
              : `rgba(8, 145, 178, ${strength.toFixed(2)})`;
            ctx.lineWidth = isRowMatch ? 2.1 : 1.25;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // Diamond SQUID coupler junction at midpoint of row buses
            if (isRowMatch) {
              const mx = cx;
              const my = (y1 + y2) / 2;
              const pulse = 5 + 1.5 * Math.sin(clock * 2.4 + r1);
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = '#2563eb';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(mx, my - pulse);
              ctx.lineTo(mx + pulse, my);
              ctx.lineTo(mx, my + pulse);
              ctx.lineTo(mx - pulse, my);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
          }
        }
      }

      // 6 Logical Bus Qubit Pads (3x2)
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const nx = startX + c * colGap;
          const ny = startY + r * rowGap;
          const amp = Math.abs(snap.tensor.amplitudeMatrix[r][c]);
          const padHalf = 13 + amp * 13;

          ctx.fillStyle = c === 0 ? '#eff6ff' : '#ecfeff';
          ctx.strokeStyle = c === 0 ? '#2563eb' : '#0891b2';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(nx - padHalf, ny - padHalf * 0.72, padHalf * 2, padHalf * 1.44, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Q${r}${c}`, nx, ny - 1.5);
          ctx.fillStyle = '#475569';
          ctx.font = '400 9px "IBM Plex Mono", monospace';
          ctx.fillText(amp.toFixed(2), nx, ny + 8.5);
        }
      }

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(
        `BUS-3X2 · TUNABLE SQUID CORE  (g = ${tel.couplerExchangeMHz.toFixed(1)} MHz)`,
        cx,
        startY + gridH + 56
      );
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText(
        `2Q Gate ${tel.twoQubitGateNs.toFixed(0)} ns · λ₁=${snap.tensor.schmidtValues[0].toFixed(2)} λ₂=${snap.tensor.schmidtValues[1].toFixed(2)}`,
        cx,
        startY + gridH + 70
      );

      ctx.restore();
    };

    const drawHolonomicPoleRingT15 = (
      cx: number,
      cy: number,
      cavityHalf: number,
      alpha: number,
      snap: QuantumStateSnapshot,
      tel: ChipArchitectureTelemetry,
      showTraces: boolean,
      selectedBlk: ChipBlockId,
      clock: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      const maxR = cavityHalf * 0.84;
      const loopRadiusPx = (snap.holonomy.theta0 / Math.PI) * maxR;

      // 4 Orthogonal I/Q Cryo Flux Drive Waveguides entering from die edges
      if (showTraces) {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - cavityHalf + 6, cy);
        ctx.lineTo(cx - 14, cy);
        ctx.moveTo(cx + 14, cy);
        ctx.lineTo(cx + cavityHalf - 6, cy);
        ctx.moveTo(cx, cy - cavityHalf + 6);
        ctx.lineTo(cx, cy - 14);
        ctx.moveTo(cx, cy + 14);
        ctx.lineTo(cx, cy + cavityHalf - 6);
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('+Q FLUX', cx, cy - cavityHalf + 18);
        ctx.fillText('-Q FLUX', cx, cy + cavityHalf - 10);
        ctx.textAlign = 'left';
        ctx.fillText('-I', cx - cavityHalf + 10, cy - 6);
        ctx.textAlign = 'right';
        ctx.fillText('+I', cx + cavityHalf - 10, cy - 6);

        // Swirling tangential Berry connection flux vectors A_mu
        const rings = 3;
        for (let rIdx = 1; rIdx <= rings; rIdx++) {
          const r = (rIdx / (rings + 0.3)) * maxR;
          const count = 8 + rIdx * 4;
          for (let j = 0; j < count; j++) {
            const ang = (2 * Math.PI * j) / count + clock * 0.14;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            const ex = px - Math.sin(ang) * 10;
            const ey = py + Math.cos(ang) * 10;
            ctx.strokeStyle = 'rgba(8, 145, 178, 0.34)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
        }
      }

      // Enclosed flux zone inside C_pole
      const radGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(12, loopRadiusPx));
      radGrad.addColorStop(0, 'rgba(217, 119, 6, 0.22)');
      radGrad.addColorStop(0.65, 'rgba(8, 145, 178, 0.08)');
      radGrad.addColorStop(1, 'rgba(37, 99, 235, 0.03)');
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      snap.holonomy.loopSamples.forEach((pt, idx) => {
        const px = cx + pt.x * maxR;
        const py = cy + pt.y * maxR;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();

      // Superconducting holonomy ring trace C_pole
      ctx.strokeStyle = selectedBlk === 'flux_pole_ring' ? '#1d4ed8' : '#2563eb';
      ctx.lineWidth = selectedBlk === 'flux_pole_ring' ? 3 : 2.3;
      ctx.beginPath();
      snap.holonomy.loopSamples.forEach((pt, idx) => {
        const px = cx + pt.x * maxR;
        const py = cy + pt.y * maxR;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();

      // Orbiting microwave flux pulse packet + parallel-transport phase needle
      const samples = snap.holonomy.loopSamples;
      const frac = (clock * 0.24) % 1;
      const sampleIdx = Math.floor(frac * (samples.length - 1));
      const curPt = samples[sampleIdx];
      const curX = cx + curPt.x * maxR;
      const curY = cy + curPt.y * maxR;

      const transportedAngle = curPt.phi + curPt.accumulatedPhase;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX + Math.cos(transportedAngle) * 24, curY + Math.sin(transportedAngle) * 24);
      ctx.stroke();

      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(curX, curY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Central Josephson parametric degeneracy pole
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, cy - 4.5);
      ctx.lineTo(cx + 4.5, cy + 4.5);
      ctx.moveTo(cx + 4.5, cy - 4.5);
      ctx.lineTo(cx - 4.5, cy + 4.5);
      ctx.stroke();

      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(
        `HOL-POLE · Φ = ${tel.holonomicFluxPhi0.toFixed(3)} Φ₀  (drag radially to tune θ₀)`,
        cx,
        cy + maxR + 18
      );

      ctx.restore();
    };

    const drawNestedLatticePackageT16 = (
      cx: number,
      cy: number,
      cavityHalf: number,
      alpha: number,
      snap: QuantumStateSnapshot,
      tel: ChipArchitectureTelemetry,
      showTraces: boolean,
      selectedBlk: ChipBlockId,
      clock: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;

      const conv = snap.lattice.convergenceRatio;
      const gridHalf = cavityHalf * (0.64 - 0.04 * conv);
      const cellSize = (gridHalf * 2) / 10;
      const coreR = cavityHalf * 0.27;

      // 6 Radial Superconducting Readout/Drive Trunks from 6 Core Nodes out to 60 RF Perimeter Sectors
      if (showTraces) {
        for (let k = 0; k < 6; k++) {
          const ang = (2 * Math.PI * k) / 6 - Math.PI / 2;
          ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * coreR, cy + Math.sin(ang) * coreR);
          ctx.lineTo(cx + Math.cos(ang) * (cavityHalf * 0.96), cy + Math.sin(ang) * (cavityHalf * 0.96));
          ctx.stroke();
        }
      }

      // 10x10 = 100 Flip-Chip Nested Stabilizer Plaquettes (Squared-Square ⧈ Architecture)
      const left = cx - gridHalf;
      const top = cy - gridHalf;

      ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
      ctx.strokeStyle = selectedBlk === 'stabilizer_100' ? '#2563eb' : '#64748b';
      ctx.lineWidth = selectedBlk === 'stabilizer_100' ? 2 : 1.4;
      ctx.fillRect(left - 5, top - 5, gridHalf * 2 + 10, gridHalf * 2 + 10);
      ctx.strokeRect(left - 5, top - 5, gridHalf * 2 + 10, gridHalf * 2 + 10);

      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const dx = (c - 4.5) / 4.5;
          const dy = (r - 4.5) / 4.5;
          const dist = Math.hypot(dx, dy);
          const wave = 0.5 + 0.5 * Math.cos(dist * 4.0 - clock * 1.2);
          const intensity = clamp(0.06 + 0.25 * conv * (1 - dist * 0.42) + 0.05 * wave, 0.03, 0.36);

          ctx.fillStyle =
            (r + c) % 2 === 0
              ? `rgba(37, 99, 235, ${intensity.toFixed(2)})`
              : `rgba(8, 145, 178, ${(intensity * 0.88).toFixed(2)})`;
          ctx.fillRect(left + c * cellSize + 0.5, top + r * cellSize + 0.5, cellSize - 1, cellSize - 1);

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(left + c * cellSize, top + r * cellSize, cellSize, cellSize);
        }
      }

      // Indium bump-bond grid dots on the 4 corners of the 10x10 flip-chip interposer
      ctx.fillStyle = '#0f172a';
      [
        [left - 5, top - 5],
        [left + gridHalf * 2 + 5, top - 5],
        [left - 5, top + gridHalf * 2 + 5],
        [left + gridHalf * 2 + 5, top + gridHalf * 2 + 5],
      ].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Inner 6-Core Fixed-Point Logical Bus Hexagon
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (2 * Math.PI * k) / 6 - Math.PI / 2;
        const px = cx + Math.cos(ang) * coreR;
        const py = cy + Math.sin(ang) * coreR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        const ang = (2 * Math.PI * k) / 6 - Math.PI / 2;
        const px = cx + Math.cos(ang) * coreR;
        const py = cy + Math.sin(ang) * coreR;
        ctx.fillStyle = '#2563eb';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`CORE 6 · g*=${snap.lattice.currentCoupling.toFixed(3)}`, cx, cy - 2);
      ctx.fillStyle = '#2563eb';
      ctx.font = '500 9.5px "IBM Plex Mono", monospace';
      ctx.fillText(`Λ = ${tel.qecLambdaFactor.toFixed(2)}× QEC`, cx, cy + 12);

      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(
        `RG-100 · (6 CORE, 100 TILES, 60 RF PADS) · ε_L = ${(tel.logicalErrorRate * 100).toFixed(3)}%`,
        cx,
        top + gridHalf * 2 + 22
      );

      ctx.restore();
    };

    const drawHardwareInset = (w: number, h: number, snap: QuantumStateSnapshot) => {
      const boxW = 144;
      const boxH = 122;
      const x0 = w - boxW - 12;
      const y0 = h - boxH - 12;
      if (x0 < 24 || y0 < 24) return;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0, y0, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';

      if (snap.activeStage === 'T12') {
        ctx.fillText('ZZ CROSSTALK (12×12)', x0 + 8, y0 + 15);
        const gridPx = 88;
        const cell = gridPx / 12;
        const gx = x0 + (boxW - gridPx) / 2;
        const gy = y0 + 23;
        for (let r = 0; r < 12; r++) {
          for (let c = 0; c < 12; c++) {
            const v = snap.sector.densityBlocks[r][c];
            if (v === 0) {
              ctx.fillStyle = '#f8fafc';
            } else if (r < 7) {
              ctx.fillStyle = `rgba(37, 99, 235, ${clamp(v * 6.5, 0.14, 0.95).toFixed(2)})`;
            } else {
              ctx.fillStyle = `rgba(8, 145, 178, ${clamp(v * 6.5, 0.14, 0.95).toFixed(2)})`;
            }
            ctx.fillRect(gx + c * cell, gy + r * cell, cell - 0.5, cell - 0.5);
          }
        }
        ctx.strokeStyle = '#94a3b8';
        ctx.strokeRect(gx, gy, gridPx, gridPx);
      } else if (snap.activeStage === 'T13') {
        ctx.fillText('BUS SCHMIDT λᵢ²', x0 + 8, y0 + 15);
        const [l1, l2] = snap.tensor.schmidtValues;
        const bars = [
          { lbl: 'λ₁²', val: l1 * l1, color: '#2563eb' },
          { lbl: 'λ₂²', val: l2 * l2, color: '#0891b2' },
        ];
        bars.forEach((b, idx) => {
          const by = y0 + 35 + idx * 32;
          ctx.fillStyle = '#475569';
          ctx.fillText(`${b.lbl} = ${b.val.toFixed(3)}`, x0 + 10, by);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(x0 + 10, by + 5, boxW - 20, 7);
          ctx.fillStyle = b.color;
          ctx.fillRect(x0 + 10, by + 5, (boxW - 20) * b.val, 7);
        });
        ctx.fillStyle = '#64748b';
        ctx.fillText(`Purity = ${snap.tensor.purity.toFixed(3)}`, x0 + 10, y0 + 110);
      } else if (snap.activeStage === 'T15') {
        ctx.fillText('FLUX CAP Ω(θ₀)', x0 + 8, y0 + 15);
        const scx = x0 + boxW / 2;
        const scy = y0 + 66;
        const sr = 32;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(scx, scy, sr, 0, Math.PI * 2);
        ctx.stroke();

        const th = snap.holonomy.theta0;
        ctx.fillStyle = 'rgba(217, 119, 6, 0.25)';
        ctx.beginPath();
        ctx.arc(scx, scy, sr, -Math.PI / 2 - th, -Math.PI / 2 + th);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.fillText(`θ₀ = ${th.toFixed(2)} rad`, x0 + 10, y0 + 112);
      } else {
        ctx.fillText('QEC RG FLOW g_m→g*', x0 + 8, y0 + 15);
        const hist = snap.lattice.rgFlowHistory;
        const px0 = x0 + 12;
        const py0 = y0 + 26;
        const pw = boxW - 24;
        const ph = 66;

        const yStar = py0 + (1 - 0.6) * ph;
        ctx.strokeStyle = '#2563eb';
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(px0, yStar);
        ctx.lineTo(px0 + pw, yStar);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        hist.forEach((pt, idx) => {
          const x = px0 + (idx / Math.max(1, hist.length - 1)) * pw;
          const y = py0 + (1 - clamp(pt.coupling, 0, 1)) * ph;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.fillText(`|g−g*| = ${snap.lattice.fixedPointResidual.toFixed(4)}`, x0 + 10, y0 + 112);
      }

      ctx.restore();
    };

    const drawCrosshair = (w: number, h: number, pr: ProbeState, snap: QuantumStateSnapshot) => {
      if (!pr.active) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.32)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pr.xPx, 0);
      ctx.lineTo(pr.xPx, h);
      ctx.moveTo(0, pr.yPx);
      ctx.lineTo(w, pr.yPx);
      ctx.stroke();
      ctx.setLineDash([]);

      const label = `DIE (${pr.mmX.toFixed(1)}, ${pr.mmY.toFixed(1)}) mm  T=${snap.T.toFixed(2)}`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(12, h - 32, 234, 21, 4);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, 20, h - 18);
      ctx.restore();
    };

    let lastPaintTs = 0;
    const render = (now: number) => {
      const elapsed = now - lastPaintTs;
      const shouldPaint = dirtyRef.current || (!reducedMotion && elapsed >= 50);

      if (shouldPaint) {
        const dt = Math.min(0.08, (now - lastTs) / 1000);
        lastTs = now;
        lastPaintTs = now;
        dirtyRef.current = false;
        if (!reducedMotion) {
          animClock += dt;
        }

        const {
          snapshot: snap,
          telemetry: tel,
          layers: lyr,
          viewMode: vMode,
          selectedBlockId: selBlk,
          probe: pr,
        } = stateRef.current;

        const cx = width / 2 - (lyr.showMatrixOverlay && width > 680 ? 48 : 0);
        const cy = height / 2 + 4;
        const dieHalf = Math.min(width * 0.42, height * 0.44, 196);
        const cavityHalf = dieHalf - 26;

        drawDieSubstrateAnd60Pads(width, height, cx, cy, dieHalf, snap, vMode, selBlk, animClock);
        drawRegisterBanksT12(
          cx,
          cy,
          cavityHalf,
          snap.stageWeights.T12,
          snap,
          tel,
          lyr.showVectorField,
          vMode,
          selBlk,
          animClock
        );
        drawTunableCrossbarT13(
          cx,
          cy,
          cavityHalf,
          snap.stageWeights.T13,
          snap,
          tel,
          lyr.showVectorField,
          vMode,
          selBlk,
          animClock
        );
        drawHolonomicPoleRingT15(
          cx,
          cy,
          cavityHalf,
          snap.stageWeights.T15,
          snap,
          tel,
          lyr.showVectorField,
          selBlk,
          animClock
        );
        drawNestedLatticePackageT16(
          cx,
          cy,
          cavityHalf,
          snap.stageWeights.T16,
          snap,
          tel,
          lyr.showVectorField,
          selBlk,
          animClock
        );

        if (lyr.showMatrixOverlay) {
          drawHardwareInset(width, height, snap);
        }
        if (lyr.showCrosshair) {
          drawCrosshair(width, height, pr, snap);
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const computeDieCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const xPx = clientX - rect.left;
    const yPx = clientY - rect.top;
    const cx = rect.width / 2 - (layers.showMatrixOverlay && rect.width > 680 ? 48 : 0);
    const cy = rect.height / 2 + 4;
    const dieHalf = Math.min(rect.width * 0.42, rect.height * 0.44, 196);
    const cavityHalf = dieHalf - 26;
    const dx = xPx - cx;
    const dy = yPx - cy;
    const normX = clamp(dx / Math.max(1, dieHalf), -1.2, 1.2);
    const normY = clamp(dy / Math.max(1, dieHalf), -1.2, 1.2);
    const maxR = cavityHalf * 0.84;
    const radius = clamp(Math.hypot(dx, dy) / Math.max(1, maxR), 0, 1.2);
    const angleRad = Math.atan2(dy, dx);
    return {
      xPx,
      yPx,
      normX,
      normY,
      mmX: normX * (telemetry.dieSizeMm / 2),
      mmY: -normY * (telemetry.dieSizeMm / 2),
      radius,
      angleRad,
    };
  };

  const updateProbeFromEvent = (clientX: number, clientY: number, isDrag: boolean) => {
    const coords = computeDieCoords(clientX, clientY);
    if (!coords) return;

    setProbe({
      active: true,
      xPx: coords.xPx,
      yPx: coords.yPx,
      mmX: coords.mmX,
      mmY: coords.mmY,
      radius: coords.radius,
      angleRad: coords.angleRad,
    });

    if (isDrag && snapshot.stageWeights.T15 > 0.25) {
      const nextTheta = clamp(coords.radius * Math.PI, 0.2, 2.9);
      onAdjustHolonomyTheta(Number(nextTheta.toFixed(2)));
    }
  };

  const activeStageSpec =
    STAGE_SPECS.find((s) => s.id === snapshot.activeStage) ?? STAGE_SPECS[0];
  const activeBlockSpec =
    CHIP_BLOCKS.find((b) => b.id === selectedBlockId) ?? CHIP_BLOCKS[0];

  return (
    <section
      id="stage"
      aria-label="Quantum Chip Die Floorplan and CAD Viewport"
      className="bg-white border border-slate-200 rounded-lg flex flex-col overflow-hidden"
    >
      {/* Top 4-column tabular QPU hardware KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/70">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Logical Fidelity F(T)
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span
              data-testid="metric-revival-fidelity"
              className="text-xl font-mono font-semibold tabular-nums text-slate-900"
            >
              {(snapshot.revivalFidelity * 100).toFixed(1)}
            </span>
            <span className="text-xs font-mono text-slate-400">%</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Inter-Bank Isolation
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span
              data-testid="metric-isolation-db"
              className="text-xl font-mono font-semibold tabular-nums text-slate-900"
            >
              {telemetry.interBankIsolationDb.toFixed(1)}
            </span>
            <span className="text-xs font-mono text-slate-400">dB</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            Holonomic Flux Φ / Φ₀
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span
              data-testid="metric-flux-bias"
              className="text-xl font-mono font-semibold tabular-nums text-amber-700"
            >
              {telemetry.holonomicFluxPhi0.toFixed(3)}
            </span>
            <span className="text-xs font-mono text-slate-400">Φ₀</span>
          </div>
        </div>

        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">
            QEC Suppression Λ
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span
              data-testid="metric-qec-lambda"
              className="text-xl font-mono font-semibold tabular-nums text-blue-700"
            >
              {telemetry.qecLambdaFactor.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-400">× / rnd</span>
          </div>
        </div>
      </div>

      {/* Stage toolbar with active subsystem & Die/Schematic view switcher */}
      <div className="px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-semibold text-slate-900">
            {activeStageSpec.statusGlyph} {activeStageSpec.shortLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-800">
            {STAGE_HARDWARE_SUBTITLES[snapshot.activeStage]}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-500">
            Inspecting {activeBlockSpec.subsystemCode}
          </span>
        </div>

        <div
          role="group"
          aria-label="Die view mode"
          className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('die')}
            aria-pressed={viewMode === 'die'}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'die'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Die Floorplan
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('schematic')}
            aria-pressed={viewMode === 'schematic'}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'schematic'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Schematic
          </button>
        </div>
      </div>

      {/* Interactive High-DPI Superconducting QPU Die Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[395px] lg:min-h-[440px] w-full bg-white"
      >
        <canvas
          ref={canvasRef}
          data-testid="quantum-stage-canvas"
          data-stage={snapshot.activeStage}
          data-view-mode={viewMode}
          data-selected-block={selectedBlockId}
          data-t={snapshot.T.toFixed(2)}
          aria-label={`Superconducting QPU die floorplan at T=${snapshot.T.toFixed(2)}, ${STAGE_HARDWARE_SUBTITLES[snapshot.activeStage]}`}
          className="block w-full h-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            if (snapshot.stageWeights.T15 > 0.25) {
              isDraggingLoopRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateProbeFromEvent(e.clientX, e.clientY, true);
            }
          }}
          onPointerMove={(e) => {
            updateProbeFromEvent(e.clientX, e.clientY, isDraggingLoopRef.current);
          }}
          onPointerUp={(e) => {
            const down = pointerDownPosRef.current;
            const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99;
            if (isDraggingLoopRef.current) {
              isDraggingLoopRef.current = false;
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            if (moved < 6) {
              const coords = computeDieCoords(e.clientX, e.clientY);
              if (coords) {
                const hit = hitTestChipBlock(coords.normX, coords.normY, snapshot.activeStage);
                onSelectBlock(hit);
              }
            }
            pointerDownPosRef.current = null;
          }}
          onPointerLeave={() => {
            if (!isDraggingLoopRef.current) {
              setProbe((prev) => ({ ...prev, active: false }));
            }
          }}
        />
      </div>
    </section>
  );
}
