import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { GdsLayerSpec } from '../eda/tapeoutCompiler';
import type { MaskPolygon, MaskTextLabel } from '../eda/gdsOasisBinary';

interface GdsMaskViewerCanvasProps {
  dieSizeUm: number;
  layers: readonly GdsLayerSpec[];
  polygons: readonly MaskPolygon[];
  texts: readonly MaskTextLabel[];
  visibleLayers: ReadonlySet<number>;
  streamFormat: 'gds' | 'oas';
}

interface HoverInfo {
  xUm: number;
  yUm: number;
  polygon?: MaskPolygon;
  layerName?: string;
}

export function GdsMaskViewerCanvas({
  dieSizeUm,
  layers,
  polygons,
  texts,
  visibleLayers,
  streamFormat,
}: GdsMaskViewerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const layerMap = useMemo(() => {
    const map = new Map<number, GdsLayerSpec>();
    for (const l of layers) map.set(l.layer, l);
    return map;
  }, [layers]);

  const activePolygons = useMemo(
    () => polygons.filter((p) => visibleLayers.has(p.layer)),
    [polygons, visibleLayers]
  );

  const activeVertexCount = useMemo(
    () => activePolygons.reduce((sum, p) => sum + p.points.length, 0),
    [activePolygons]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width));
    const cssH = Math.max(360, Math.round(rect.height));

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clinical CAD canvas background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, cssW, cssH);

    const padLeft = 56;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 42;
    const availW = cssW - padLeft - padRight;
    const availH = cssH - padTop - padBottom;
    const baseSize = Math.min(availW, availH);
    const originX = padLeft + (availW - baseSize) / 2;
    const originY = padTop + (availH - baseSize) / 2;

    // Reticle viewport clip
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(originX, originY, baseSize, baseSize);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(originX + 0.5, originY + 0.5, baseSize - 1, baseSize - 1);

    // Subtle 1.8 mm reticle grid
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    const gridSteps = 10;
    for (let i = 1; i < gridSteps; i++) {
      const gx = originX + (baseSize * i) / gridSteps;
      const gy = originY + (baseSize * i) / gridSteps;
      ctx.beginPath();
      ctx.moveTo(gx, originY);
      ctx.lineTo(gx, originY + baseSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(originX, gy);
      ctx.lineTo(originX + baseSize, gy);
      ctx.stroke();
    }

    // Apply zoom centered on die midpoint (9000, 9000 um)
    ctx.beginPath();
    ctx.rect(originX, originY, baseSize, baseSize);
    ctx.clip();

    const toScreenX = (umX: number) => {
      const norm = (umX - dieSizeUm / 2) / dieSizeUm;
      return originX + baseSize / 2 + norm * baseSize * zoom;
    };
    const toScreenY = (umY: number) => {
      // Flip Y so GDSII (0,0) is bottom-left as in KLayout/Calibre
      const norm = (umY - dieSizeUm / 2) / dieSizeUm;
      return originY + baseSize / 2 - norm * baseSize * zoom;
    };

    // Draw polygons in layer stack order (L10 seal -> L1 Nb -> L4 TSV -> L5 In -> L6 CMOS -> L3 AB -> L2 JJ -> L7 Pads)
    const drawOrder = [10, 1, 6, 4, 5, 3, 7, 2];
    const orderRank = new Map<number, number>(drawOrder.map((l, idx) => [l, idx]));
    const sortedPolys = [...activePolygons].sort(
      (a, b) => (orderRank.get(a.layer) ?? 99) - (orderRank.get(b.layer) ?? 99)
    );

    for (const poly of sortedPolys) {
      const spec = layerMap.get(poly.layer);
      if (!spec || poly.points.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < poly.points.length; i++) {
        const sx = toScreenX(poly.points[i].x);
        const sy = toScreenY(poly.points[i].y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = spec.color;
      ctx.fill();
      ctx.strokeStyle = spec.strokeColor;
      ctx.lineWidth = poly.layer === 2 ? 1.2 : 0.85;
      ctx.stroke();
    }

    // Highlight hovered polygon
    if (hoverInfo?.polygon) {
      const p = hoverInfo.polygon;
      ctx.beginPath();
      for (let i = 0; i < p.points.length; i++) {
        const sx = toScreenX(p.points[i].x);
        const sy = toScreenY(p.points[i].y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw GDSII TEXT annotations when Layer 10 is enabled
    if (visibleLayers.has(10)) {
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const txt of texts) {
        const sx = toScreenX(txt.x);
        const sy = toScreenY(txt.y);
        const metrics = ctx.measureText(txt.text);
        const tw = metrics.width + 8;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.fillRect(sx - tw / 2, sy - 7, tw, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(txt.text, sx, sy);
      }
    }

    // Crosshair lines on hover
    if (hoverInfo) {
      const hx = toScreenX(hoverInfo.xUm);
      const hy = toScreenY(hoverInfo.yUm);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, originY);
      ctx.lineTo(hx, originY + baseSize);
      ctx.moveTo(originX, hy);
      ctx.lineTo(originX + baseSize, hy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Axis ticks (mm) around reticle frame
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    const ticks = [0, 4.5, 9.0, 13.5, 18.0];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const mm of ticks) {
      const norm = (mm * 1000 - dieSizeUm / 2) / dieSizeUm;
      const tx = originX + baseSize / 2 + norm * baseSize * zoom;
      if (tx >= originX - 2 && tx <= originX + baseSize + 2) {
        ctx.fillText(`${mm.toFixed(1)}`, tx, originY + baseSize + 8);
      }
    }
    ctx.fillText('X Coordinate (mm · 1 nm DBU)', originX + baseSize / 2, originY + baseSize + 24);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const mm of ticks) {
      const norm = (mm * 1000 - dieSizeUm / 2) / dieSizeUm;
      const ty = originY + baseSize / 2 - norm * baseSize * zoom;
      if (ty >= originY - 2 && ty <= originY + baseSize + 2) {
        ctx.fillText(`${mm.toFixed(1)}`, originX - 8, ty);
      }
    }
  }, [activePolygons, dieSizeUm, hoverInfo, layerMap, texts, visibleLayers, zoom]);

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width;
    const cssH = rect.height;
    const padLeft = 56;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 42;
    const availW = cssW - padLeft - padRight;
    const availH = cssH - padTop - padBottom;
    const baseSize = Math.min(availW, availH);
    const originX = padLeft + (availW - baseSize) / 2;
    const originY = padTop + (availH - baseSize) / 2;

    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px < originX || px > originX + baseSize || py < originY || py > originY + baseSize) {
      setHoverInfo(null);
      return;
    }

    const normX = (px - (originX + baseSize / 2)) / (baseSize * zoom);
    const normY = -(py - (originY + baseSize / 2)) / (baseSize * zoom);
    const xUm = dieSizeUm / 2 + normX * dieSizeUm;
    const yUm = dieSizeUm / 2 + normY * dieSizeUm;

    // Reverse search for top-most hit polygon using bounding box check
    let matched: MaskPolygon | undefined;
    for (let i = activePolygons.length - 1; i >= 0; i--) {
      const p = activePolygons[i];
      if (p.layer === 10) continue; // ignore outer seal frame for easier interior selection
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const pt of p.points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      if (xUm >= minX && xUm <= maxX && yUm >= minY && yUm <= maxY) {
        matched = p;
        break;
      }
    }

    setHoverInfo({
      xUm,
      yUm,
      polygon: matched,
      layerName: matched ? layerMap.get(matched.layer)?.shortName : undefined,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600 font-mono tabular-nums">
          <span className="font-semibold text-slate-900">
            {streamFormat === 'gds' ? 'GDSII v6.0.0 Reticle' : 'OASIS SEMI P39 Reticle'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{activePolygons.length} polygons visible</span>
          <span aria-hidden="true">·</span>
          <span>{activeVertexCount.toLocaleString()} vertices</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            aria-label="Zoom out mask view"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-mono text-xs whitespace-nowrap shrink-0"
          >
            <ZoomOut className="w-3.5 h-3.5" />
            <span>Out</span>
          </button>
          <span className="px-2 font-mono text-xs text-slate-600 tabular-nums">
            {zoom.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
            aria-label="Zoom in mask view"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-mono text-xs whitespace-nowrap shrink-0"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>In</span>
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset mask zoom"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="relative w-full h-[460px] rounded-md border border-slate-200 bg-slate-50 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="gds-mask-canvas"
          onMouseMove={handlePointerMove}
          onMouseLeave={() => setHoverInfo(null)}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Compact Coordinate & Layer Probe HUD */}
        <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-700">
            {hoverInfo ? (
              <span>
                X: {hoverInfo.xUm.toFixed(1)} µm ({Math.round(hoverInfo.xUm * 1000).toLocaleString()} nm) · Y:{' '}
                {hoverInfo.yUm.toFixed(1)} µm ({Math.round(hoverInfo.yUm * 1000).toLocaleString()} nm)
              </span>
            ) : (
              <span>Hover reticle to probe nanometer DBU coordinates &amp; GDS layers</span>
            )}
          </div>
          {hoverInfo?.polygon && (
            <div className="bg-slate-900 text-white rounded px-2.5 py-1 text-[11px] font-mono">
              L{hoverInfo.polygon.layer}/D{hoverInfo.polygon.datatype} · {hoverInfo.layerName} ·{' '}
              {hoverInfo.polygon.label ?? hoverInfo.polygon.id}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
