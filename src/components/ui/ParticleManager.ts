const RETRO_PALETTE = ['#B7C49B', '#FF7597', '#F8D348', '#9381FF', '#1E1E1E', '#FFFFFF'];

export function triggerPixelExplosion(
  originX: number,
  originY: number,
  count = 20,
  palette: readonly string[] = RETRO_PALETTE,
): void {
  if (typeof document === 'undefined' || palette.length === 0) return;

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'retro-particle';
    const size = Math.floor(Math.random() * 5) + 3;
    const color = palette[Math.floor(Math.random() * palette.length)]!;

    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 70 + 35;
    const destX = Math.cos(angle) * speed;
    const destY = Math.sin(angle) * speed + Math.random() * 20;

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.backgroundColor = color;
    particle.style.left = `${originX}px`;
    particle.style.top = `${originY}px`;
    particle.style.transform = 'translate(-50%, -50%)';

    document.body.appendChild(particle);

    const duration = Math.random() * 300 + 350;
    const startTime = performance.now();

    function update(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const steppedProgress = Math.floor(progress * 8) / 8;
      const curX = destX * steppedProgress;
      const curY = destY * steppedProgress + steppedProgress * steppedProgress * 16;
      const opacity = 1 - progress;

      particle.style.transform = `translate(calc(-50% + ${Math.round(curX)}px), calc(-50% + ${Math.round(curY)}px))`;
      particle.style.opacity = opacity.toString();

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        particle.remove();
      }
    }
    requestAnimationFrame(update);
  }
}

export function triggerRetroPopup(text: string, originX: number, originY: number): void {
  if (typeof document === 'undefined' || !text) return;

  const popup = document.createElement('div');
  popup.className = 'retro-floating-popup';
  popup.textContent = text;
  popup.style.left = `${originX}px`;
  popup.style.top = `${originY}px`;
  document.body.appendChild(popup);

  setTimeout(() => {
    popup.remove();
  }, 900);
}
