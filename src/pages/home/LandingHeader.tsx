export default function LandingHeader() {
  return (
    <header className="lp-header">
      <div className="lp-brand">
        <span>[ PIXEL QR ]</span>
        <span className="lp-dot" aria-hidden="true" />
      </div>

      <a className="lp-about" href="#about">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" strokeLinecap="round" />
          <circle cx="12" cy="7.75" r="0.85" fill="currentColor" stroke="none" />
        </svg>
        <span>[ ABOUT ]</span>
      </a>
    </header>
  );
}
