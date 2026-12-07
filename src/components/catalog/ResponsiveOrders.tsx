// src/components/catalog/ResponsiveOrders.tsx
// Picks the desktop page or the mobile screen for the orders routes.
//
// App.tsx:
//   <Route path="/dashboard"  element={<OrdersRoute />} />
//   <Route path="/orders/:id" element={<OrderDetailsRoute />} />
//
// If you already have a "is mobile" hook/breakpoint (the one MobileChrome uses),
// replace `useIsMobile` below with it so everything flips at the same width.

import { useEffect, useState } from 'react';
import DashboardPage from '../../pages/DashboardPage';
import OrderDetailsPage from '../../pages/OrderDetailsPage';
import MobileOrders from './MobileOrders';
import MobileOrderDetails from './MobileOrderDetails';

const MOBILE_QUERY = '(max-width: 768px)';

export function useIsMobile(query: string = MOBILE_QUERY): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

export function OrdersRoute() {
  const isMobile = useIsMobile();
  return isMobile ? <MobileOrders /> : <DashboardPage />;
}

export function OrderDetailsRoute() {
  const isMobile = useIsMobile();
  return isMobile ? <MobileOrderDetails /> : <OrderDetailsPage />;
}