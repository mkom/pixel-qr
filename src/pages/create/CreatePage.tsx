import { useState } from 'react';
import { useCreateState } from './useCreateState';
import { CreateHeader } from './components/CreateHeader';
import { ContentPanel } from './components/ContentPanel';
import { ImagePanel } from './components/ImagePanel';
import { CanvasStage } from './components/CanvasStage';
import { BottomActionBar } from './components/BottomActionBar';
import { FaqDrawer } from './components/FaqDrawer';

export function CreatePage() {
  const [isFaqOpen, setIsFaqOpen] = useState(false);

  const {
    payload,
    setPayload,
    detailChoice,
    setDetailChoice,
    effectivePayload,
    boostSuffix,
    boostVersion,
    generationMode,
    setGenerationMode,
    pixelResolution,
    setPixelResolution,
    pixelPreset,
    setPixelPreset,
    overlayStyle,
    pixelPresetUsed,
    subjectCrop,
    setSubjectCrop,
    hasImage,
    imageName,
    qrMatrix,
    adjustments,
    mode,
    setMode,
    scale,
    setScale,
    isExporting,
    validation,
    exportNotice,
    previewCanvasRef,
    handleLoadFile,
    handleClearImage,
    handleResetAdjustments,
    handleDownloadPNG,
  } = useCreateState();
  const matrixSize = qrMatrix ? qrMatrix.size : 29;

  return (
    <div className="bg-[#FAF6EE] text-[#1E1E1E] min-h-screen flex flex-col p-3 sm:p-5 md:p-6 selection:bg-[#B7C49B] selection:text-[#1E1E1E]">
      {/* Top Header */}
      <CreateHeader onOpenFaq={() => setIsFaqOpen(true)} />

      {/* Main Studio Workspace */}
      <div className="w-full flex-1 flex flex-col justify-between">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start flex-1">
          {/* Left Settings Sidebar (4 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4 order-2 lg:order-1">
            <ContentPanel
              payload={payload}
              onChangePayload={setPayload}
              qrMatrix={qrMatrix}
              detailChoice={detailChoice}
              onChangeDetailChoice={setDetailChoice}
              effectivePayload={effectivePayload}
              boostSuffix={boostSuffix}
              boostVersion={boostVersion}
            />

            <ImagePanel
              imageName={imageName}
              hasImage={hasImage}
              onLoadFile={handleLoadFile}
              onClearImage={handleClearImage}
              adjustments={adjustments}
              onResetAdjustments={handleResetAdjustments}
              subjectCrop={subjectCrop}
              onChangeSubjectCrop={setSubjectCrop}
              pixelResolution={pixelResolution}
              onChangePixelResolution={setPixelResolution}
              pixelPreset={pixelPreset}
              onChangePixelPreset={setPixelPreset}
            />
          </div>

          {/* Right Canvas Preview (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col h-full order-1 lg:order-2">
            <CanvasStage
              canvasRef={previewCanvasRef}
              mode={mode}
              matrixSize={matrixSize}
              hasImage={hasImage}
              hasContent={Boolean(effectivePayload)}
              validation={validation}
              overlayStyle={overlayStyle}
              pixelPreset={pixelPresetUsed}
              onDropzoneClick={() => {
                const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
                fileInput?.click();
              }}
            />
          </div>
        </div>

        {/* Bottom Floating/Sticky Action Bar */}
        <BottomActionBar
          mode={mode}
          onChangeMode={setMode}
          generationMode={generationMode}
          onChangeGenerationMode={setGenerationMode}
          scale={scale}
          onChangeScale={setScale}
          hasImage={hasImage}
          hasContent={Boolean(effectivePayload)}
          isExporting={isExporting}
          notice={exportNotice}
          onDownload={handleDownloadPNG}
        />
      </div>

      {/* FAQ Drawer */}
      <FaqDrawer isOpen={isFaqOpen} onClose={() => setIsFaqOpen(false)} />
    </div>
  );
}

export default CreatePage;
