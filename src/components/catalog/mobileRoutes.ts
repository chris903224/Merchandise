// src/components/catalog/mobileRoutes.ts
// ✅ Isang lugar lang para baguhin ang mga path.

export const MOBILE_ROUTES = {
  home: '/',
  orders: '/dashboard',
  orderDetails: '/orders', // /orders/:id
  favorites: '/favorites',
  profile: '/profile',
  cart: '/cart',
  catalog: '/catalog',
  settings: '/settings',
} as const;

/** Mga page na walang bottom nav (auth / checkout flow). */
export const HIDE_BOTTOM_NAV_ON: string[] = [
  '/login',
  '/signup',
  '/register',
  '/checkout',
  MOBILE_ROUTES.orderDetails,
];

/**
 * Mga page na walang top bar.
 * Order details + orders list have their own header, so hide the global one.
 */
export const HIDE_TOPBAR_ON: string[] = [
  MOBILE_ROUTES.orders,
  MOBILE_ROUTES.orderDetails,
];

export function matchesPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function shouldHideBottomNav(pathname: string) {
  return HIDE_BOTTOM_NAV_ON.some((base) => matchesPath(pathname, base));
}

export function shouldHideTopBar(pathname: string) {
  return HIDE_TOPBAR_ON.some((base) => matchesPath(pathname, base));
}

export function orderDetailsPath(orderId: string) {
  return `${MOBILE_ROUTES.orderDetails}/${encodeURIComponent(orderId)}`;
}