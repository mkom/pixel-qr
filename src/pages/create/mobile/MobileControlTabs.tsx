import { useState } from 'react';
import type React from 'react';
import {
  IconCheck,
  IconClose,
  IconFolder,
  IconReset,
  IconUpload,
} from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';
import { RetroSlider } from '../../../components/ui/RetroSlider';
import type { CreateState } from './types';

interface MobileControlTabsProps {
  state: CreateState;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

/** The two-tab control deck from stitch_custom_design_system (2). */
export const MobileControlTabs: React.FC<MobileControlTabsProps> = ({ state, fileInputRef }) => {
  const [activeTab, setActiveTab] = useState<'content' | 'image'>('content');
  const [isDragOver, setIsDragOver] = useState(false);
  const matrixSize = state.qrMatrix ? state.qrMatrix.size : 29;

  const tabClass = (active: boolean) =>
    `flex-1 font-mono text-[10px] font-bold px-2 py-1.5 border-r-[3px] border-[#1E1E1E] transition-colors ${
      active
        ? 'bg-[#B7C49B] text-[#1E1E1E]'
        : 'bg-[#FAF6EE] text-[#78716C] hover:bg-[#E2EAD6]'
    }`;

  return (
    <section className="w-full mt-3 bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E]">
      {/* Tab rail */}
      <div className="flex border-b-[3px] border-[#1E1E1E]">
        <PixelButton
          type="button"
          enableExplosion={false}
          onClick={() => setActiveTab('content')}
          className={tabClass(activeTab === 'content')}
        >
          01 CONTENT
        </PixelButton>
        <PixelButton
          type="button"
          enableExplosion={false}
          onClick={() => setActiveTab('image')}
          className={`${tabClass(activeTab === 'image')} border-r-0`}
        >
          02 PIXEL ART
        </PixelButton>
      </div>

      {/* 01 — CONTENT */}
      <div className={`p-2.5 flex flex-col gap-1.5 ${activeTab === 'content' ? '' : 'hidden'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] font-bold text-[#1E1E1E] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-[#B7C49B] border border-[#1E1E1E]" />
            LINK URL / TEXT
          </span>
          <span className="font-mono text-[9px] font-bold text-[#1E1E1E] border-2 border-[#1E1E1E] bg-[#FAF6EE] px-1.5 py-0.5 shadow-[1px_1px_0px_#1E1E1E] whitespace-nowrap">
            {matrixSize}×{matrixSize} MTRX
          </span>
        </div>

        <input
          type="text"
          value={state.payload}
          onChange={(e) => state.setPayload(e.target.value)}
          placeholder="https://example.com"
          className="w-full bg-white text-[#1E1E1E] font-mono text-[11px] px-2 py-1.5 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] focus:outline-none focus:shadow-[2px_2px_0px_#1E1E1E] placeholder-[#A8A29E] transition-all"
        />

        {/* <p className="font-mono text-[9px] text-[#78716C] leading-relaxed">
          Renders with ISO Level-H error correction (30% recovery reserved for pixel art core).
        </p> */}

        {/* <div className="flex items-center justify-between gap-2 border-2 border-[#1E1E1E] bg-[#FAF6EE] px-2 py-1 shadow-[1px_1px_0px_#1E1E1E]">
          <span className="font-mono text-[9px] font-bold text-[#1E1E1E] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-[#B7C49B] border border-[#1E1E1E]" />
            PAYLOAD READY
          </span>
          <span className="font-mono text-[9px] font-bold text-[#1E1E1E]">V{state.boostVersion} STD</span>
        </div> */}

        {/* Advanced: still reachable on mobile, hidden by default to match the reference. */}
        {/* <details className="bg-[#FAF6EE] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-mono text-[9px] font-bold text-[#1E1E1E] px-2 py-1.5 flex items-center justify-between">
            <span>ADVANCED · DETAIL BOOST</span>
            <span>+</span>
          </summary>
          <div className="px-2 pb-2 pt-2 border-t-2 border-dashed border-[#1E1E1E] flex flex-wrap gap-1">
            {DETAIL_OPTIONS.map((option) => (
              <PixelButton
                key={option.value}
                type="button"
                enableExplosion={false}
                onClick={() => state.setDetailChoice(option.value)}
                className={`font-mono text-[8px] font-bold px-1.5 py-1 border-2 border-[#1E1E1E] ${
                  state.detailChoice === option.value
                    ? 'bg-[#B7C49B] text-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]'
                    : 'bg-white text-[#78716C] hover:bg-[#E2EAD6]'
                }`}
              >
                {option.label}
              </PixelButton>
            ))}
          </div>
        </details> */}
      </div>

      {/* 02 — PIXEL ART */}
      <div className={`p-2.5 flex flex-col gap-2 ${activeTab === 'image' ? '' : 'hidden'}`}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              state.handleLoadFile(e.dataTransfer.files[0]);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`pixel-interactive-btn cursor-pointer border-2 border-dashed border-[#1E1E1E] p-2.5 flex flex-col items-center gap-1 text-center shadow-inner ${
            isDragOver ? 'bg-[#E2EAD6]' : 'bg-[#FAF6EE] hover:bg-[#E2EAD6]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                state.handleLoadFile(e.target.files[0]);
              }
            }}
          />
          <div className="w-7 h-7 border-2 border-[#1E1E1E] bg-white flex items-center justify-center shadow-[2px_2px_0px_#1E1E1E]">
            {state.hasImage ? (
              <IconCheck className="w-3.5 h-3.5 text-[#76B96D]" />
            ) : (
              <IconUpload className="w-3.5 h-3.5 text-[#1E1E1E]" />
            )}
          </div>
          <span className="font-mono text-[10px] font-bold text-[#1E1E1E] uppercase">
            {state.hasImage ? state.imageName?.toUpperCase() : 'UPLOAD IMAGE TO PIXELIZE'}
          </span>
          <span className="font-mono text-[8px] text-[#78716C]">
            {state.hasImage ? 'CLICK TO REPLACE · MAPS ENTIRE MATRIX' : 'PNG, JPG, WEBP (MAX 10MB)'}
          </span>
          <span className="mt-0.5 bg-[#B7C49B] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] px-2 py-0.5 font-mono text-[9px] font-bold flex items-center gap-1">
            <IconFolder className="w-3 h-3" />
            {state.hasImage ? 'CHANGE FILE' : 'BROWSE FILE'}
          </span>
        </div>

        {state.hasImage && (
          <div className="flex justify-end">
            <PixelButton
              type="button"
              onClick={state.handleClearImage}
              popupMsg="IMAGE CLEARED"
              className="bg-white hover:bg-[#FFD0DC] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] px-2 py-1 text-[9px] flex items-center gap-1 font-bold"
            >
              <IconClose className="w-3 h-3 text-[#FF7597]" />
              REMOVE IMAGE
            </PixelButton>
          </div>
        )}

        <div className="flex flex-col gap-1.5 [&>div]:h-[30px]">
          <RetroSlider
            label="ZOOM"
            min={1.0}
            max={3.0}
            step={0.05}
            value={state.adjustments.zoom}
            displayValue={`${state.adjustments.zoom.toFixed(2)}×`}
            fillColorClass="bg-[#FEF4C9]"
            onChange={state.adjustments.setZoom}
          />
          <RetroSlider
            label="POS X"
            min={-50}
            max={50}
            step={1}
            value={state.adjustments.posX}
            displayValue={`${Math.round(state.adjustments.posX)}%`}
            fillColorClass="bg-[#DCF0D8]"
            onChange={state.adjustments.setPosX}
          />
          <RetroSlider
            label="POS Y"
            min={-50}
            max={50}
            step={1}
            value={state.adjustments.posY}
            displayValue={`${Math.round(state.adjustments.posY)}%`}
            fillColorClass="bg-[#DCF0D8]"
            onChange={state.adjustments.setPosY}
          />
          <RetroSlider
            label="BRIGHT"
            min={-100}
            max={100}
            step={1}
            value={state.adjustments.brightness}
            displayValue={`${state.adjustments.brightness > 0 ? '+' : ''}${Math.round(state.adjustments.brightness)}%`}
            fillColorClass="bg-[#FEF4C9]"
            onChange={state.adjustments.setBrightness}
          />
          <RetroSlider
            label="CONTRAST"
            min={-100}
            max={100}
            step={1}
            value={state.adjustments.contrast}
            displayValue={`${state.adjustments.contrast > 0 ? '+' : ''}${Math.round(state.adjustments.contrast)}%`}
            fillColorClass="bg-[#E0DCFF]"
            onChange={state.adjustments.setContrast}
          />
          <RetroSlider
            label="SATURATE"
            min={-100}
            max={100}
            step={1}
            value={state.adjustments.saturation}
            displayValue={`${state.adjustments.saturation > 0 ? '+' : ''}${Math.round(state.adjustments.saturation)}%`}
            fillColorClass="bg-[#FFD0DC]"
            onChange={state.adjustments.setSaturation}
          />

          <PixelButton
            type="button"
            onClick={state.handleResetAdjustments}
            popupMsg="CONTROLS RESET"
            className="w-full font-mono text-[10px] font-bold py-1.5 bg-[#FAF6EE] hover:bg-[#E2EAD6] text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] flex items-center justify-center gap-1.5"
          >
            <IconReset className="w-3.5 h-3.5" />
            RESET CONTROLS
          </PixelButton>
        </div>

        {/* Advanced processing controls — kept reachable, collapsed by default. */}
        {/* <details className="bg-[#FAF6EE] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer font-mono text-[9px] font-bold text-[#1E1E1E] px-2 py-1.5 flex items-center justify-between">
            <span>ADVANCED · RENDER SETTINGS</span>
            <span>+</span>
          </summary>
          <div className="px-2 pb-2 pt-2 border-t-2 border-dashed border-[#1E1E1E] flex flex-col gap-2">
            <label className="flex flex-col gap-1 font-mono text-[9px] font-bold text-[#1E1E1E] uppercase">
              PIXEL-ART PRESET
              <select
                value={state.pixelPreset}
                onChange={(e) => state.setPixelPreset(e.target.value as PixelArtPreset)}
                className="w-full font-mono text-[9px] p-1.5 bg-white text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]"
              >
                {PRESET_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-mono text-[9px] font-bold text-[#1E1E1E] uppercase">
              PIXEL-ART RESOLUTION
              <select
                value={state.pixelResolution}
                onChange={(e) => state.setPixelResolution(Number(e.target.value))}
                className="w-full font-mono text-[9px] p-1.5 bg-white text-[#1E1E1E] border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E]"
              >
                {RESOLUTION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <PixelButton
              type="button"
              enableExplosion={false}
              onClick={() => state.setSubjectCrop(!state.subjectCrop)}
              className={`w-full font-mono text-[9px] font-bold py-1.5 px-2 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] flex items-center justify-center gap-1.5 ${
                state.subjectCrop ? 'bg-[#E0DCFF] text-[#1E1E1E]' : 'bg-white text-[#78716C]'
              }`}
            >
              <span className={`w-2 h-2 border border-[#1E1E1E] ${state.subjectCrop ? 'bg-[#9381FF]' : 'bg-white'}`} />
              SUBJECT-FOCUSED CROP (HEURISTIC)
            </PixelButton>

            <PixelButton
              type="button"
              enableExplosion={false}
              onClick={() => state.setScale(state.scale === 6 ? 1 : 6)}
              className={`w-full font-mono text-[9px] font-bold py-1.5 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] ${
                state.scale === 6 ? 'bg-[#B7C49B] text-[#1E1E1E]' : 'bg-white text-[#78716C]'
              }`}
            >
              {state.scale === 6 ? 'EXPORT 6× · ON' : 'EXPORT 6× · OFF'}
            </PixelButton>
          </div>
        </details> */}
      </div>
    </section>
  );
};
