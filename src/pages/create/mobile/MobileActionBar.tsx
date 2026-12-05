import type React from 'react';
import { IconDownload, IconLock } from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';
import type { GenerationMode } from '../../../engine/renderer/generate';
import type { ScaleMultiplier, ViewMode } from '../useCreateState';
import type { CreateState } from './types';

interface MobileActionBarProps {
  state: CreateState;
}

const MOBILE_SCALES: ScaleMultiplier[] = [1, 2, 4, 8];

/** Sticky arcade footer from stitch_custom_design_system (2). */
export const MobileActionBar: React.FC<MobileActionBarProps> = ({ state }) => {
  const hasContent = Boolean(state.effectivePayload);
  const modeClass = (mode: ViewMode) =>
    `font-mono text-[10px] px-2 py-1 font-bold border-2 ${
      state.mode === mode
        ? 'bg-[#B7C49B] text-[#1E1E1E] border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
        : 'border-transparent text-[#1E1E1E] hover:bg-white'
    }`;

  return (
    <footer className="w-full mt-3 bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-2 flex flex-col gap-2 sticky bottom-0 z-20">
      <div className="flex items-center justify-between gap-2 w-full">
        <div className="flex items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-0.5 shadow-[2px_2px_0px_#1E1E1E] shrink-0">
          <PixelButton
            type="button"
            enableExplosion={false}
            onClick={() => state.setMode('card')}
            popupMsg="MODE: CARD"
            className={modeClass('card')}
          >
            CARD
          </PixelButton>
          <PixelButton
            type="button"
            enableExplosion={false}
            onClick={() => state.setMode('stamp')}
            popupMsg="MODE: STAMP"
            className={modeClass('stamp')}
          >
            STAMP
          </PixelButton>
        </div>

        <div className="flex items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-0.5 shadow-[2px_2px_0px_#1E1E1E] overflow-x-auto min-w-0">
          {MOBILE_SCALES.map((scale) => (
            <PixelButton
              key={scale}
              type="button"
              enableExplosion={false}
              onClick={() => state.setScale(scale)}
              popupMsg={`${scale}X SCALE`}
              className={`font-mono text-[10px] px-2 py-0.5 font-bold shrink-0 ${
                state.scale === scale
                  ? 'bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                  : 'border border-transparent text-[#1E1E1E] hover:bg-white'
              }`}
            >
              {scale}×
            </PixelButton>
          ))}
        </div>
      </div>

      {/* Render mode lives in the bottom bar, next to the other output controls. */}
      <div className="flex items-center gap-2 w-full">
        <div className="flex flex-1 items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-0.5 shadow-[2px_2px_0px_#1E1E1E] min-w-0">
          {(['overlay', 'pixelart'] as GenerationMode[]).map((renderMode) => (
            <PixelButton
              key={renderMode}
              type="button"
              enableExplosion={false}
              onClick={() => state.setGenerationMode(renderMode)}
              popupMsg={`${renderMode.toUpperCase()} RENDER`}
              className={`flex-1 font-mono text-[9px] font-bold py-0.5 uppercase border-r-2 last:border-r-0 border-[#1E1E1E] ${
                state.generationMode === renderMode
                  ? 'bg-[#B7C49B] text-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                  : 'text-[#78716C] hover:bg-white'
              }`}
            >
              {renderMode}
            </PixelButton>
          ))}
        </div>
      </div>

      <PixelButton
        type="button"
        disabled={!state.hasImage || !hasContent || state.isExporting}
        onClick={state.handleDownloadPNG}
        popupMsg="EXPORTING PNG"
        className={`w-full font-mono text-[10px] font-bold px-3 py-2 border-[3px] border-[#1E1E1E] flex items-center justify-center gap-2 transition-all ${
          state.hasImage && hasContent
            ? 'bg-[#B7C49B] hover:bg-[#c6d4ab] text-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E]'
            : 'bg-[#E5E5E5] text-[#78716C] shadow-none'
        }`}
      >
        {state.isExporting ? (
          <>
            <span className="w-3 h-3 border-2 border-[#1E1E1E] border-t-transparent animate-spin inline-block" />
            EXPORTING PIXELS...
          </>
        ) : state.hasImage && hasContent ? (
          <>
            <IconDownload className="w-3.5 h-3.5" />
            DOWNLOAD PNG
          </>
        ) : (
          <>
            <IconLock className="w-3.5 h-3.5" />
            {state.hasImage ? 'DOWNLOAD PNG (ENTER CONTENT FIRST)' : 'DOWNLOAD PNG (UPLOAD IMAGE FIRST)'}
          </>
        )}
      </PixelButton>

      {state.exportNotice && (
        <div
          role="status"
          className={`font-mono text-[9px] font-bold leading-tight px-2 py-1.5 border-[3px] border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${
            state.exportNotice.level === 'error' ? 'bg-[#FFE0DB] text-[#1E1E1E]' : 'bg-[#FFF7DB] text-[#1E1E1E]'
          }`}
        >
          {state.exportNotice.message}
        </div>
      )}
    </footer>
  );
};
