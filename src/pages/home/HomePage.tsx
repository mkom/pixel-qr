import { useLayoutEffect, useState } from 'react';

import { IconLock } from '../../components/ui/Icons';
import CylinderGallery from './CylinderGallery';
import LandingHeader from './LandingHeader';
import LandingHero from './LandingHero';

export default function HomePage() {
  const [trackElement, setTrackElement] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('lp-hide-scrollbar');
    // Hiding the scrollbar changes the viewport width; let ScrollTrigger remeasure.
    window.dispatchEvent(new Event('resize'));

    return () => {
      root.classList.remove('lp-hide-scrollbar');
      window.dispatchEvent(new Event('resize'));
    };
  }, []);

  return (
    <div className="lp-page">
      <div ref={setTrackElement} className="lp-scroll-track">
        <div className="lp-stage">
          <div className="lp-stage-inner">
            <LandingHeader />

            <main className="lp-main">
              {trackElement && <CylinderGallery trackElement={trackElement} />}
              <LandingHero />
            </main>

            <footer className="lp-footer">
              <span className="lp-footer-lock" aria-hidden="true">
                <IconLock />
              </span>
              <span className="lp-footer-build">BUILD V2.4-STABLE // PURE DETERMINISTIC CANVAS</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
