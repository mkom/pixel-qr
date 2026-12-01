import { useLayoutEffect, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';

import { triggerPixelExplosion } from '../../components/ui/ParticleManager';

gsap.registerPlugin(ScrambleTextPlugin);

const BURST_PALETTE = ['#131313', '#171717', '#B7C49B', '#FFFFFF'];
const HEADLINE = 'Turn your image into scannable pixel art';
const LINE_ONE = 'Turn your image into';
const LINE_TWO = 'scannable pixel art';

export default function LandingHero() {
  const firstLineRef = useRef<HTMLSpanElement>(null);
  const secondLineRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const firstLine = firstLineRef.current;
    const secondLine = secondLineRef.current;
    if (!firstLine || !secondLine) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap
        .timeline({ repeat: -1, repeatDelay: 2.5, defaults: { ease: 'none' } })
        .to(firstLine, {
          duration: 1.1,
          scrambleText: { text: LINE_ONE, chars: 'lowerCase', speed: 0.35, revealDelay: 0.15 },
        })
        .to(
          secondLine,
          {
            duration: 1.1,
            scrambleText: { text: LINE_TWO, chars: 'lowerCase', speed: 0.35, revealDelay: 0.15 },
          },
          '<',
        );
    }, firstLine);

    return () => ctx.revert();
  }, []);

  function handleCreateClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;
    triggerPixelExplosion(x, y, 22, BURST_PALETTE);
  }

  return (
    <section aria-label="Product manifesto and actions" className="lp-hero">
      <div className="lp-hero-copy">
        <h1 className="lp-hero-title" aria-label={HEADLINE}>
          <span ref={firstLineRef} aria-hidden="true">
            {LINE_ONE}
          </span>
          <span ref={secondLineRef} aria-hidden="true">
            {LINE_TWO}
          </span>
        </h1>
        <div className="lp-hero-rule" aria-hidden="true" />
        <Link to="/create" className="lp-cta" onClick={handleCreateClick}>
          <span>
            [ CREATE PIXEL QR <span aria-hidden="true">-&gt;</span> ]
          </span>
        </Link>
      </div>
      {/* <div className="lp-telemetry" aria-hidden="true" /> */}
    </section>
  );
}
