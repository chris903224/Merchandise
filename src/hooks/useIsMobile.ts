// src/hooks/useIsMobile.ts
// ⚠️ I-match ang 768 sa breakpoint ng .mobile-only / .desktop-only sa responsive.css
//
// Single source of truth for "am I on a phone?" across DashboardPage,
// OrderDetailsPage, MobileChrome, and any other component.
//
// Exports BOTH named + default so every import style works:
//   import { useIsMobile } from '../hooks/useIsMobile';
//   import useIsMobile  from '../hooks/useIsMobile';
//   import { useIsMobile, MOBILE_QUERY } from '../hooks/useIsMobile';

import { useEffect, useState } from 'react';

export const MOBILE_QUERY = '(max-width: 768px)';

export function useIsMobile(query: string = MOBILE_QUERY): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);

    // Sync immediately in case `query` changed since first render.
    setMatches(mql.matches);

    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

export default useIsMobile;