import { useRef, useState } from 'react';
import { useCreateState } from '../useCreateState';
import { FaqDrawer } from '../components/FaqDrawer';
import { MobileHeader } from './MobileHeader';
import { MobilePreviewStage } from './MobilePreviewStage';
import { MobileControlTabs } from './MobileControlTabs';
import { MobileActionBar } from './MobileActionBar';
import { QrZoomModal } from './QrZoomModal';

/**
 * Mobile-first /create layout, matching stitch_custom_design_system (2).
 * All QR/image behaviour comes from the unchanged useCreateState hook.
 */
export function CreatePageMobile() {
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const state = useCreateState();
  const matrixSize = state.qrMatrix ? state.qrMatrix.size : 29;

  return (
    <div className="bg-[#FAF6EE] text-[#1E1E1E] min-h-screen flex flex-col p-3 selection:bg-[#B7C49B] selection:text-[#1E1E1E]">
      <MobileHeader onOpenFaq={() => setIsFaqOpen(true)} />

      <div className="w-full flex-1 flex flex-col">
        <MobilePreviewStage
          state={state}
          matrixSize={matrixSize}
          onDropzoneClick={() => fileInputRef.current?.click()}
          onOpenZoom={() => setIsZoomOpen(true)}
        />

        <MobileControlTabs state={state} fileInputRef={fileInputRef} />

        <MobileActionBar state={state} />
      </div>

      <QrZoomModal isOpen={isZoomOpen} state={state} onClose={() => setIsZoomOpen(false)} />

      <FaqDrawer isOpen={isFaqOpen} onClose={() => setIsFaqOpen(false)} />
    </div>
  );
}

export default CreatePageMobile;
