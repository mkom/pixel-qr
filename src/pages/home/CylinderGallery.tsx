import { useCallback, useLayoutEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { QrArtCard } from './QrArtCard';
import { QR_CARDS } from './qrCards';

gsap.registerPlugin(ScrollTrigger);

const TOTAL = QR_CARDS.length;
const ANGLE_STEP = 360 / TOTAL;
const AUTOPLAY_CARDS_PER_SECOND = 0.4;
const AUTOPLAY_RESUME_DELAY_MS = 5000;
const CARD_FADE_START_DISTANCE = 1.75;
const CARD_FADE_END_DISTANCE = 2.5;
const CARD_FADE_ANGLE_SCALE = 90 / (CARD_FADE_END_DISTANCE * ANGLE_STEP);

function mod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

/** Signed shortest distance between a card index and the wheel's current position. */
function shortestDistance(index: number, position: number): number {
  let distance = index - mod(position, TOTAL);
  if (distance > TOTAL / 2) distance -= TOTAL;
  else if (distance < -TOTAL / 2) distance += TOTAL;
  return distance;
}

interface CylinderGalleryProps {
  trackElement: HTMLDivElement;
}

export default function CylinderGallery({ trackElement }: CylinderGalleryProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);

  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const scrollBaseRef = useRef(0);
  const offsetRef = useRef(0);
  const wrapCountRef = useRef(0);
  const cycleStartRef = useRef(0);
  const cycleSpanRef = useRef(1);

  const snapTweenRef = useRef<gsap.core.Tween | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const isSnappingRef = useRef(false);

  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startXRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const autoplayResumeAtRef = useRef(0);

  const pauseAutoplay = useCallback(() => {
    autoplayResumeAtRef.current = performance.now() + AUTOPLAY_RESUME_DELAY_MS;
  }, []);

  function snapTo(index: number) {
    const step = shortestDistance(index, targetRef.current);
    const next = targetRef.current + step;
    targetRef.current = next;
    offsetRef.current = next - scrollBaseRef.current;
  }

  const cancelSnap = useCallback(() => {
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    if (snapTweenRef.current) {
      snapTweenRef.current.kill();
      snapTweenRef.current = null;
      isSnappingRef.current = false;
    }
  }, []);

  /** Ease the page scroll to the nearest card, keeping the wrap counter in sync. */
  const snapScrollToNearestCard = useCallback(() => {
    if (isSnappingRef.current) return;

    const span = cycleSpanRef.current;
    const step = span / TOTAL;
    const autoplayOffset = (offsetRef.current / TOTAL) * span;
    const virtualScroll = wrapCountRef.current * span + window.scrollY + autoplayOffset;
    const nearestIndex = Math.round(virtualScroll / step);
    const destination = nearestIndex * step - wrapCountRef.current * span - autoplayOffset;

    if (Math.abs(destination - window.scrollY) < 1) return;

    isSnappingRef.current = true;
    const proxy = { y: window.scrollY };
    snapTweenRef.current = gsap.to(proxy, {
      y: destination,
      duration: 0.35,
      ease: 'power2.out',
      onUpdate: () => window.scrollTo(0, proxy.y),
      onComplete: () => {
        window.scrollTo(0, destination);
        snapTweenRef.current = null;
        isSnappingRef.current = false;
      },
    });
  }, []);

  const scheduleSnap = useCallback(() => {
    if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => {
      snapTimerRef.current = null;
      snapScrollToNearestCard();
    }, 160);
  }, [snapScrollToNearestCard]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function updateCards() {
      const stage = viewport!.parentElement;
      const stageHeight = stage?.getBoundingClientRect().height ?? window.innerHeight;
      const cardSize =
        stage?.querySelector<HTMLElement>('.lp-cylinder-track')?.getBoundingClientRect().width ?? 240;
      const horizontal = window.matchMedia('(max-width: 1023px)').matches;

      // Fit the depth curve to the available card and stage dimensions.
      const outerCardHeight = cardSize * 0.75;
      const fitRadius = horizontal
        ? cardSize * 1.15
        : (stageHeight - outerCardHeight) / 2;
      const radius = Math.min(380, Math.max(90, fitRadius));

      cardsRef.current.forEach((card, index) => {
        if (!card) return;

        const diff = shortestDistance(index, currentRef.current);
        const absDiff = Math.abs(diff);

        const angleDeg = diff * ANGLE_STEP;
        const angleRad = (angleDeg * Math.PI) / 180;

        const translateX = horizontal ? diff * cardSize * 0.82 : 0;
        const translateY = horizontal ? 0 : diff * cardSize * 0.87;
        // Keep neighboring cards behind the center as they follow the curved path.
        const translateZ = (Math.cos(angleRad) - 1) * radius * 1.2;

        const scale = Math.max(0.78, 1 - absDiff * 0.18);
        const fadeProgress = Math.max(
          0,
          Math.min(
            1,
            (CARD_FADE_END_DISTANCE - absDiff) /
              (CARD_FADE_END_DISTANCE - CARD_FADE_START_DISTANCE),
          ),
        );
        const smoothFade = fadeProgress * fadeProgress * (3 - 2 * fadeProgress);
        const frontFacing = Math.max(0, Math.cos(angleRad * CARD_FADE_ANGLE_SCALE));
        const opacity = Math.pow(frontFacing, 0.55) * smoothFade;

        if (absDiff > CARD_FADE_END_DISTANCE) {
          card.style.display = 'none';
          return;
        }

        card.style.display = 'block';
        card.style.transform =
          `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, ${translateZ.toFixed(2)}px) ` +
          `scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = `${Math.round(100 - absDiff * 25)}`;
      });
    }

    let previousFrameTime = performance.now();
    function animate(timestamp: number) {
      const elapsed = Math.max(0, Math.min(timestamp - previousFrameTime, 50));
      previousFrameTime = timestamp;

      if (
        !reducedMotion &&
        !draggingRef.current &&
        timestamp >= autoplayResumeAtRef.current &&
        document.visibilityState === 'visible'
      ) {
        offsetRef.current += (elapsed / 1000) * AUTOPLAY_CARDS_PER_SECOND;
      }

      // scrollY + whole wrapped cycles gives an unbounded scroll position.
      const span = cycleSpanRef.current;
      const virtualScroll = wrapCountRef.current * span + window.scrollY;
      scrollBaseRef.current = (virtualScroll / span) * TOTAL;
      targetRef.current = scrollBaseRef.current + offsetRef.current;

      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.001) {
        currentRef.current += diff * (reducedMotion ? 0.35 : 0.16);
      } else {
        currentRef.current = targetRef.current;
      }

      // Rebase continuous coordinates so they never grow unbounded.
      if (!draggingRef.current) {
        const wrapped = mod(targetRef.current, TOTAL);
        const shift = targetRef.current - wrapped;
        if (shift !== 0) {
          targetRef.current -= shift;
          currentRef.current -= shift;
          offsetRef.current -= shift;
        }
      }

      updateCards();
      frameRef.current = requestAnimationFrame(animate);
    }

    // Paint the curved wheel immediately, before the first scroll happens.
    updateCards();
    frameRef.current = requestAnimationFrame(animate);

    // ScrollTrigger measures the scroll cycle; the rotation itself is read
    // from scrollY plus the number of completed wraps.
    const ctx = gsap.context(() => {
      const trigger = ScrollTrigger.create({
        trigger: trackElement,
        start: 'top top',
        end: 'bottom bottom',
        onRefresh: (self) => {
          cycleStartRef.current = self.start;
          cycleSpanRef.current = Math.max(1, self.end - self.start);
        },
      });
      cycleStartRef.current = trigger.start;
      cycleSpanRef.current = Math.max(1, trigger.end - trigger.start);
    }, viewport);

    function wrapAtEdges(forward: boolean) {
      const min = cycleStartRef.current;
      const max = min + cycleSpanRef.current;
      if (forward && window.scrollY >= max - 2) {
        wrapCountRef.current += 1;
        window.scrollTo(0, min);
      } else if (!forward && window.scrollY <= min + 2) {
        wrapCountRef.current -= 1;
        window.scrollTo(0, max);
      }
    }

    function handleWheel(event: WheelEvent) {
      pauseAutoplay();
      cancelSnap();
      const horizontal = window.matchMedia('(max-width: 1023px)').matches;
      if (horizontal) {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (Math.abs(delta) >= 4) {
          offsetRef.current += delta / 125;
          targetRef.current = scrollBaseRef.current + offsetRef.current;
        }
      } else {
        wrapAtEdges(event.deltaY > 0);
      }
      scheduleSnap();
    }
    window.addEventListener('wheel', handleWheel, { passive: true });

    let touchStartY = 0;
    let touchStartX = 0;
    function handleTouchStart(event: TouchEvent) {
      pauseAutoplay();
      cancelSnap();
      touchStartY = event.touches[0]?.clientY ?? 0;
      touchStartX = event.touches[0]?.clientX ?? 0;
    }
    function handleTouchMove(event: TouchEvent) {
      pauseAutoplay();
      cancelSnap();
      const currentY = event.touches[0]?.clientY ?? 0;
      const currentX = event.touches[0]?.clientX ?? 0;
      const horizontal = window.matchMedia('(max-width: 1023px)').matches;

      if (horizontal) {
        const deltaX = touchStartX - currentX;
        if (Math.abs(deltaX) < 4) return;
        offsetRef.current += deltaX / 125;
        targetRef.current = scrollBaseRef.current + offsetRef.current;
        touchStartX = currentX;
      } else {
        const deltaY = touchStartY - currentY;
        if (Math.abs(deltaY) < 4) return;
        wrapAtEdges(deltaY > 0);
        touchStartY = currentY;
      }
      scheduleSnap();
    }
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    function handleScroll() {
      pauseAutoplay();
      if (!isSnappingRef.current) scheduleSnap();
    }
    window.addEventListener('scroll', handleScroll, { passive: true });

    function handleKeyDown(event: KeyboardEvent) {
      const horizontal = window.matchMedia('(max-width: 1023px)').matches;
      if ((horizontal && event.key === 'ArrowLeft') || (!horizontal && event.key === 'ArrowUp')) {
        pauseAutoplay();
        snapTo(Math.round(targetRef.current) - 1);
      } else if ((horizontal && event.key === 'ArrowRight') || (!horizontal && event.key === 'ArrowDown')) {
        pauseAutoplay();
        snapTo(Math.round(targetRef.current) + 1);
      }
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      cancelSnap();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('scroll', handleScroll);
      ctx.revert();
    };
  }, [trackElement, scheduleSnap, cancelSnap, pauseAutoplay]);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    pauseAutoplay();
    // Touch scrolling drives the wheel via ScrollTrigger; only mouse drags override it.
    if (event.pointerType !== 'mouse') return;
    cancelSnap();
    draggingRef.current = true;
    startYRef.current = event.clientY;
    startXRef.current = event.clientX;
    dragDistanceRef.current = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const horizontal = window.matchMedia('(max-width: 1023px)').matches;
    const delta = horizontal ? event.clientX - startXRef.current : event.clientY - startYRef.current;
    dragDistanceRef.current += Math.abs(delta);
    offsetRef.current -= delta / 125;
    targetRef.current = scrollBaseRef.current + offsetRef.current;
    startYRef.current = event.clientY;
    startXRef.current = event.clientX;
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    pauseAutoplay();
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already be gone.
    }
    snapTo(Math.round(targetRef.current));
  }

  return (
    <section aria-label="Pixel art QR showcase" className="lp-gallery">
      <div className="lp-cylinder-stage">
        <div
          ref={viewportRef}
          className="lp-drag-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="lp-cylinder-track">
            {QR_CARDS.map((card, index) => (
              <QrArtCard
                key={card.id}
                ref={(element) => {
                  cardsRef.current[index] = element;
                }}
                data={card}
                index={index}
                onClick={() => {
                  if (dragDistanceRef.current > 8) return;
                  snapTo(index);
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
