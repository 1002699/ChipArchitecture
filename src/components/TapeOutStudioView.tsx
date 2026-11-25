import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileCode2,
  Layers,
  Package,
  Search,
} from 'lucide-react';
import {
  EDA_PIPELINE_STAGES,
  type CompiledTapeOutPackage,
  type EdaArtifact,
  type EdaArtifactId,
  type EdaPipelineStageId,
} from '../eda/tapeoutCompiler';
import { GdsMaskViewerCanvas } from './GdsMaskViewerCanvas';

interface TapeOutStudioViewProps {
  tapeOutPackage: CompiledTapeOutPackage;
  onDownloadArtifact: (artifact: EdaArtifact) => void;
  onDownloadZipBundle: () => void;
  onOpenFabStudio: () => void;
  onOpenDieCad: () => void;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function TapeOutStudioView({
  tapeOutPackage,
  onDownloadArtifact,
  onDownloadZipBundle,
  onOpenFabStudio,
  onOpenDieCad,
}: TapeOutStudioViewProps) {
  const [selectedId, setSelectedId] = useState<EdaArtifactId>('gds');
  const [binaryInspectorMode, setBinaryInspectorMode] = useState<'viewer' | 'records'>('viewer');
  const [codeSearch, setCodeSearch] = useState<string>('');
  const [copiedId, setCopiedId] = useState<EdaArtifactId | null>(null);
  const [visibleLayers, setVisibleLayers] = useState<Set<number>>(
    () => new Set(tapeOutPackage.layers.map((l) => l.layer))
  );

  const activeArtifact = useMemo(
    () =>
      tapeOutPackage.artifacts.find((a) => a.id === selectedId) ?? tapeOutPackage.artifacts[0],
    [selectedId, tapeOutPackage.artifacts]
  );

  const toggleLayer = (layerNum: number) => {
    setVisibleLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layerNum)) {
        if (next.size > 1) next.delete(layerNum);
      } else {
        next.add(layerNum);
      }
      return next;
    });
  };

  const handleSelectStage = (stageId: EdaPipelineStageId) => {
    const firstInStage = tapeOutPackage.artifacts.find((a) => a.stageId === stageId);
    if (firstInStage) {
      setSelectedId(firstInStage.id);
    }
  };

  const handleCopyText = async (artifact: EdaArtifact) => {
    if (!artifact.textContent) return;
    try {
      await navigator.clipboard.writeText(artifact.textContent);
      setCopiedId(artifact.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const filteredSourceLines = useMemo(() => {
    if (!activeArtifact.textContent) return [];
    const lines = activeArtifact.textContent.split('\n');
    const q = codeSearch.trim().toLowerCase();
    return lines
      .map((text, idx) => ({ num: idx + 1, text }))
      .filter((row) => (!q ? true : row.text.toLowerCase().includes(q)));
  }, [activeArtifact.textContent, codeSearch]);

  const passingSignOffCount = tapeOutPackage.signOffChecks.filter(
    (c) => c.status === 'PASS'
  ).length;

  return (
    <div
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-4"
      data-selected-artifact={activeArtifact.id}
    >
      {/* Compact Header & TypeScript (.ts/.tsx) -> Foundry EDA Clarification */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="max-w-3xl min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-slate-500 mb-1">
            <span>QRA-(6, 100, 60)</span>
            <span aria-hidden="true">·</span>
            <span>.ts/.tsx Model → IC EDA Files</span>
            <span aria-hidden="true">·</span>
            <span>18.0 × 18.0 mm · 1 nm DBU</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            IC Design Flow &amp; Foundry Tape-Out Compiler
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
            Compiles this app&apos;s TypeScript chip architecture (
            <span className="font-mono text-slate-800">.ts</span> /{' '}
            <span className="font-mono text-slate-800">.tsx</span> — not Gerber PCB silkscreen{' '}
            <span className="font-mono text-slate-800">.tsk</span> or Touchstone RF files) into all
            11 standard IC design files from RTL (<span className="font-mono text-slate-800">.sv, .v, .vhd</span>)
            to binary foundry masks (<span className="font-mono text-slate-800">.gds, .oas</span>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFabStudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>1000-Step Fab</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenDieCad}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>QPU Die CAD</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDownloadZipBundle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
          >
            <Package className="w-3.5 h-3.5" />
            <span>All 11 Files (.zip)</span>
          </button>
        </div>
      </section>

      {/* Compact 4-Metric Tabular KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Tape-out metrics">
        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">Compiled EDA Formats</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {tapeOutPackage.artifacts.length}
            </span>
            <span className="text-xs font-mono text-slate-500">files (.sv → .oas)</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">Binary GDSII v6.0.0</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {(tapeOutPackage.gdsByteLength / 1024).toFixed(1)}
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              KB · {tapeOutPackage.polygons.length} polys
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">Compact OASIS SEMI P39</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {(tapeOutPackage.oasByteLength / 1024).toFixed(1)}
            </span>
            <span className="text-xs font-mono text-emerald-700 tabular-nums">
              KB (−{tapeOutPackage.oasCompressionRatio}%)
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">Pre-Tape-Out Sign-Off</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono tabular-nums text-emerald-700">
              {passingSignOffCount} / {tapeOutPackage.signOffChecks.length}
            </span>
            <span className="text-xs font-mono text-emerald-700">PASS · DRC/LVS/STA</span>
          </div>
        </div>
      </section>

      {/* Compact 4-Stage Interactive EDA Flow Ribbon */}
      <section aria-label="IC design compilation stages">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {EDA_PIPELINE_STAGES.map((stage) => {
            const isStageActive = activeArtifact.stageId === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handleSelectStage(stage.id)}
                className={`text-left rounded-lg border px-3.5 py-2.5 ${
                  isStageActive
                    ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className={isStageActive ? 'text-blue-700 font-semibold' : 'text-slate-600'}>
                    {stage.stepNum}. {stage.title}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-mono font-semibold text-slate-900">
                  {stage.extensions}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Asymmetric Split Console: Left Artifact & Layer Explorer (368px) + Right Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-[368px_minmax(0,1fr)] gap-5 items-stretch">
        {/* Left Control & Explorer Column */}
        <aside className="flex flex-col gap-5">
          {/* Compiled Artifacts List */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">Compiled Tape-Out Files</h2>
              </div>
              <span className="text-xs font-mono text-slate-500">11 outputs</span>
            </div>

            <div className="mt-2 divide-y divide-slate-100" role="tablist" aria-label="EDA files">
              {tapeOutPackage.artifacts.map((art) => {
                const isSelected = art.id === activeArtifact.id;
                return (
                  <div
                    key={art.id}
                    className={`flex items-center justify-between gap-2 py-2 px-2 rounded-md transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedId(art.id);
                        setCodeSearch('');
                      }}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-xs font-bold w-10 shrink-0 ${
                            isSelected ? 'text-blue-700' : 'text-slate-900'
                          }`}
                        >
                          {art.extension}
                        </span>
                        <span className="text-xs font-medium text-slate-800 truncate">
                          {art.title}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono text-slate-500 pl-12">
                        <span className="truncate">{art.filename}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 tabular-nums">
                          {formatByteSize(art.byteLength)}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDownloadArtifact(art)}
                      aria-label={`Download ${art.filename}`}
                      title={`Download ${art.filename}`}
                      className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* GDSII / OASIS Layer Stack Visibility Controls */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">GDSII Mask Layers</h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleLayers(new Set(tapeOutPackage.layers.map((l) => l.layer)))
                  }
                  className="text-blue-700 hover:underline font-medium whitespace-nowrap"
                >
                  All
                </button>
                <span className="text-slate-300">/</span>
                <button
                  type="button"
                  onClick={() => setVisibleLayers(new Set([1, 2, 3, 7, 10]))}
                  className="text-slate-600 hover:text-slate-900 hover:underline font-medium whitespace-nowrap"
                >
                  QPU Only
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-col gap-1.5">
              {tapeOutPackage.layers.map((layer) => {
                const checked = visibleLayers.has(layer.layer);
                return (
                  <label
                    key={layer.layer}
                    className="flex items-center justify-between gap-2 py-1 px-1.5 rounded hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLayer(layer.layer)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                      />
                      <span
                        className="w-3 h-3 rounded-sm shrink-0 border"
                        style={{
                          backgroundColor: layer.color,
                          borderColor: layer.strokeColor,
                        }}
                      />
                      <span className="text-slate-800 truncate">{layer.name}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 shrink-0">
                      {layer.polygonCount}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Pre-Tape-Out DRC / LVS / STA Sign-Off Gates */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-200">
              Sign-Off Verification Gates
            </h2>
            <div className="mt-2.5 flex flex-col gap-3">
              {tapeOutPackage.signOffChecks.map((check) => (
                <div key={check.id} className="text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{check.name}</span>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        check.status === 'PASS' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {check.status === 'PASS' ? '● PASS' : '▲ WARN'}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums">
                    {check.measured} · Target: {check.limit}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Main Artifact Inspector & Mask Viewer */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4 min-w-0">
          {/* Active Artifact Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                <span className="font-semibold text-blue-700">{activeArtifact.stageLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeArtifact.isBinary ? 'Binary Stream' : 'ASCII EDA Source'}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatByteSize(activeArtifact.byteLength)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {activeArtifact.lineOrRecordCount.toLocaleString()}{' '}
                  {activeArtifact.isBinary ? 'records' : 'lines'}
                </span>
              </div>
              <h2 className="mt-1 text-lg font-bold font-mono text-slate-900 break-all">
                {activeArtifact.filename}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{activeArtifact.roleSummary}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  <strong className="font-medium text-slate-700">Compatible EDA tools:</strong>{' '}
                  {activeArtifact.edaTools}
                </span>
                <span>
                  <strong className="font-medium text-slate-700">Compiled from:</strong>{' '}
                  <span className="font-mono">{activeArtifact.sourceTsModules}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!activeArtifact.isBinary && (
                <button
                  type="button"
                  onClick={() => handleCopyText(activeArtifact)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === activeArtifact.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDownloadArtifact(activeArtifact)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download {activeArtifact.extension}</span>
              </button>
            </div>
          </div>

          {/* Binary Foundry Stream Inspector (.gds / .oas) */}
          {activeArtifact.isBinary ? (
            <div className="flex flex-col gap-4 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
                  role="tablist"
                  aria-label="Binary stream view mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={binaryInspectorMode === 'viewer'}
                    onClick={() => setBinaryInspectorMode('viewer')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      binaryInspectorMode === 'viewer'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mask Geometry Viewer
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={binaryInspectorMode === 'records'}
                    onClick={() => setBinaryInspectorMode('records')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      binaryInspectorMode === 'records'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Decoded Binary Stream &amp; Hex
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
                  <button
                    type="button"
                    onClick={() => setSelectedId('gds')}
                    className={`underline-offset-2 ${
                      activeArtifact.id === 'gds'
                        ? 'text-blue-700 font-semibold underline'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    .gds ({formatByteSize(tapeOutPackage.gdsByteLength)})
                  </button>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => setSelectedId('oas')}
                    className={`underline-offset-2 ${
                      activeArtifact.id === 'oas'
                        ? 'text-blue-700 font-semibold underline'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    .oas ({formatByteSize(tapeOutPackage.oasByteLength)})
                  </button>
                </div>
              </div>

              {binaryInspectorMode === 'viewer' ? (
                <GdsMaskViewerCanvas
                  dieSizeUm={tapeOutPackage.dieSizeUm}
                  layers={tapeOutPackage.layers}
                  polygons={tapeOutPackage.polygons}
                  texts={tapeOutPackage.texts}
                  visibleLayers={visibleLayers}
                  streamFormat={activeArtifact.id === 'oas' ? 'oas' : 'gds'}
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Hex Dump Header */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800">
                        Binary Header Hex Dump (First 320 Bytes of {activeArtifact.filename})
                      </span>
                      <span className="font-mono text-slate-500">
                        {activeArtifact.id === 'gds'
                          ? 'Big-Endian GDSII v6.0.0 · IBM Excess-64 UNITS'
                          : 'SEMI P39 Magic %SEMI-OASIS + LEB128 Varints'}
                      </span>
                    </div>
                    <pre className="p-3.5 rounded-md border border-slate-200 bg-slate-950 text-slate-100 text-[11px] leading-5 font-mono overflow-x-auto">
                      {activeArtifact.hexPreview}
                    </pre>
                  </div>

                  {/* Decoded GDSII Record Table */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800">
                        Decoded GDSII Stream Records (First 80 of{' '}
                        {tapeOutPackage.gdsTotalRecords.toLocaleString()})
                      </span>
                      <span className="font-mono text-emerald-700">
                        ● Stream Validated ({tapeOutPackage.polygons.length} BOUNDARY +{' '}
                        {tapeOutPackage.texts.length} TEXT)
                      </span>
                    </div>
                    <div className="max-h-[290px] overflow-auto border border-slate-200 rounded-md">
                      <table className="w-full text-left border-collapse text-xs font-mono">
                        <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2 px-3 font-semibold">#</th>
                            <th className="py-2 px-3 font-semibold">Offset</th>
                            <th className="py-2 px-3 font-semibold">Bytes</th>
                            <th className="py-2 px-3 font-semibold">Opcode</th>
                            <th className="py-2 px-3 font-semibold">Record</th>
                            <th className="py-2 px-3 font-semibold">Decoded Payload</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {tapeOutPackage.gdsRecordsPreview.slice(0, 80).map((rec) => (
                            <tr key={rec.index} className="hover:bg-slate-50">
                              <td className="py-1.5 px-3 text-slate-400">{rec.index}</td>
                              <td className="py-1.5 px-3 text-slate-600">
                                0x{rec.offset.toString(16).padStart(4, '0').toUpperCase()}
                              </td>
                              <td className="py-1.5 px-3 text-slate-600">{rec.length}</td>
                              <td className="py-1.5 px-3 text-slate-600">
                                0x{rec.recordCode.toString(16).padStart(4, '0').toUpperCase()}
                              </td>
                              <td className="py-1.5 px-3 font-semibold text-slate-900">
                                {rec.recordName}
                              </td>
                              <td className="py-1.5 px-3 text-slate-600">{rec.summary}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ASCII HDL / Timing / Physical File Source Inspector */
            <div className="flex flex-col gap-3 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="relative flex-1 max-w-sm">
                  <span className="sr-only">Search lines in {activeArtifact.filename}</span>
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={codeSearch}
                    onChange={(e) => setCodeSearch(e.target.value)}
                    placeholder={`Filter lines in ${activeArtifact.filename}...`}
                    className="w-full pl-8 pr-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </label>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Showing {filteredSourceLines.length} of {activeArtifact.lineOrRecordCount} lines
                </span>
              </div>

              <div className="h-[465px] overflow-auto rounded-md border border-slate-200 bg-slate-950 text-slate-100 font-mono text-xs leading-5">
                {filteredSourceLines.length === 0 ? (
                  <div className="p-6 text-center text-slate-400">
                    No lines matching &ldquo;{codeSearch}&rdquo; in {activeArtifact.filename}.
                  </div>
                ) : (
                  <table className="w-full border-collapse">
                    <tbody>
                      {filteredSourceLines.map((row) => (
                        <tr key={row.num} className="hover:bg-slate-900/70">
                          <td className="select-none text-right pr-4 pl-3 py-0.5 text-slate-500 tabular-nums w-12 border-r border-slate-800/80">
                            {row.num}
                          </td>
                          <td className="pl-4 pr-4 py-0.5 whitespace-pre text-slate-100">
                            {row.text || ' '}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Complete Chip File Extension Mapping & Source Clarification Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Complete IC Tape-Out Extension Matrix (.ts / .tsx → Foundry Deliverables)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Every standard semiconductor design extension compiled from Quantum Revival Atlas,
              plus how TypeScript app files compare to PCB Gerber (.tsk) and Touchstone (.ts).
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
            Click any row to inspect or export
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Extension</th>
                <th className="py-2.5 px-3 font-semibold">Design Stage</th>
                <th className="py-2.5 px-3 font-semibold">Compiled Output</th>
                <th className="py-2.5 px-3 font-semibold">Role in Foundry Flow</th>
                <th className="py-2.5 px-3 font-semibold text-right">Size</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tapeOutPackage.artifacts.map((art) => {
                const isSelected = art.id === activeArtifact.id;
                return (
                  <tr
                    key={art.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {art.extension}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {art.stageLabel}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                      {art.filename}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-md">{art.roleSummary}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                      {formatByteSize(art.byteLength)}
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(art.id);
                            window.scrollTo({ top: 180, behavior: 'smooth' });
                          }}
                          className="text-blue-700 hover:underline font-medium"
                        >
                          Inspect
                        </button>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => onDownloadArtifact(art)}
                          className="text-slate-700 hover:text-slate-900 hover:underline font-medium"
                        >
                          Download
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* Clarification Row for .ts/.tsx vs .tsk */}
              <tr className="bg-slate-50/70">
                <td className="py-2.5 pr-4 font-mono font-semibold text-slate-700 whitespace-nowrap">
                  .ts / .tsx
                </td>
                <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">Source Model</td>
                <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                  chipArchitecture.ts · tapeoutCompiler.ts
                </td>
                <td className="py-2.5 px-3 text-slate-600" colSpan={3}>
                  TypeScript generator source inside this app — compiled above into real IC RTL and
                  binary GDSII/OASIS. (Distinct from Gerber PCB top-silkscreen{' '}
                  <span className="font-mono">.tsk</span> and Touchstone RF{' '}
                  <span className="font-mono">.s2p/.ts</span> files.)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
