import React, { useEffect, useRef } from 'react';
import { PixelButton } from '../../../components/ui/PixelButton';
import type { ValidationResult } from '../../../engine/validation/decode';
import type { CreateState } from './types';

interface QrZoomModalProps {
  isOpen: boolean;
  state: CreateState;
  onClose: () => void;
}

const STATUS_STYLE: Record<ValidationResult['status'], { dot: string; label: string }> = {
  valid: { dot: 'bg-[#B7C49B]', label: 'SCAN-OK: VALID' },
  checking: { dot: 'bg-[#F8D348]', label: 'RENDER: CHECKING' },
  untested: { dot: 'bg-[#78716C]', label: 'STATUS: UNTESTED' },
  failed: { dot: 'bg-[#FF7597]', label: 'WARN: DECODE FAILED' },
  error: { dot: 'bg-[#FF7597]', label: 'WARN: VALIDATION ERROR' },
};

/** Fullscreen zoom preview of the finished QR artwork (mobile only). */
export const QrZoomModal: React.FC<QrZoomModalProps> = ({ isOpen, state, onClose }) => {
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const matrixSize = state.qrMatrix ? state.qrMatrix.size : 29;
  const { generation, mode } = state;

  // Snapshot the finished render into this modal's own canvas. The live
  // previewCanvasRef stays untouched so the stage keeps rendering as before.
  useEffect(() => {
    if (!isOpen) return;
    const source = generation?.canvas;
    const target = zoomCanvasRef.current;
    if (!source || !target) return;

    target.width = source.width;
    target.height = source.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(source, 0, 0);
    }
  }, [isOpen, generation]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const status = STATUS_STYLE[state.validation.status] ?? STATUS_STYLE.untested;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#1E1E1E]/60 z-40 cursor-pointer"
      />

      {/* Zoom window */}
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 pointer-events-none">
        <div className="w-full max-w-sm pointer-events-auto">
          {/* Retro window bar */}
          <div className="bg-[#1E1E1E] text-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex gap-1 shrink-0">
                <span className="w-2.5 h-2.5 bg-[#FF7597] border border-white" />
                <span className="w-2.5 h-2.5 bg-[#F8D348] border border-white" />
                <span className="w-2.5 h-2.5 bg-[#B7C49B] border border-white" />
              </div>
              <span className="font-mono text-[9px] font-bold text-white tracking-tight truncate">
                QR_ZOOM_PREVIEW
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[8px] text-white shrink-0">
              <span className="bg-[#F3EEDF] text-[#1E1E1E] px-1.5 py-0.5 border border-white font-bold whitespace-nowrap">
                {matrixSize}×{matrixSize} MTRX
              </span>
              <span className="bg-[#B7C49B] text-[#1E1E1E] px-1.5 py-0.5 font-bold uppercase">
                {mode}
              </span>
            </div>
          </div>

          {/* Checkerboard stage */}
          <div className="bg-[#FAF6EE] retro-checker-bg border-[3px] border-t-0 border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-3">
            <canvas
              ref={zoomCanvasRef}
              className="pixel-canvas w-full h-auto block"
            />
          </div>

          {/* Status bar */}
          <div className="bg-white border-[3px] border-t-0 border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] p-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`w-2.5 h-2.5 ${status.dot} border border-[#1E1E1E] shrink-0`} />
              <span className="font-mono text-[9px] font-bold text-[#1E1E1E] truncate">
                {status.label}
              </span>
            </div>
            <PixelButton
              type="button"
              enableExplosion={false}
              onClick={onClose}
              popupMsg="CLOSE"
              className="bg-[#FAF6EE] hover:bg-[#FFD0DC] text-[#1E1E1E] font-mono text-[9px] px-2.5 py-1 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] font-bold shrink-0"
            >
              <span>[X] CLOSE</span>
            </PixelButton>
          </div>
        </div>
      </div>
    </>
  );
};

export default QrZoomModal;
