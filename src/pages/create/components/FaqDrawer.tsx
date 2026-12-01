import React from 'react';
import { PixelButton } from '../../../components/ui/PixelButton';

interface FaqDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const FAQ_ITEMS = [
  {
    id: '01',
    question: 'Is Pixel QR free to use?',
    answer:
      'Yes, completely! Pixel QR is 100% free with no subscription, account creation, watermark, or usage limits. Everything functions client-side in your browser.',
  },
  {
    id: '02',
    question: 'Do generated pixel QR codes expire?',
    answer:
      'Never. Standard QR codes encode your destination data directly into the matrix geometry. Because there are no middlemen servers or expiring redirect links, your codes remain functional indefinitely.',
  },
  {
    id: '03',
    question: 'How does Pixel QR ensure scannability?',
    answer:
      'We follow the ISO/IEC 18004 specification strictly. Finder patterns (the corner position markers) and timing paths are preserved with high contrast, backed by Level-H Reed-Solomon error correction allowing up to 30% data recovery.',
  },
  {
    id: '04',
    question: 'What images yield best pixel art?',
    answer:
      'Bold, high-contrast graphics, 1-bit or pixel art sprites, badges, and clean silhouettes work best on the 29×29 grid. Low-contrast photographic gradients are more difficult to scan, so distinct graphic forms are recommended.',
  },
  {
    id: '05',
    question: 'Are images uploaded to any server?',
    answer:
      'Never. Pixel QR operates on a 100% local-first architecture. Image parsing, canvas rasterization, and pixel quantization happen solely on your device. Your files and links never leave your browser.',
  },
  {
    id: '06',
    question: 'Can I export prints for commercial use?',
    answer:
      'Absolutely. You can export crisp PNG files at up to 8× scale (5,772 × 5,772 px), fully ready for production print on restaurant menus, business cards, stickers, posters, and physical apparel.',
  },
];

export const FaqDrawer: React.FC<FaqDrawerProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#1E1E1E]/40 z-40 transition-opacity duration-200 cursor-pointer"
      />

      {/* Drawer */}
      <aside className="fixed top-0 right-0 w-full max-w-[440px] h-full bg-[#F3EEDF] border-l-[3px] border-[#1E1E1E] shadow-[-5px_0px_0px_#1E1E1E] z-50 flex flex-col justify-between overflow-y-auto">
        {/* Header */}
        <div className="p-3.5 border-b-[3px] border-[#1E1E1E] bg-white flex items-center justify-between sticky top-0 z-20 shadow-[0px_2px_0px_#1E1E1E]">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#B7C49B] border-2 border-[#1E1E1E] flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-[#1E1E1E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-bold text-[11px] text-[#1E1E1E] tracking-wide">
                  PIXEL QR // FAQ GUIDE
                </span>
                <span className="bg-[#E2EAD6] text-[#1E1E1E] font-mono text-[9px] font-bold px-1.5 py-0.2 border border-[#1E1E1E]">
                  6 ITEMS
                </span>
              </div>
              <p className="font-mono text-[9px] text-[#78716C] leading-none mt-0.5">
                SPECIFICATIONS & FREQUENTLY ASKED QUESTIONS
              </p>
            </div>
          </div>

          <PixelButton
            type="button"
            onClick={onClose}
            popupMsg="CLOSE"
            className="bg-[#FAF6EE] hover:bg-[#FFD0DC] text-[#1E1E1E] font-mono text-[9px] px-2.5 py-1 border-2 border-[#1E1E1E] shadow-[1px_1px_0px_#1E1E1E] flex items-center gap-1 font-bold"
          >
            {/* <IconClose className="w-3.5 h-3.5" /> */}
            <span>[X] CLOSE</span>
          </PixelButton>
        </div>

        {/* Content list */}
        <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto font-mono">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.id}
              className="group bg-white border-2 border-[#1E1E1E] shadow-[2px_2px_0px_#1E1E1E] p-3.5 select-none transition-all hover:bg-[#E2EAD6]/40 cursor-pointer"
            >
              <summary className="flex items-center justify-between list-none cursor-pointer gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 bg-[#B7C49B] text-[#1E1E1E] border border-[#1E1E1E] flex items-center justify-center text-[10px] font-bold shadow-[1px_1px_0px_#1E1E1E]">
                    {item.id}
                  </span>
                  <span className="text-xs font-bold text-[#1E1E1E]">{item.question}</span>
                </div>
                <span className="text-sm font-bold text-[#1E1E1E] group-open:rotate-45 transition-transform duration-150">
                  +
                </span>
              </summary>
              <div className="mt-3 pt-3 border-t-2 border-dashed border-[#1E1E1E] text-xs text-[#78716C] leading-relaxed">
                {item.answer}
              </div>
            </details>
          ))}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t-[3px] border-[#1E1E1E] bg-white text-center font-mono text-[10px] text-[#78716C] flex items-center justify-between">
          <span>SPEC: ISO/IEC 18004</span>
          <span className="text-[#1E1E1E] font-bold">PIXEL QR STUDIO V1.0</span>
        </div>
      </aside>
    </>
  );
};
