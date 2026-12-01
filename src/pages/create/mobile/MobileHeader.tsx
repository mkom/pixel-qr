import type React from 'react';
import { Link } from 'react-router-dom';
import { IconQrLogo } from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';

interface MobileHeaderProps {
  onOpenFaq: () => void;
}

/** Compact header from stitch_custom_design_system (2) — mobile reference. */
export const MobileHeader: React.FC<MobileHeaderProps> = ({ onOpenFaq }) => {
  return (
    <header className="w-full bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] mb-2 px-2.5 py-1.5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-7 h-7 shrink-0 bg-[#B7C49B] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] flex items-center justify-center text-[#1E1E1E]">
          <IconQrLogo className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 leading-none">
            <h1 className="font-heading font-bold text-[11px] tracking-wider text-[#1E1E1E] truncate leading-none">
              PIXEL QR
            </h1>
            <span className="bg-[#B7C49B] text-[#1E1E1E] text-[8px] font-mono px-1 py-0.5 border border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] font-bold leading-none">
              v1.0
            </span>
          </div>
          <p className="font-mono text-[8px] text-[#78716C] leading-tight mt-0.5 truncate">
            TURN YOUR IMAGE INTO SCANNABLE PIXEL ART
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 font-mono text-[9px]">
        <Link
          to="/"
          className="pixel-interactive-btn bg-[#FAF6EE] hover:bg-white text-[#1E1E1E] px-2 py-0.5 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-bold"
        >
          ← HOME
        </Link>
        <PixelButton
          type="button"
          onClick={onOpenFaq}
          popupMsg="OPEN FAQ"
          className="bg-[#B7C49B] hover:bg-[#E2EAD6] text-[#1E1E1E] px-2 py-0.5 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-bold text-[9px]"
        >
          FAQ [?]
        </PixelButton>
      </div>
    </header>
  );
};
