import { forwardRef } from 'react';

import type { QrCardData } from './qrCards';

interface QrArtCardProps {
  data: QrCardData;
  index: number;
  onClick?: () => void;
}

export const QrArtCard = forwardRef<HTMLElement, QrArtCardProps>(function QrArtCard(
  { data, index, onClick },
  ref,
) {
  return (
    <article
      ref={ref}
      className="lp-card lp-cylinder-item"
      aria-label={`Pixel art QR sample ${index + 1}`}
      data-card-idx={index}
      onClick={onClick}
    >
      <img src={data.src} alt={data.alt} draggable={false} />
    </article>
  );
});
