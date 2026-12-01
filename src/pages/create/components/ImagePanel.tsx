import React, { useState, useRef } from 'react';
import {
  IconChevronUp,
  IconUpload,
  IconFolder,
  IconReset,
  IconCheck,
  IconClose,
} from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';
import { RetroSlider } from '../../../components/ui/RetroSlider';

interface ImagePanelProps {
  imageName: string | null;
  hasImage: boolean;
  onLoadFile: (file: File) => void;
  onClearImage: () => void;
  adjustments: {
    zoom: number;
    setZoom: (val: number) => void;
    posX: number;
    setPosX: (val: number) => void;
    posY: number;
    setPosY: (val: number) => void;
    brightness: number;
    setBrightness: (val: number) => void;
    contrast: number;
    setContrast: (val: number) => void;
    saturation: number;
    setSaturation: (val: number) => void;
  };
  onResetAdjustments: () => void;
  subjectCrop: boolean;
  onChangeSubjectCrop: (enabled: boolean) => void;
  pixelResolution: number;
  onChangePixelResolution: (value: number) => void;
  pixelPreset: import('../../../engine/renderer/pixelArt').PixelArtPreset;
  onChangePixelPreset: (preset: import('../../../engine/renderer/pixelArt').PixelArtPreset) => void;
}

export const ImagePanel: React.FC<ImagePanelProps> = ({
  imageName,
  hasImage,
  onLoadFile,
  onClearImage,
  adjustments,
  onResetAdjustments,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onLoadFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-4 flex flex-col gap-3">
      {/* Header */}
      <PixelButton
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        enableExplosion={false}
        className="w-full flex items-center justify-between pb-3 border-b-2 border-dashed border-[#1E1E1E] text-left"
      >
        <div className="flex items-center gap-2">
          <span className="bg-[#B7C49B] text-[#1E1E1E] font-mono text-xs px-1.5 py-0.5 border border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] font-bold">
            02
          </span>
          <span className="font-heading font-bold text-xs text-[#1E1E1E] tracking-wider uppercase">
            FULL MATRIX PIXEL ART
          </span>
        </div>
        <div
          className="text-[#1E1E1E] transition-transform duration-200"
          style={{ transform: isOpen ? 'rotate(0deg)' : 'rotate(180deg)' }}
        >
          <IconChevronUp className="w-4 h-4" />
        </div>
      </PixelButton>

      {isOpen && (
        <div className="flex flex-col gap-3 pt-1">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`pixel-interactive-btn cursor-pointer border-2 border-dashed transition-all p-4 flex flex-col items-center justify-center text-center shadow-inner ${
              isDragOver
                ? 'border-[#1E1E1E] bg-[#E2EAD6]'
                : hasImage
                ? 'border-[#1E1E1E] bg-[#FAF6EE]'
                : 'border-[#1E1E1E] bg-[#FAF6EE] hover:bg-[#E2EAD6]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  onLoadFile(e.target.files[0]);
                }
              }}
            />

            <div className="flex flex-col items-center justify-center gap-2 py-2 w-full">
              <div className="w-9 h-9 border-2 border-[#1E1E1E] bg-white flex items-center justify-center text-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E]">
                {hasImage ? (
                  <IconCheck className="w-5 h-5 text-[#76B96D]" />
                ) : (
                  <IconUpload className="w-5 h-5 text-[#1E1E1E]" />
                )}
              </div>

              <div className="flex flex-col items-center">
                <span className="text-[11px] font-mono text-[#1E1E1E] font-bold uppercase tracking-tight">
                  {hasImage ? imageName?.toUpperCase() : 'UPLOAD IMAGE TO PIXELIZE'}
                </span>
                <span className="text-[9px] font-mono text-[#78716C] mt-0.5">
                  {hasImage ? 'CLICK TO REPLACE · MAPS ENTIRE MATRIX' : 'PNG, JPG, WEBP (MAX 10MB)'}
                </span>
              </div>

              <div className="mt-1 bg-[#B7C49B] hover:bg-[#E2EAD6] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] px-3 py-1 text-[10px] font-mono font-bold flex items-center gap-1.5 cursor-pointer">
                <IconFolder className="w-3.5 h-3.5" />
                <span>{hasImage ? 'CHANGE FILE' : 'BROWSE FILE'}</span>
              </div>
            </div>
          </div>

          {/* Clear image button if image loaded */}
          {hasImage && (
            <div className="flex justify-end">
              <PixelButton
                type="button"
                onClick={onClearImage}
                popupMsg="IMAGE CLEARED"
                className="bg-white hover:bg-[#FFD0DC] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] px-2 py-1 text-[10px] flex items-center gap-1 font-bold"
              >
                <IconClose className="w-3 h-3 text-[#FF7597]" />
                <span>REMOVE IMAGE</span>
              </PixelButton>
            </div>
          )}

          {/* Pixel-art preset — controls real processing parameters */}
          {/* <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold text-[#1E1E1E] uppercase">
              PIXEL-ART PRESET
            </span>
            <select
              value={pixelPreset}
              onChange={(e) => onChangePixelPreset(e.target.value as import('../../../engine/renderer/pixelArt').PixelArtPreset)}
              className="w-full font-mono text-[10px] p-1.5 bg-[#FAF6EE] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]"
            >
              <option value="retro8">RETRO 8-BIT · 16 COLORS</option>
              <option value="retro16">RETRO 16-BIT · 24 COLORS</option>
              <option value="fine">FINE PIXEL ART · 48 COLORS</option>
            </select>
          </div> */}

          {/* Pixel-art resolution (optional override; snapped to QR grid) */}
          {/* <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold text-[#1E1E1E] uppercase">
              PIXEL-ART RESOLUTION
            </span>
            <select
              value={pixelResolution}
              onChange={(e) => onChangePixelResolution(Number(e.target.value))}
              className="w-full font-mono text-[10px] p-1.5 bg-[#FAF6EE] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]"
            >
              <option value={0}>AUTO · FROM PRESET + QR SIZE</option>
              <option value={64}>64 × 64 · BOLD PIXELS</option>
              <option value={96}>96 × 96 · MEDIUM</option>
              <option value={128}>128 × 128 · DETAILED</option>
              <option value={160}>160 × 160 · FINE</option>
            </select>
          </div> */}

          {/* Subject-focused crop (heuristic, no external service) */}
          {/* <PixelButton
            type="button"
            onClick={() => onChangeSubjectCrop(!subjectCrop)}
            popupMsg={subjectCrop ? 'SUBJECT CROP OFF' : 'SUBJECT CROP ON'}
            className={`w-full font-mono text-[10px] font-bold py-1.5 px-2 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] flex items-center justify-center gap-1.5 ${
              subjectCrop ? 'bg-[#E0DCFF]' : 'bg-[#FAF6EE] hover:bg-[#E2EAD6]'
            }`}
          >
            <span className={`w-2 h-2 border border-[#1E1E1E] ${subjectCrop ? 'bg-[#9381FF]' : 'bg-white'}`} />
            SUBJECT-FOCUSED CROP (HEURISTIC)
          </PixelButton> */}

          {/* Sliders with charming retro-tint tracks */}
          <div className="flex flex-col gap-2 pt-1">
            <RetroSlider
              label="ZOOM"
              min={1.0}
              max={3.0}
              step={0.05}
              value={adjustments.zoom}
              displayValue={`${adjustments.zoom.toFixed(2)}×`}
              fillColorClass="bg-[#FEF4C9]"
              onChange={adjustments.setZoom}
            />
            <RetroSlider
              label="POS X"
              min={-50}
              max={50}
              step={1}
              value={adjustments.posX}
              displayValue={`${Math.round(adjustments.posX)}%`}
              fillColorClass="bg-[#DCF0D8]"
              onChange={adjustments.setPosX}
            />
            <RetroSlider
              label="POS Y"
              min={-50}
              max={50}
              step={1}
              value={adjustments.posY}
              displayValue={`${Math.round(adjustments.posY)}%`}
              fillColorClass="bg-[#DCF0D8]"
              onChange={adjustments.setPosY}
            />
            <RetroSlider
              label="BRIGHT"
              min={-100}
              max={100}
              step={1}
              value={adjustments.brightness}
              displayValue={`${adjustments.brightness > 0 ? '+' : ''}${Math.round(adjustments.brightness)}%`}
              fillColorClass="bg-[#FEF4C9]"
              onChange={adjustments.setBrightness}
            />
            <RetroSlider
              label="CONTRAST"
              min={-100}
              max={100}
              step={1}
              value={adjustments.contrast}
              displayValue={`${adjustments.contrast > 0 ? '+' : ''}${Math.round(adjustments.contrast)}%`}
              fillColorClass="bg-[#E0DCFF]"
              onChange={adjustments.setContrast}
            />
            <RetroSlider
              label="SATURATE"
              min={-100}
              max={100}
              step={1}
              value={adjustments.saturation}
              displayValue={`${adjustments.saturation > 0 ? '+' : ''}${Math.round(adjustments.saturation)}%`}
              fillColorClass="bg-[#FFD0DC]"
              onChange={adjustments.setSaturation}
            />

            <div className="pt-1">
              <PixelButton
                type="button"
                onClick={onResetAdjustments}
                popupMsg="CONTROLS RESET"
                className="w-full font-mono text-[10px] font-bold py-2 px-2 bg-[#FAF6EE] hover:bg-[#E2EAD6] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] flex items-center justify-center gap-1.5"
              >
                <IconReset className="w-3.5 h-3.5" />
                <span>RESET CONTROLS</span>
              </PixelButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
