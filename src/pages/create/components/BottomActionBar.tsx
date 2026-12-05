import React from 'react';
import { IconDownload, IconLock } from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';
import type { GenerationMode } from '../../../engine/renderer/generate';
import type { ExportNotice, ScaleMultiplier, ViewMode } from '../useCreateState';

interface BottomActionBarProps {
  mode: ViewMode;
  onChangeMode: (m: ViewMode) => void;
  generationMode: GenerationMode;
  onChangeGenerationMode: (m: GenerationMode) => void;
  scale: ScaleMultiplier;
  onChangeScale: (s: ScaleMultiplier) => void;
  hasImage: boolean;
  hasContent: boolean;
  isExporting: boolean;
  notice?: ExportNotice | null;
  onDownload: () => void;
}

const SCALE_DIMS: Record<ScaleMultiplier, string> = {
  1: '721 × 721 PX',
  2: '1,443 × 1,443 PX',
  4: '2,886 × 2,886 PX',
  6: '4,329 × 4,329 PX',
  8: '5,772 × 5,772 PX',
};

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  mode,
  onChangeMode,
  generationMode,
  onChangeGenerationMode,
  scale,
  onChangeScale,
  hasImage,
  hasContent,
  isExporting,
  notice,
  onDownload,
}) => {
  return (
    <footer className="w-full mt-5 bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-3 sm:p-4 flex flex-col md:flex-row items-center justify-between gap-4 sticky bottom-0 z-20">
      {/* Left controls: Mode & Resolution Multipliers */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full md:w-auto">
        {/* Mode Toggle */}
        <div className="flex items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-1 shadow-[2px_2px_0px_#1E1E1E]">
          <PixelButton
            type="button"
            onClick={() => onChangeMode('card')}
            popupMsg="CARD MODE"
            className={`font-mono text-xs px-3 py-1 font-bold ${
              mode === 'card'
                ? 'bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                : 'text-[#1E1E1E] hover:bg-white'
            }`}
          >
            CARD
          </PixelButton>
          <PixelButton
            type="button"
            onClick={() => onChangeMode('stamp')}
            popupMsg="STAMP MODE"
            className={`font-mono text-xs px-3 py-1 font-bold ${
              mode === 'stamp'
                ? 'bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                : 'text-[#1E1E1E] hover:bg-white'
            }`}
          >
            STAMP
          </PixelButton>
        </div>

        {/* Rendering mode */}
        <div className="flex items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-1 shadow-[2px_2px_0px_#1E1E1E]">
          {(['overlay','pixelart'] as GenerationMode[]).map((m) => (
            <PixelButton
              key={m}
              type="button"
              onClick={() => onChangeGenerationMode(m)}
              popupMsg={`${m.toUpperCase()} RENDER`}
              className={`font-mono text-xs px-2 py-1 font-bold uppercase ${
                generationMode === m
                  ? m === 'experimental'
                    ? 'bg-[#E0DCFF] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                    : 'bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                  : 'text-[#1E1E1E] hover:bg-white'
              }`}
            >
              {m}
            </PixelButton>
          ))}
        </div>

        {/* Resolution Scale Multipliers */}
        <div className="flex items-center bg-[#FAF6EE] border-2 border-[#1E1E1E] p-1 shadow-[2px_2px_0px_#1E1E1E]">
          {([1, 2, 4, 6, 8] as ScaleMultiplier[]).map((s) => (
            <PixelButton
              key={s}
              type="button"
              onClick={() => onChangeScale(s)}
              popupMsg={`${s}X SCALE`}
              className={`font-mono text-xs px-2.5 py-1 font-bold ${
                scale === s
                  ? 'bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                  : 'text-[#1E1E1E] hover:bg-white'
              }`}
            >
              {s}×
            </PixelButton>
          ))}
        </div>

        {/* Pixel Dimension Readout */}
        <div className="bg-[#FAF6EE] border-2 border-[#1E1E1E] px-2.5 py-1 shadow-[2px_2px_0px_#1E1E1E]">
          <span className="font-mono text-xs font-bold text-[#1E1E1E] whitespace-nowrap">
            {SCALE_DIMS[scale]}
          </span>
        </div>
      </div>

      {/* Right: Export / Download PNG Button */}
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 w-full md:w-auto justify-end">
        <span className="text-[10px] font-mono uppercase text-[#78716C]">
          {hasImage && hasContent
            ? 'FULL MATRIX READY TO EXPORT'
            : !hasImage
              ? 'UPLOAD IMAGE TO UNLOCK DOWNLOAD'
              : 'ENTER CONTENT TO UNLOCK DOWNLOAD'}
        </span>

        <PixelButton
          type="button"
          disabled={!hasImage || !hasContent || isExporting}
          onClick={onDownload}
          popupMsg="EXPORTING PNG"
          className={`w-full md:w-auto font-mono text-xs font-bold px-6 py-2.5 border-[3px] flex items-center justify-center gap-2 transition-all ${
            hasImage && hasContent
              ? 'bg-[#B7C49B] hover:bg-[#c6d4ab] text-[#1E1E1E] border-[#1E1E1E] shadow-[4px_4px_0px_#1E1E1E] cursor-pointer'
              : 'bg-[#E5E5E5] text-[#78716C] border-[#1E1E1E] opacity-60 cursor-not-allowed shadow-none'
          }`}
        >
          {isExporting ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-[#1E1E1E] border-t-transparent animate-spin inline-block" />
              <span>EXPORTING PIXELS...</span>
            </>
          ) : hasImage && hasContent ? (
            <>
              <IconDownload className="w-4 h-4" />
              <span>DOWNLOAD PNG</span>
            </>
          ) : (
            <>
              <IconLock className="w-4 h-4" />
              <span>{hasImage ? 'CONTENT REQUIRED TO EXPORT' : 'IMAGE REQUIRED TO EXPORT'}</span>
            </>
          )}
        </PixelButton>

        {notice && (
          <span
            role="status"
            className={`w-full md:w-auto font-mono text-[10px] font-bold leading-tight px-2 py-1 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] ${
              notice.level === 'error' ? 'bg-[#FFE0DB] text-[#1E1E1E]' : 'bg-[#FFF7DB] text-[#1E1E1E]'
            }`}
          >
            {notice.message}
          </span>
        )}
      </div>
    </footer>
  );
};
