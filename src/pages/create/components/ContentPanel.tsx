import React, { useState } from 'react';
import { IconChevronUp } from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';
import type { QrMatrix } from '../../../engine/qr/types';
import type { DetailChoice } from '../../../engine/qr/detailBoost';

interface ContentPanelProps {
  payload: string;
  onChangePayload: (val: string) => void;
  qrMatrix: QrMatrix | null;
  detailChoice: DetailChoice;
  onChangeDetailChoice: (choice: DetailChoice) => void;
  effectivePayload: string;
  boostSuffix: string;
  boostVersion: number;
}

export const ContentPanel: React.FC<ContentPanelProps> = ({
  payload,
  onChangePayload,
  qrMatrix,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const matrixSize = qrMatrix ? `${qrMatrix.size}×${qrMatrix.size}` : '29×29';

  return (
    <div className="bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-4 flex flex-col">
      <PixelButton
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        enableExplosion={false}
        className="w-full flex items-center justify-between pb-3 border-b-2 border-dashed border-[#1E1E1E] text-left"
      >
        <div className="flex items-center gap-2">
          <span className="bg-[#B7C49B] text-[#1E1E1E] font-mono text-xs px-1.5 py-0.5 border border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] font-bold">
            01
          </span>
          <span className="font-heading font-bold text-xs text-[#1E1E1E] tracking-wider uppercase">
            CONTENT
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
        <div className="flex flex-col gap-2.5 pt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] font-bold text-[#1E1E1E] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#B7C49B] border border-[#1E1E1E]" /> LINK URL / TEXT
            </span>
            <span className="font-mono text-[10px] text-[#1E1E1E] font-bold border-2 border-[#1E1E1E] bg-[#FAF6EE] px-1.5 py-0.5 shadow-[1px_1px_0px_#1E1E1E]">
              {matrixSize} MTRX
            </span>
          </div>

          <div className="relative flex items-center">
            <input
              type="text"
              value={payload}
              onChange={(e) => onChangePayload(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-[#FAF6EE] text-[#1E1E1E] font-mono text-xs px-3 py-2 border-2 border-[#1E1E1E] focus:outline-none focus:bg-white focus:shadow-[2px_2px_0px_#1E1E1E] shadow-inner transition-all placeholder-[#A8A29E]"
            />
          </div>

          {/* <div className="flex flex-col gap-1">
            <span className="font-mono text-[10px] font-bold text-[#1E1E1E] uppercase tracking-tight">
              DETAIL BOOST
            </span>
            <div className="flex flex-wrap gap-1">
              {DETAIL_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChangeDetailChoice(option.value)}
                  className={`font-mono text-[9px] font-bold px-2 py-1 border-2 border-[#1E1E1E] ${
                    detailChoice === option.value
                      ? 'bg-[#B7C49B] shadow-[1px_1px_0px_#1E1E1E]'
                      : 'bg-[#FAF6EE] hover:bg-[#E2EAD6]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div> */}

          {/* {boostSuffix ? (
            <div className="border-2 border-[#1E1E1E] bg-[#FEF4C9] p-2 shadow-[1px_1px_0px_#1E1E1E]">
              <p className="font-mono text-[9px] text-[#1E1E1E] font-bold uppercase">
                MATRIX v{boostVersion} — DECODED TEXT INCLUDES A VISIBLE SUFFIX
              </p>
              <details className="mt-1">
                <summary className="font-mono text-[9px] text-[#78716C] cursor-pointer">
                  SHOW EXACT ENCODED PAYLOAD
                </summary>
                <code className="block mt-1 font-mono text-[9px] break-all text-[#1E1E1E]">{effectivePayload}</code>
              </details>
            </div>
          ) : null}

          <p className="text-[10px] font-mono text-[#78716C] leading-relaxed">
            EC level {qrMatrix?.ecLevel ?? 'H'} · version {qrMatrix?.version ?? 1}. Error correction
            restores damaged codewords; it does not make individual modules freely editable.
          </p> */}
        </div>
      )}
    </div>
  );
};
