import balancedQr from '../../assets/images/pixel-qr-1x-overlay-stamp-balanced-1796088085796.png';
import highContrastQr from '../../assets/images/pixel-qr-1x-overlay-stamp-high-contrast-1796089446813.png';
import subtleQr from '../../assets/images/pixel-qr-1x-overlay-stamp-subtle-1796088317219.png';
import buildingQr from '../../assets/images/pixel-qr-1x-overlay-stamp-subtle-1796098411731.png';

export interface QrCardData {
  id: string;
  src: string;
  alt: string;
}

// Eight sides at 45° intervals: the centre card plus two above and two below
// are visible at once. Each repeated artwork sits opposite itself on the wheel.
export const QR_CARDS: QrCardData[] = [
  { id: 'balanced-1', src: balancedQr, alt: 'Pixel art QR code with a blue and pink overlay' },
  { id: 'high-contrast-1', src: highContrastQr, alt: 'High contrast pixel art QR code with a warm orange overlay' },
  { id: 'subtle-1', src: subtleQr, alt: 'Pixel art QR code with a mountain silhouette in pink' },
  { id: 'building-1', src: buildingQr, alt: 'Pixel art QR code with a building silhouette' },
  { id: 'balanced-2', src: balancedQr, alt: 'Pixel art QR code with a blue and pink overlay' },
  { id: 'high-contrast-2', src: highContrastQr, alt: 'High contrast pixel art QR code with a warm orange overlay' },
  { id: 'subtle-2', src: subtleQr, alt: 'Pixel art QR code with a mountain silhouette in pink' },
  { id: 'building-2', src: buildingQr, alt: 'Pixel art QR code with a building silhouette' },
];
