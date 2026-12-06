import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { encode } from '../../engine/qr/encode';
import { resolvePayload, type DetailChoice } from '../../engine/qr/detailBoost';
import type { QrMatrix } from '../../engine/qr/types';
import { loadImageFile } from '../../engine/image/load';
import { analyzeImage, suggestSubjectCrop, type AnalyzedImage } from '../../engine/image/analyze';
import type { CropTransform, ImageAdjustments } from '../../engine/image/types';
import { generateQr, type GenerationMode, type GenerationResult } from '../../engine/renderer/generate';
import { createPixelArt, type PixelArtImage } from '../../engine/renderer/overlay';
import {
  PIXEL_PRESETS,
  createPixelArtImage,
  workingGridSize,
  type PixelArtPreset,
} from '../../engine/renderer/pixelArt';
import type { RenderModeName } from '../../engine/renderer/types';
import type { ValidationResult } from '../../engine/validation/decode';
import { trackEvent } from '../../app/analytics';

export type ViewMode = 'card' | 'stamp';
export type ScaleMultiplier = 1 | 2 | 4 | 6 | 8;

/** Non-blocking export feedback surfaced next to the download button. */
export interface ExportNotice {
  level: 'warning' | 'error';
  message: string;
}

/** Chrome (Android) caps canvas area around 16.7M px; stay under it. */
const SAFE_EXPORT_SIDE = Math.floor(Math.sqrt(16_777_216));

export interface CreateValidation extends ValidationResult {
  renderMode: RenderModeName | 'none';
  experimental: boolean;
  fallbackUsed: boolean;
  attempts: number;
}

const UNTESTED: CreateValidation = {
  status: 'untested',
  matchesPayload: false,
  renderMode: 'none',
  experimental: false,
  fallbackUsed: false,
  attempts: 0,
};

const EMPTY_PREVIEW = resolvePayload('PIXEL QR PREVIEW', 10);

export function useCreateState() {
  const [payload, setPayload] = useState('');
  // Pixel art needs a larger matrix to keep the subject readable; the boost
  // suffix is shown in the UI and the full boosted payload is validated.
  const [detailChoice, setDetailChoice] = useState<DetailChoice>(10);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('overlay');
  const [pixelPreset, setPixelPreset] = useState<PixelArtPreset>('retro16');
  /** 0 = derive the grid from the preset and QR version. */
  const [pixelResolution, setPixelResolution] = useState(0);
  const [subjectCrop, setSubjectCrop] = useState(false);

  const [sourceImage, setSourceImage] = useState<CanvasImageSource | null>(null);
  const [sourceDimensions, setSourceDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);

  const [zoom, setZoom] = useState(1.0);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);

  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [scale, setScale] = useState<ScaleMultiplier>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<ExportNotice | null>(null);

  const [validation, setValidation] = useState<CreateValidation>(UNTESTED);
  const [generation, setGeneration] = useState<GenerationResult | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Analytics dedupe: qr_generate fires once per unique configuration, not per
  // debounced render triggered by slider tweaks.
  const lastGenerateSignature = useRef<string | null>(null);

  // Exact string that will be encoded AND compared after decoding.
  const effective = useMemo(
    () => resolvePayload(payload, detailChoice),
    [payload, detailChoice],
  );

  const previewPayload = effective.payload || EMPTY_PREVIEW.payload;
  const previewVersion = effective.payload ? effective.version : EMPTY_PREVIEW.version;
  const qrMatrix: QrMatrix | null = useMemo(() => {
    const outcome = encode(previewPayload, {
      ecLevel: 'H',
      ...(previewVersion > 0 ? { version: previewVersion } : {}),
    });
    return outcome.ok ? outcome.value.matrix : null;
  }, [previewPayload, previewVersion]);

  const buildAnalysis = useCallback((
    matrix: QrMatrix,
  ): AnalyzedImage | undefined => {
    if (!sourceImage || !sourceDimensions) return undefined;
    const transform: CropTransform = {
      zoom: Math.max(1, zoom),
      offsetX: posX / 50,
      offsetY: posY / 50,
    };
    const adjustments: ImageAdjustments = { brightness, contrast, saturation };
    return analyzeImage(
      sourceImage,
      sourceDimensions.width,
      sourceDimensions.height,
      matrix.size,
      transform,
      adjustments,
      { detailFactor: 4 },
    );
  }, [sourceImage, sourceDimensions, zoom, posX, posY, brightness, contrast, saturation]);

  const buildPixelArt = useCallback((): PixelArtImage | undefined => {
    if (!sourceImage || !sourceDimensions) return undefined;
    return createPixelArt(
      sourceImage,
      sourceDimensions.width,
      sourceDimensions.height,
      pixelResolution || 128,
      { zoom: Math.max(1, zoom), offsetX: posX / 50, offsetY: posY / 50 },
      { brightness, contrast, saturation },
      {
        // Cover keeps the artwork dominant inside the white frame. Tall
        // portraits get an upward crop bias so the face is not cut off.
        fit: 'cover',
        quantLevels: 24,
        portraitCropBias: 0.38,
      },
    );
  }, [sourceImage, sourceDimensions, zoom, posX, posY, brightness, contrast, saturation, pixelResolution]);

  const buildPixelArtSource = useCallback((): import('../../engine/renderer/pixelArt').PixelArtImage | undefined => {
    if (!sourceImage || !sourceDimensions || !qrMatrix) return undefined;
    const preset = PIXEL_PRESETS[pixelPreset];
    const transform: CropTransform = {
      zoom: Math.max(1, zoom),
      offsetX: posX / 50,
      offsetY: posY / 50,
    };
    const grid = workingGridSize(
      qrMatrix.size,
      preset,
      pixelResolution || undefined,
    );
    return createPixelArtImage(
      sourceImage,
      sourceDimensions.width,
      sourceDimensions.height,
      grid,
      transform,
      { brightness, contrast, saturation },
      preset.paletteSize,
      { portraitCropBias: 0.38 },
    );
  }, [sourceImage, sourceDimensions, qrMatrix, pixelPreset, pixelResolution, zoom, posX, posY, brightness, contrast, saturation]);

  // Render + validate on a debounce. Validation is done by the engine on a
  // dedicated render, so the small preview canvas never decides correctness.
  useEffect(() => {
    const previewCanvas = previewCanvasRef.current;
    if (!previewCanvas || !qrMatrix) return;

    setValidation({
      ...UNTESTED,
      status: 'checking',
      renderMode: generationMode,
    });

    const timer = setTimeout(() => {
      const analysis = buildAnalysis(qrMatrix);
      const pixelArt = buildPixelArt();
      const pixelArtSource = buildPixelArtSource();
      const previewScale = Math.max(2, Math.floor(600 / (qrMatrix.size + 8)));
      const result = generateQr({
        matrix: qrMatrix,
        payload: previewPayload,
        mode: generationMode,
        analysis,
        pixelArt,
        pixelArtSource,
        pixelArtPreset: pixelPreset,
        scale: previewScale,
        margin: 4,
        frame: viewMode,
      });

      previewCanvas.width = result.width;
      previewCanvas.height = result.height;
      const ctx = previewCanvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(result.canvas, 0, 0);
      }

      setGeneration(result);
      setValidation({
        ...result.validation,
        renderMode: result.mode,
        experimental: result.experimental,
        fallbackUsed: result.fallbackUsed,
        attempts: result.attempts,
      });

      // qr_generate: once per unique configuration, only for user-made content.
      if (effective.payload || sourceImage) {
        const signature = [previewPayload, generationMode, pixelPreset, viewMode].join('|');
        if (signature !== lastGenerateSignature.current) {
          lastGenerateSignature.current = signature;
          trackEvent('qr_generate', {
            mode: result.mode,
            frame: result.frame ?? viewMode,
            pixel_preset: result.pixelPreset ?? '',
            validation_status: result.validation.status,
            fallback_used: result.fallbackUsed,
            experimental: result.experimental,
            attempts: result.attempts,
            has_image: Boolean(sourceImage),
          });
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [qrMatrix, previewPayload, generationMode, buildAnalysis, buildPixelArt, buildPixelArtSource, pixelPreset, viewMode, sourceImage, effective.payload]);

  const applySubjectSuggestion = useCallback((image: CanvasImageSource, width: number, height: number) => {
    const probe = analyzeImage(
      image,
      width,
      height,
      24,
      { zoom: 1, offsetX: 0, offsetY: 0 },
      { brightness: 0, contrast: 0, saturation: 0 },
      { detailFactor: 1 },
    );
    const suggestion = suggestSubjectCrop(probe);
    setZoom(suggestion.zoom);
    setPosX(Math.round(suggestion.offsetX * 50));
    setPosY(Math.round(suggestion.offsetY * 50));
  }, []);

  const handleLoadFile = useCallback(async (file: File) => {
    const outcome = await loadImageFile(file);
    if (outcome.ok) {
      const img = outcome.value;
      setSourceImage(img);
      setSourceDimensions({ width: img.width, height: img.height });
      setImageName(file.name);
      if (subjectCrop) applySubjectSuggestion(img, img.width, img.height);
    } else {
      console.error('Failed to load image:', outcome.error.message);
    }
  }, [subjectCrop, applySubjectSuggestion]);

  const handleClearImage = useCallback(() => {
    setSourceImage(null);
    setSourceDimensions(null);
    setImageName(null);
    setGeneration(null);
    setValidation(UNTESTED);
    // Allow qr_generate to fire again for the next fresh creation.
    lastGenerateSignature.current = null;
  }, []);

  const handleResetAdjustments = useCallback(() => {
    setZoom(1.0);
    setPosX(0);
    setPosY(0);
    setBrightness(0);
    setContrast(0);
    setSaturation(0);
  }, []);

  const handleSetSubjectCrop = useCallback((enabled: boolean) => {
    setSubjectCrop(enabled);
    if (enabled && sourceImage && sourceDimensions) {
      applySubjectSuggestion(sourceImage, sourceDimensions.width, sourceDimensions.height);
    } else if (!enabled) {
      setZoom(1);
      setPosX(0);
      setPosY(0);
    }
  }, [sourceImage, sourceDimensions, applySubjectSuggestion]);

  /**
   * Largest multiplier whose export canvas fits the mobile canvas area
   * budget. Export side ≈ (modules + frame band) × module size, where
   * module size = 10 × multiplier; keep a small band allowance of 3 modules.
   */
  const maxSafeMultiplier = useCallback((matrixSize: number): ScaleMultiplier => {
    const sidePerMultiplier = (matrixSize + 4 * 2 + 3) * 10;
    const cap = Math.floor(SAFE_EXPORT_SIDE / sidePerMultiplier);
    const options: ScaleMultiplier[] = [1, 2, 4, 6, 8];
    const safe = options.filter((m) => m <= cap);
    return safe.length > 0 ? safe[safe.length - 1]! : 1;
  }, []);

  const handleDownloadPNG = useCallback(async () => {
    if (!sourceImage || !sourceDimensions || !effective.payload || !qrMatrix || isExporting) return;
    setIsExporting(true);
    setExportNotice(null);

    const attemptExport = (multiplier: ScaleMultiplier) =>
      generateQr({
        matrix: qrMatrix,
        payload: effective.payload,
        mode: generationMode,
        analysis: buildAnalysis(qrMatrix),
        pixelArt: buildPixelArt(),
        pixelArtSource: buildPixelArtSource(),
        pixelArtPreset: pixelPreset,
        scale: 10 * multiplier,
        margin: 4,
        validateFinal: true,
        frame: viewMode,
      });

    try {
      let usedMultiplier: ScaleMultiplier = scale;
      let result: ReturnType<typeof attemptExport>;
      try {
        result = attemptExport(scale);
      } catch (renderErr) {
        // Canvas allocation can fail on mobile when the requested multiplier
        // exceeds the device canvas area budget. Retry once at a safe scale
        // instead of failing the export outright.
        const safeMultiplier = maxSafeMultiplier(qrMatrix.size);
        if (safeMultiplier < scale) {
          result = attemptExport(safeMultiplier);
          usedMultiplier = safeMultiplier;
          setExportNotice({
            level: 'warning',
            message: `DEVICE CANVAS LIMIT — EXPORTED AT ${safeMultiplier}× INSTEAD OF ${scale}×`,
          });
        } else {
          throw renderErr;
        }
      }

      const suffix = [
        result.mode,
        result.frame ?? '',
        result.overlayStyle ?? '',
        result.pixelPreset ?? '',
        result.experimental ? 'experimental' : '',
        result.validation.status === 'valid' ? '' : 'unvalidated',
      ].filter(Boolean).join('-');

      if (result.fallbackUsed) {
        setExportNotice({
          level: 'warning',
          message: 'ARTWORK FAILED THE FINAL SCAN CHECK — PLAIN QR EXPORTED. TRY DOWNLOADING AGAIN',
        });
      }

      // Blob URL download: giant data: URLs are unreliable on Android
      // (silent failures in Chrome/Samsung Internet); blobs are not.
      const blob = await new Promise<Blob | null>((resolve) => {
        result.canvas.toBlob((value) => resolve(value), 'image/png');
      });
      if (!blob) throw new Error('PNG encoding returned no data');

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `pixel-qr-${usedMultiplier}x-${suffix}-${Date.now()}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      // Deferred revoke: an immediate revoke can abort the download on
      // mobile browsers that start it asynchronously.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);

      setValidation({
        ...result.validation,
        renderMode: result.mode,
        experimental: result.experimental,
        fallbackUsed: result.fallbackUsed,
        attempts: result.attempts,
      });
      setGeneration(result);

      // qr_decode: the exported PNG was scan-checked at final size.
      trackEvent('qr_decode', {
        success: result.validation.status === 'valid',
        validation_status: result.validation.status,
        attempts: result.attempts,
        fallback_used: result.fallbackUsed,
      });
      // qr_download: the user-facing download event.
      trackEvent('qr_download', {
        success: true,
        multiplier: usedMultiplier,
        mode: result.mode,
        frame: result.frame ?? viewMode,
        validation_status: result.validation.status,
        fallback_used: result.fallbackUsed,
      });
    } catch (err) {
      console.error('Export failed:', err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      setExportNotice({
        level: 'error',
        message: `EXPORT FAILED — ${message.toUpperCase()} — TRY AGAIN`,
      });
      trackEvent('qr_download', { success: false });
    } finally {
      setIsExporting(false);
    }
  }, [sourceImage, sourceDimensions, qrMatrix, isExporting, buildAnalysis, buildPixelArt, buildPixelArtSource, effective.payload, generationMode, pixelPreset, viewMode, scale, maxSafeMultiplier]);

  return {
    payload,
    setPayload,
    detailChoice,
    setDetailChoice,
    effectivePayload: effective.payload,
    boostSuffix: effective.suffix,
    boostVersion: effective.version,
    generationMode,
    setGenerationMode,
    pixelResolution,
    setPixelResolution,
    pixelPreset,
    setPixelPreset,
    overlayStyle: generation?.overlayStyle,
    pixelPresetUsed: generation?.pixelPreset,
    subjectCrop,
    setSubjectCrop: handleSetSubjectCrop,
    hasImage: Boolean(sourceImage),
    imageName,
    qrMatrix,
    adjustments: {
      zoom,
      setZoom,
      posX,
      setPosX,
      posY,
      setPosY,
      brightness,
      setBrightness,
      contrast,
      setContrast,
      saturation,
      setSaturation,
    },
    mode: viewMode,
    setMode: setViewMode,
    scale,
    setScale,
    isExporting,
    exportNotice,
    validation,
    generation,
    previewCanvasRef,
    handleLoadFile,
    handleClearImage,
    handleResetAdjustments,
    handleDownloadPNG,
  };
}
