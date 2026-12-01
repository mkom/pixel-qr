import React from 'react';
import type { CreateValidation, ViewMode } from '../useCreateState';
import type { OverlayMode } from '../../../engine/renderer/overlay';
import type { PixelArtPreset } from '../../../engine/renderer/pixelArt';

interface CanvasStageProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  mode: ViewMode;
  matrixSize: number;
  hasImage: boolean;
  hasContent: boolean;
  validation: CreateValidation;
  overlayStyle?: OverlayMode;
  pixelPreset?: PixelArtPreset;
  onDropzoneClick: () => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  canvasRef,
  mode,
  matrixSize,
  hasImage,
  hasContent,
  validation,
  overlayStyle,
  pixelPreset,
  onDropzoneClick,
}) => {
  // Determine validation status UI
  let statusColor = 'bg-[#F8D348]'; // yellow default
  let statusText = hasContent ? 'TRUE PIXEL ART // AWAITING IMAGE' : 'SAMPLE QR // ENTER CONTENT';

  if (hasImage && hasContent) {
    if (validation.status === 'checking') {
      statusColor = 'bg-[#9381FF]';
      statusText = 'IN-BROWSER VALIDATION IN PROGRESS...';
    } else if (validation.status === 'valid') {
      statusColor = validation.experimental ? 'bg-[#9381FF]' : 'bg-[#76B96D]';
      statusText = validation.experimental
        ? 'EXPERIMENTAL // DECODER PASSED AT TESTED SIZES'
        : validation.fallbackUsed
          ? 'CONVENTIONAL FALLBACK // VALIDATED'
          : validation.renderMode === 'overlay'
            ? `VALID: IMAGE-FIRST OVERLAY${overlayStyle ? ` / ${overlayStyle.toUpperCase()}` : ''}`
            : validation.renderMode === 'pixelart'
              ? `VALID: TRUE PIXEL ART${pixelPreset ? ` / ${pixelPreset.toUpperCase()}` : ''}`
              : `VALID: ${validation.renderMode.toUpperCase()} RENDER`;
    } else if (validation.status === 'failed') {
      statusColor = 'bg-[#FF7597]';
      statusText = validation.fallbackUsed
        ? 'SCAN WARNING // CONVENTIONAL FALLBACK EXPORTED'
        : 'SCAN WARNING // ADJUST CONTRAST OR BRIGHTNESS';
    } else if (validation.status === 'error') {
      statusColor = 'bg-[#FF7597]';
      statusText = validation.errorMessage || 'ERROR VALIDATING SCAN';
    }
  }

  return (
    <div className="flex flex-col h-full w-full">
      {/* Retro Window Bar */}
      <div className="bg-[#1E1E1E] text-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-2 sm:px-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 bg-[#FF7597] border border-white" />
            <span className="w-3 h-3 bg-[#F8D348] border border-white" />
            <span className="w-3 h-3 bg-[#B7C49B] border border-white" />
          </div>
          <span className="font-heading font-bold text-[10px] sm:text-xs text-white tracking-wider ml-1">
            PIXEL_PREVIEW.CANVAS // ARTWORK STAGE
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span className="hidden sm:inline bg-[#F3EEDF] text-[#1E1E1E] px-1.5 py-0.5 border border-white font-bold">
            {matrixSize}×{matrixSize} FULL MATRIX
          </span>
          <span className="bg-[#B7C49B] text-[#1E1E1E] px-1.5 py-0.5 font-bold uppercase">
            MODE: {mode}
          </span>
          <span className="hidden lg:inline bg-[#F3EEDF] text-[#1E1E1E] px-1.5 py-0.5 border border-white font-bold uppercase">
            RENDER: {validation.renderMode}
          </span>
        </div>
      </div>

      {/* Main Canvas Stage with retro cream checkerboard backdrop */}
      <div className="relative w-full flex-1 min-h-[480px] md:min-h-[540px] retro-checker-bg border-[3px] border-t-0 border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] flex flex-col items-center justify-center p-4 sm:p-8 overflow-hidden">
        {/* Top Left Scan Validation Badge */}
        <div className="absolute top-4 left-4 bg-white border-2 border-[#1E1E1E] px-2.5 py-1.5 shadow-[2px_2px_0px_#1E1E1E] flex items-center gap-2 z-10">
          <span className={`w-2.5 h-2.5 ${statusColor} border border-[#1E1E1E]`} />
          <div className="text-[9px] font-mono leading-tight">
            <span className="text-[#78716C] font-bold block">SCAN STATUS</span>
            <span className="text-[#1E1E1E] font-bold">{statusText}</span>
          </div>
        </div>

        {/* Top Right Specs Badge */}
        <div className="absolute top-4 right-4 bg-white border-2 border-[#1E1E1E] px-2.5 py-1.5 shadow-[2px_2px_0px_#1E1E1E] hidden sm:flex items-center gap-2 z-10">
          <span className="text-[9px] font-mono text-[#1E1E1E] font-bold">
            ZXING EXACT-PAYLOAD CHECK · {validation.checkedSizes?.length ?? 0} SIZES
          </span>
        </div>

        {/* Bottom Left Specs Badge */}
        <div className="absolute bottom-4 left-4 bg-[#FAF6EE] border-2 border-[#1E1E1E] px-2 py-1 shadow-[2px_2px_0px_#1E1E1E] hidden md:flex items-center gap-2 z-10">
          <span className="font-mono text-[9px] text-[#78716C]">IMAGE-FIRST OVERLAY MAPPING</span>
          <span className="bg-[#1E1E1E] text-white font-mono text-[9px] px-1 font-bold">
            {matrixSize}×{matrixSize} MTRX
          </span>
        </div>

        {/* Bottom Right ISO Badge */}
        <div className="absolute bottom-4 right-4 bg-white border-2 border-[#1E1E1E] px-2 py-1 shadow-[2px_2px_0px_#1E1E1E] hidden md:flex items-center gap-1.5 z-10">
          <span className="font-mono text-[10px] text-[#1E1E1E] font-bold">TYPE: ISO/IEC 18004</span>
        </div>

        {/* Card / stamp frame is baked into the canvas by the render engine */}
        <div className="relative transition-all duration-200">
          <div
            onClick={() => {
              if (!hasImage) onDropzoneClick();
            }}
            className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] md:w-[560px] md:h-[560px] flex items-center justify-center cursor-pointer select-none"
            title={hasImage ? 'Live Pixel QR Canvas' : 'Click to upload image'}
          >
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="pixel-canvas w-full h-full block"
            />

            {!hasImage && hasContent && (
              <div className="absolute inset-0 bg-[#FAF6EE]/20 flex flex-col items-center justify-center pointer-events-none p-3 text-center">
                <span className="bg-[#1E1E1E] text-white font-mono text-[10px] font-bold px-2 py-1 shadow-[2px_2px_0px_#1E1E1E]">
                  CLICK TO UPLOAD IMAGE
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
