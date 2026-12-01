import { useEffect, useMemo, useRef, useState } from 'react';
import { resolvePayload, type DetailChoice } from '../../engine/qr/detailBoost';
import { encode } from '../../engine/qr/encode';
import { analyzeImage } from '../../engine/image/analyze';
import { loadImageFile } from '../../engine/image/load';
import { generateQr, type GenerationMode, type GenerationResult } from '../../engine/renderer/generate';
import { createPixelArt } from '../../engine/renderer/overlay';
import {
  PIXEL_PRESETS,
  createPixelArtImage,
  workingGridSize,
  type PixelArtPreset,
} from '../../engine/renderer/pixelArt';
import { scoreFidelity } from '../../engine/renderer/modes';
import { SAMPLES, createSampleCanvas, type SampleImage } from './samples';

const MODES: readonly GenerationMode[] = ['pixelart', 'overlay', 'safe', 'adaptive', 'experimental'];
const PIXEL_PRESET_IDS: readonly PixelArtPreset[] = ['retro16', 'fine', 'retro8'];

interface LabEntry {
  id: string;
  name: string;
  description: string;
  source: CanvasImageSource;
  width: number;
  height: number;
}

interface LabRun {
  mode: GenerationMode;
  result: GenerationResult;
  fidelity: number;
}

function CanvasView({ source, className = '' }: { source: CanvasImageSource; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !source) return;
    const size = source as { width: number; height: number };
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext('2d')?.drawImage(source, 0, 0);
  }, [source]);
  return <canvas ref={ref} className={`w-full h-auto block ${className}`} />;
}

function ResultView({ run }: { run: LabRun }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = run.result.width;
    canvas.height = run.result.height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(run.result.canvas, 0, 0);
    }
  }, [run]);
  const validation = run.result.validation;
  const badge = validation.status === 'valid'
    ? run.result.experimental ? 'bg-[#E0DCFF]' : 'bg-[#B7C49B]'
    : 'bg-[#FF7597]';
  return (
    <div className="border-2 border-[#1E1E1E] bg-white shadow-[2px_2px_0px_#1E1E1E] p-2">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono text-[10px] font-bold uppercase">{run.mode}</span>
        <span className={`font-mono text-[9px] font-bold px-1.5 py-0.5 border border-[#1E1E1E] ${badge}`}>
          {validation.status.toUpperCase()}
        </span>
      </div>
      <canvas ref={ref} className="w-full h-auto block pixel-canvas" />
      <div className="mt-1 font-mono text-[9px] text-[#78716C] leading-relaxed">
        {run.result.overlayStyle ? `${run.result.overlayStyle} · ` : ''}
        fidelity {run.fidelity.toFixed(3)} · flips {run.result.flippedCount} · tries {run.result.attempts} · {Math.round(run.result.elapsedMs)}ms
        {run.result.fallbackUsed ? ' · FALLBACK' : ''}
        {validation.errorMessage ? ` · ${validation.errorMessage}` : ''}
      </div>
    </div>
  );
}

export function LabPage() {
  const [payload, setPayload] = useState('https://pixelqr.studio');
  const [detailChoice, setDetailChoice] = useState<DetailChoice>(10);
  const [custom, setCustom] = useState<{ source: CanvasImageSource; width: number; height: number; name: string } | null>(null);
  const [runs, setRuns] = useState<Record<string, LabRun[]>>({});
  const [busy, setBusy] = useState(false);
  const [matrixInfo, setMatrixInfo] = useState('—');

  const sampleCanvases = useMemo(
    () => SAMPLES.map((sample) => createSampleCanvas(sample, 256)),
    [],
  );
  const effective = resolvePayload(payload, detailChoice);
  const encoded = encode(effective.payload, { ecLevel: 'H' });
  const matrixSize = encoded.ok ? encoded.value.matrix.size : 0;

  const runAll = async () => {
    if (!encoded.ok || busy) return;
    setBusy(true);
    setRuns({});
    const matrix = encoded.value.matrix;
    setMatrixInfo(`v${matrix.version} · ${matrix.size}×${matrix.size} · EC ${matrix.ecLevel}`);

    const entries: LabEntry[] = SAMPLES.map((sample: SampleImage) => {
      const canvas = createSampleCanvas(sample);
      return {
        id: sample.id,
        name: sample.name,
        description: sample.description,
        source: canvas,
        width: canvas.width,
        height: canvas.height,
      };
    });
    if (custom) {
      entries.push({
        id: 'custom',
        name: custom.name.toUpperCase(),
        description: 'User-uploaded image',
        source: custom.source,
        width: custom.width,
        height: custom.height,
      });
    }

    const next: Record<string, LabRun[]> = {};
    for (const entry of entries) {
      const analysis = analyzeImage(
        entry.source,
        entry.width,
        entry.height,
        matrix.size,
        { zoom: 1, offsetX: 0, offsetY: 0 },
        { brightness: 0, contrast: 0, saturation: 0 },
        { detailFactor: 4 },
      );
      const pixelArt = createPixelArt(
        entry.source,
        entry.width,
        entry.height,
        128,
        { zoom: 1, offsetX: 0, offsetY: 0 },
        { brightness: 0, contrast: 0, saturation: 0 },
        { fit: 'cover', quantLevels: 24, portraitCropBias: 0.38 },
      );
      const pixelSources = new Map<PixelArtPreset, ReturnType<typeof createPixelArtImage>>();
      for (const id of PIXEL_PRESET_IDS) {
        const preset = PIXEL_PRESETS[id];
        pixelSources.set(id, createPixelArtImage(
          entry.source,
          entry.width,
          entry.height,
          workingGridSize(matrix.size, preset),
          { zoom: 1, offsetX: 0, offsetY: 0 },
          { brightness: 0, contrast: 0, saturation: 0 },
          preset.paletteSize,
          { portraitCropBias: 0.38 },
        ));
      }
      const perMode: LabRun[] = [];
      for (const mode of MODES) {
        for (const presetId of mode === 'pixelart' ? PIXEL_PRESET_IDS : [undefined]) {
          const result = generateQr({
            matrix,
            payload: effective.payload,
            mode,
            analysis,
            pixelArt,
            pixelArtSource: presetId ? pixelSources.get(presetId) : undefined,
            pixelArtPreset: presetId,
            scale: 8,
            margin: 4,
          });
          perMode.push({
            mode,
            result,
            fidelity: scoreFidelity(matrix, analysis, result.style, result.flipped),
          });
        }
        next[entry.id] = [...perMode];
        setRuns({ ...next });
        // Yield to the browser so the page stays responsive between decodes.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
    setBusy(false);
  };

  const loadCustom = async (file: File) => {
    const outcome = await loadImageFile(file, 512);
    if (outcome.ok) {
      setCustom({
        source: outcome.value,
        width: outcome.value.width,
        height: outcome.value.height,
        name: file.name,
      });
    }
  };

  return (
    <div className="bg-[#FAF6EE] text-[#1E1E1E] min-h-screen p-4 sm:p-6 flex flex-col gap-5">
      <header className="bg-[#1E1E1E] text-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-bold text-lg">RENDERING ENGINE LAB</h1>
          <p className="font-mono text-[10px] text-[#B7C49B]">
            SIDE-BY-SIDE COMPARISON · EXACT-PAYLOAD ZXING VALIDATION
          </p>
        </div>
        <a href="/create" className="font-mono text-[10px] underline">BACK TO STUDIO</a>
      </header>

      <section className="bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="flex-1 flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold uppercase">PAYLOAD</span>
            <input
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="font-mono text-xs p-2 border-2 border-[#1E1E1E] bg-[#FAF6EE]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold uppercase">DETAIL BOOST</span>
            <select
              value={detailChoice}
              onChange={(e) => setDetailChoice(Number(e.target.value) as DetailChoice)}
              className="font-mono text-xs p-2 border-2 border-[#1E1E1E] bg-[#FAF6EE]"
            >
              <option value={0}>NONE</option>
              <option value={7}>V7+</option>
              <option value={10}>V10+</option>
              <option value={15}>V15+</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold uppercase">CUSTOM IMAGE</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => e.target.files?.[0] && loadCustom(e.target.files[0])}
              className="font-mono text-[10px] p-1.5 border-2 border-[#1E1E1E] bg-[#FAF6EE] max-w-[220px]"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runAll}
            disabled={busy || !encoded.ok || matrixSize === 0}
            className="font-mono text-xs font-bold px-4 py-2 border-[3px] border-[#1E1E1E] bg-[#B7C49B] shadow-[2px_2px_0px_#1E1E1E] disabled:opacity-50"
          >
            {busy ? 'RUNNING...' : 'RUN COMPARISON'}
          </button>
          <span className="font-mono text-[10px]">{matrixInfo}</span>
          {effective.suffix ? (
            <span className="font-mono text-[9px]">SUFFIX: {effective.suffix.slice(0, 40)}…</span>
          ) : null}
          {!encoded.ok ? <span className="font-mono text-[10px] text-red-700">ENCODE FAILED</span> : null}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {SAMPLES.map((sample, index) => {
          const entryRuns = runs[sample.id];
          const canvas = sampleCanvases[index]!;
          return (
            <section key={sample.id} className="bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-heading font-bold text-sm">{sample.name}</h2>
                <span className="font-mono text-[9px] text-[#78716C]">{sample.description}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                <div className="border-2 border-[#1E1E1E] bg-[#FAF6EE] p-1">
                  <span className="font-mono text-[9px] font-bold">SOURCE</span>
                  <CanvasView source={canvas} className="pixel-canvas" />
                </div>
                {MODES.map((mode) => {
                  const run = entryRuns?.find((r) => r.mode === mode);
                  return run ? (
                    <ResultView key={mode} run={run} />
                  ) : (
                    <div key={mode} className="border-2 border-dashed border-[#A8A29E] p-1 min-h-[80px] flex items-center justify-center">
                      <span className="font-mono text-[9px] text-[#A8A29E]">{mode.toUpperCase()}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {custom ? (
        <section className="bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-3">
          <h2 className="font-heading font-bold text-sm mb-2">CUSTOM: {custom.name}</h2>
          <div className="grid grid-cols-5 gap-2">
            <div className="border-2 border-[#1E1E1E] bg-[#FAF6EE] p-1">
              <span className="font-mono text-[9px] font-bold">SOURCE</span>
              <CanvasView source={custom.source} className="pixel-canvas" />
            </div>
            {MODES.map((mode) => {
              const run = runs.custom?.find((r) => r.mode === mode);
              return run ? <ResultView key={mode} run={run} /> : (
                <div key={mode} className="border-2 border-dashed border-[#A8A29E] p-1 min-h-[80px]" />
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
