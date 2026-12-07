// src/components/mobile/MobileTopBar.tsx
// ✅ Mobile top bar: SEARCH + NOTIFICATIONS + CART. Wala nang ibang nav links dito.

import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Search, ShoppingCart, X } from 'lucide-react';
import { useApp } from '../../store';
import { useNotificationStore } from '../../store/notificationStore';
import { MOBILE_ROUTES } from './mobileRoutes';

// Add `notifications: '/notifications'` to MOBILE_ROUTES when convenient;
// until then the bell uses this local constant so nothing else has to change.
const NOTIFICATIONS_ROUTE = '/notifications';

interface MobileTopBarProps {
  cartCount?: number;
}

export default function MobileTopBar({ cartCount = 0 }: MobileTopBarProps) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const { session } = useApp();

  // Individual selectors so the top bar only re-renders when these change.
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const loadNotifications = useNotificationStore((s) => s.loadNotifications);
  const subscribeToRealtime = useNotificationStore((s) => s.subscribeToRealtime);
  const unsubscribeFromRealtime = useNotificationStore((s) => s.unsubscribeFromRealtime);

  // Keep the badge fresh: load once per session, then listen for realtime inserts.
  useEffect(() => {
    if (!session?.id) return;
    void loadNotifications(session.id);
    subscribeToRealtime(session.id);
    return () => {
      unsubscribeFromRealtime();
    };
  }, [session?.id, loadNotifications, subscribeToRealtime, unsubscribeFromRealtime]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    navigate(
      q
        ? `${MOBILE_ROUTES.catalog}?search=${encodeURIComponent(q)}`
        : MOBILE_ROUTES.catalog,
    );
    // isara ang keyboard pagkatapos mag-search
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const cartLabel =
    cartCount > 0
      ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`
      : 'Cart';

  const bellLabel =
    unreadCount > 0
      ? `Notifications, ${unreadCount} unread`
      : 'Notifications';

  return (
    <header className="m-topbar">
      <form className="m-topbar__search" role="search" onSubmit={handleSubmit}>
        <Search className="m-topbar__search-icon" aria-hidden="true" />
        <input
          className="m-topbar__input"
          type="search"
          name="q"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search uniforms, laces, apparel"
          aria-label="Search products"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        {value && (
          <button
            type="button"
            className="m-topbar__clear"
            onClick={() => setValue('')}
            aria-label="Clear search"
          >
            <X aria-hidden="true" />
          </button>
        )}
      </form>

      {/* Bell only for signed-in users. Reuses the cart button + badge styles so
          size, tap target and badge position match exactly. */}
      {session?.id && (
        <NavLink
          to={NOTIFICATIONS_ROUTE}
          end
          className="m-topbar__cart m-topbar__bell"
          aria-label={bellLabel}
        >
          <Bell aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="m-topbar__badge" aria-hidden="true">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </NavLink>
      )}

      <Link to={MOBILE_ROUTES.cart} className="m-topbar__cart" aria-label={cartLabel}>
        <ShoppingCart aria-hidden="true" />
        {cartCount > 0 && (
          <span className="m-topbar__badge" aria-hidden="true">
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
      </Link>
    </header>
  );
}