// src/components/catalog/MobileChrome.tsx
// ✅ Isang mount lang: StudentShell sa App.tsx. Huwag i-render sa ibang component.
// Mobile: MobileTopBar + MobileBottomNav sa lahat ng student page. Desktop: null.

import { useLocation } from 'react-router-dom';
import { useApp } from '../../store';
import useIsMobile from '../../hooks/useIsMobile';
import MobileTopBar from './MobileTopBar';
import MobileBottomNav from './MobileBottomNav';
import {
  HIDE_BOTTOM_NAV_ON,
  HIDE_TOPBAR_ON,
  matchesPath,
} from './mobileRoutes';

interface MobileChromeProps {
  cartCount?: number;
}

export default function MobileChrome({ cartCount }: MobileChromeProps) {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const { cart } = useApp();

  if (!isMobile) return null;

  const count =
    cartCount ?? cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

  const showTop = !HIDE_TOPBAR_ON.some((p) => matchesPath(pathname, p));
  const showBottom = !HIDE_BOTTOM_NAV_ON.some((p) => matchesPath(pathname, p));

  return (
    <>
      {showTop && <MobileTopBar cartCount={count} />}
      {showBottom && <MobileBottomNav />}
    </>
  );
}