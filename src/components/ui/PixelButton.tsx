import React from 'react';
import { triggerPixelExplosion, triggerRetroPopup } from './ParticleManager';

interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  popupMsg?: string;
  enableExplosion?: boolean;
}

export const PixelButton = React.forwardRef<HTMLButtonElement, PixelButtonProps>(
  ({ children, className = '', popupMsg, enableExplosion = true, onClick, disabled, ...props }, ref) => {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX || rect.left + rect.width / 2;
      const clickY = e.clientY || rect.top + rect.height / 2;

      if (enableExplosion) {
        triggerPixelExplosion(clickX, clickY, 18);
      }

      if (popupMsg) {
        triggerRetroPopup(popupMsg, rect.left + rect.width / 2, rect.top - 8);
      }

      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        onClick={handleClick}
        className={`pixel-interactive-btn cursor-pointer select-none font-mono disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

PixelButton.displayName = 'PixelButton';
