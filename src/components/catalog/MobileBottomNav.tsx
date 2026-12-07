// src/components/catalog/MobileBottomNav.tsx
// ✅ TikTok-style bottom navigation: Home · Orders · Favorites · Me
// Gumagamit ng existing classes sa responsive.css (.mobile-bottom-nav, __item, __icon-wrap, .is-active)

import { Link, useLocation } from 'react-router-dom';
import { Home, ClipboardList, Heart, User } from 'lucide-react';
import { MOBILE_ROUTES, matchesPath } from './mobileRoutes';

type NavItem = {
  key: string;
  label: string;
  to: string;
  icon: typeof Home;
  exact: boolean;
  /** Ibang path na dapat mag-active din sa tab na ito */
  also?: readonly string[];
};

const ITEMS: readonly NavItem[] = [
  { key: 'home', label: 'Home', to: MOBILE_ROUTES.home, icon: Home, exact: true },
  {
    key: 'orders',
    label: 'Orders',
    to: MOBILE_ROUTES.orders,
    icon: ClipboardList,
    exact: false,
    also: [MOBILE_ROUTES.orderDetails],
  },
  { key: 'favorites', label: 'Favorites', to: MOBILE_ROUTES.favorites, icon: Heart, exact: false },
  { key: 'profile', label: 'Me', to: MOBILE_ROUTES.profile, icon: User, exact: false },
];

export default function MobileBottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className="mobile-bottom-nav" aria-label="Main navigation">
      {ITEMS.map(({ key, label, to, icon: Icon, exact, also }) => {
        const isActive = exact
          ? pathname === to
          : matchesPath(pathname, to) ||
            (also?.some((p) => matchesPath(pathname, p)) ?? false);

        return (
          <Link
            key={key}
            to={to}
            className={`mobile-bottom-nav__item ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className="mobile-bottom-nav__icon-wrap" aria-hidden="true">
              <Icon
                className="react-icon"
                fill={isActive && key === 'favorites' ? 'currentColor' : 'none'}
              />
            </span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}