import { useEffect, useState } from 'react';
import { CreatePage } from './CreatePage';
import { CreatePageMobile } from './mobile/CreatePageMobile';

/** Phones get the reference-(2) layout; larger screens keep the original workbench. */
const MOBILE_QUERY = '(max-width: 640px)';

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
}

export default function CreateRoute() {
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  return isMobile ? <CreatePageMobile /> : <CreatePage />;
}
