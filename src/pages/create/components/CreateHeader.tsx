import React from 'react';
import { Link } from 'react-router-dom';
import { IconQrLogo } from '../../../components/ui/Icons';
import { PixelButton } from '../../../components/ui/PixelButton';

interface CreateHeaderProps {
  onOpenFaq: () => void;
}

export const CreateHeader: React.FC<CreateHeaderProps> = ({ onOpenFaq }) => {
  return (
    <header className="w-full bg-white border-[3px] border-[#1E1E1E] shadow-[3px_3px_0px_#1E1E1E] mb-5 p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-[#B7C49B] border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] flex items-center justify-center text-[#1E1E1E]">
          <IconQrLogo className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading font-bold text-sm tracking-wider text-[#1E1E1E]">PIXEL QR</h1>
            <span className="bg-[#B7C49B] text-[#1E1E1E] text-[9px] font-mono px-1.5 py-0.5 border border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] font-bold">
              v1.0
            </span>
          </div>
          <p className="text-[10px] text-[#78716C] font-mono leading-none mt-0.5 uppercase tracking-wide">
            Turn your image into scannable pixel art
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[10px] font-mono">
        <Link
          to="/"
          className="pixel-interactive-btn cursor-pointer bg-[#FAF6EE] hover:bg-white text-[#1E1E1E] px-2.5 py-1 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-bold flex items-center gap-1 transition-all"
        >
          <span>← HOME</span>
        </Link>
        <PixelButton
          type="button"
          onClick={onOpenFaq}
          popupMsg="OPEN FAQ GUIDE"
          className="bg-[#B7C49B] hover:bg-[#E2EAD6] text-[#1E1E1E] px-2.5 py-1 border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] font-bold flex items-center gap-1 transition-all text-[10px]"
        >
          <span>FAQ [?]</span>
        </PixelButton>
      </div>
    </header>
  );
};
