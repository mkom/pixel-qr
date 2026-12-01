import React from 'react';

interface RetroSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  fillColorClass?: string;
  onChange: (value: number) => void;
}

export const RetroSlider: React.FC<RetroSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  fillColorClass = 'bg-[#E2EAD6]',
  onChange,
}) => {
  const percentage = max === min ? 100 : Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="relative bg-[#FAF6EE] border-2 border-[#1E1E1E] h-[34px] flex items-center px-2.5 shadow-[2px_2px_0px_#1E1E1E] overflow-hidden">
      {/* Track progress fill */}
      <div
        className={`absolute inset-y-0 left-0 ${fillColorClass} border-r-2 border-[#1E1E1E] transition-[width] duration-75`}
        style={{ width: `${percentage}%` }}
      />

      {/* Label and Value */}
      <div className="relative z-10 w-full flex items-center justify-between pointer-events-none text-xs font-mono">
        <span className="font-bold text-[#1E1E1E] tracking-wider text-[11px]">{label}</span>
        <span className="bg-white border border-[#1E1E1E] px-1.5 py-0.5 text-[10px] text-[#1E1E1E] font-bold shadow-[1px_1px_0px_#1E1E1E]">
          {displayValue}
        </span>
      </div>

      {/* Invisible range input for interaction */}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="retro-range absolute inset-0 opacity-0 cursor-ew-resize w-full h-full z-20"
        aria-label={label}
      />
    </div>
  );
};
