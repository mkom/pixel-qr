import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from "react-router-dom";
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource/space-mono/400.css'
import '@fontsource/space-mono/700.css'
import './index.css'
import { router } from './app/router';
import { initAnalytics, trackPageView } from './app/analytics';

// Google Analytics 4 — no-op until VITE_GA_ID is set (.env / .env.local).
initAnalytics();
router.subscribe((state) => trackPageView(state.location.pathname));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
