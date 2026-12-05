import type React from 'react';
import { PixelButton } from '../../../components/ui/PixelButton';
import type { CreateState } from './types';

interface MobilePreviewStageProps {
  state: CreateState;
  matrixSize: number;
  onDropzoneClick: () => void;
  onOpenZoom: () => void;
}

/** Artwork stage from stitch_custom_design_system (2) — compact, preview-first. */
export const MobilePreviewStage: React.FC<MobilePreviewStageProps> = ({
  state,
  matrixSize,
  onDropzoneClick,
  onOpenZoom,
}) => {
  const { previewCanvasRef, mode, hasImage, payload } = state;
  const hasContent = payload.trim().length > 0;

  return (
    <section className="w-full">
      {/* Retro window bar */}
      <div className="bg-[#1E1E1E] text-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex gap-1 shrink-0">
            <span className="w-2.5 h-2.5 bg-[#FF7597] border border-white" />
            <span className="w-2.5 h-2.5 bg-[#F8D348] border border-white" />
            <span className="w-2.5 h-2.5 bg-[#B7C49B] border border-white" />
          </div>
          <span className="font-mono text-[9px] font-bold text-white tracking-tight truncate">
            PIXEL_PREVIEW
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[8px] text-white shrink-0">
          <span className="bg-[#F3EEDF] text-[#1E1E1E] px-1.5 py-0.5 border border-white font-bold whitespace-nowrap">
            {matrixSize}×{matrixSize} MTRX
          </span>
          <span className="bg-[#B7C49B] text-[#1E1E1E] px-1.5 py-0.5 font-bold uppercase">
            {mode}
          </span>
          <PixelButton
            type="button"
            enableExplosion={false}
            disabled={!hasImage}
            onClick={onOpenZoom}
            popupMsg="ZOOM PREVIEW"
            className={`font-mono text-[8px] px-1.5 py-0.5 border border-white font-bold whitespace-nowrap ${
              hasImage
                ? 'bg-white text-[#1E1E1E] hover:bg-[#FFD0DC]'
                : 'bg-white/40 text-white/60 cursor-not-allowed'
            }`}
          >
            ZOOM
          </PixelButton>
        </div>
      </div>

      {/* Checkerboard stage */}
      <div className="relative w-full min-h-90 retro-checker-bg border-[3px] border-t-0 border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] flex flex-col items-center justify-center p-3 overflow-hidden">
        {/* <div className="w-full flex items-center justify-between gap-2 px-1 mb-1.5 z-10">
          <div className="bg-white border-2 border-[#1E1E1E] px-1.5 py-0.5 shadow-[2px_2px_0px_#1E1E1E] flex items-center gap-1.5 min-w-0">
            <span className={`w-2 h-2 ${statusColor} border border-[#1E1E1E] shrink-0`} />
            <span className="font-mono text-[8px] font-bold text-[#1E1E1E] truncate">
              {statusText}
            </span>
          </div>
          <div className="bg-white border-2 border-[#1E1E1E] px-1.5 py-0.5 shadow-[2px_2px_0px_#1E1E1E] shrink-0 font-mono text-[8px] font-bold text-[#1E1E1E]">
            LVL-H: 30%
          </div>
        </div> */}

        {/* The engine bakes the CARD / STAMP frame into the canvas itself — no
            extra wrapper here, so mobile matches the desktop preview exactly
            (stamp perforations stay transparent over the checkerboard). */}
        <div
          onClick={() => {
            if (!hasImage) onDropzoneClick();
            else onOpenZoom();
          }}
          className={`relative w-56 h-56 ${hasImage ? 'cursor-zoom-in' : 'cursor-pointer'}`}
          title={hasImage ? 'Tap to zoom preview' : 'Tap to upload image'}
        >
          <canvas
            ref={previewCanvasRef}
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

        {/* <div className="w-full flex items-center justify-between gap-2 px-1 mt-1.5 z-10">
          <div className="bg-[#FAF6EE] border-2 border-[#1E1E1E] px-1.5 py-0.5 shadow-[2px_2px_0px_#1E1E1E] font-mono text-[9px] font-bold text-[#1E1E1E]">
            MATRIX: {matrixSize}×{matrixSize} MTRX
          </div>
          <div className="bg-white border-2 border-[#1E1E1E] px-1.5 py-0.5 shadow-[2px_2px_0px_#1E1E1E] font-mono text-[9px] font-bold text-[#1E1E1E]">
            TYPE: ISO 18004
          </div>
        </div> */}
      </div>
    </section>
  );
};
