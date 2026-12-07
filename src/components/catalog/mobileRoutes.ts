// src/components/catalog/mobileRoutes.ts
// ✅ Isang lugar lang para baguhin ang mga path. I-adjust kung iba ang routes mo.

export const MOBILE_ROUTES = {
  home: '/',
  orders: '/dashboard', // ✅ nasa App.tsx (DashboardPage)
  orderDetails: '/orders', // /orders/:id — active pa rin ang Orders tab
  favorites: '/favorites', // galing sa notification link sa CatalogPage
  profile: '/profile', // ✅ nasa App.tsx
  cart: '/cart', // ✅ nakumpirma: a[href="/cart"] sa responsive.css
  catalog: '/catalog',
  settings: '/settings',
} as const;

/** Mga page na walang bottom nav (auth / checkout flow). */
export const HIDE_BOTTOM_NAV_ON = ['/login', '/signup', '/register', '/checkout'];

/** Mga page na walang top bar. Walang laman: search + cart ang top bar sa lahat ng student page. */
export const HIDE_TOPBAR_ON: string[] = [];

export function matchesPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}