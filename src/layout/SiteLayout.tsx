// src/layout/SiteLayout.tsx

import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import Footer from '../components/Footer';
import MobileChrome from '../components/catalog/MobileChrome';
import {
  HIDE_TOPBAR_ON,
  matchesPath,
} from '../components/catalog/mobileRoutes';

export default function SiteLayout() {
  const location = useLocation();

  // ✅ Same single source of truth as MobileChrome.
  // Hides the global Navbar on /dashboard and /orders/:id.
  const hideNavbar = HIDE_TOPBAR_ON.some((p) =>
    matchesPath(location.pathname, p),
  );

  return (
    <div className="site-layout">
      {/* ✅ Mobile-only chrome — top bar + bottom nav. Mounted exactly once. */}
      <MobileChrome />

      {/* ✅ Desktop/site Navbar — hidden on /dashboard and /orders/:id */}
      {!hideNavbar && <Navbar />}

      <main className="flex-1" style={{ flex: 1 }}>
        <MotionConfig reducedMotion="user">
          <AnimatePresence mode="popLayout" initial={false}>
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </MotionConfig>
      </main>

      <Footer />
    </div>
  );
}