/**
 * Google Analytics 4 integration.
 *
 * Enabled only when VITE_GA_ID is set (see .env.example). When the ID is
 * missing every function below is a no-op, so local development stays clean.
 */

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const GA_ID = import.meta.env.VITE_GA_ID;

function loadGtag(id: string): void {
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);

  const win = window as GtagWindow;
  win.dataLayer = win.dataLayer ?? [];
  win.gtag = function gtag(...args: unknown[]) {
    win.dataLayer!.push(args);
  };
  win.gtag!("js", new Date());
  // SPA: page_view is sent manually on route changes, so disable the automatic one.
  win.gtag!("config", id, { send_page_view: false });
}

/** Loads gtag.js once. Safe to call at app startup. */
export function initAnalytics(): void {
  if (typeof window === 'undefined' || !GA_ID || (window as GtagWindow).gtag) return;
  loadGtag(GA_ID);
}

function gtag(): ((...args: unknown[]) => void) | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as GtagWindow).gtag;
}

/** Sends a manual page_view for SPA route changes. */
export function trackPageView(path: string): void {
  gtag()?.("event", "page_view", {
    page_path: path,
    page_title: document.title,
    page_location: window.location.href
  });
}

/** Sends a custom GA4 event. Unknown/extra params should live inside `params`. */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  gtag()?.("event", name, params);
}
