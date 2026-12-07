// src/components/catalog/MobileOrders.tsx
// Mobile "My Orders" — replaces DashboardPage on phones.
// Same data + gating logic as DashboardPage, Shopee-style presentation.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Clock3,
  Lock,
  Package,
  PackageOpen,
  Search,
  Shield,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { useApp } from '../../store';
import { useToast } from '../../toast';
import {
  formatDate,
  formatPrice,
  getOrderDate,
  getOrderId,
  getOrderStatus,
  getOrderTotal,
} from '../../services';
import { fetchOrders } from '../../services/orders';
import { fetchProducts } from '../../services/products';
import {
  fetchNotifications,
  markNotificationAsRead,
} from '../../services/notifications';
import ProductImage from '../ProductImage';
import type { Order, Product } from '../../types';
import type { Notification } from '../../types/notification';
import {
  STATUS_META,
  STATUS_TABS,
  TIMELINE_STEPS,
  resolveStatus,
  type StatusFilter,
} from './mobileOrderMeta';
import { MOBILE_ROUTES, orderDetailsPath } from './mobileRoutes';


/* ============================================
  ORDER CARD
============================================ */
const MAX_PREVIEW_ITEMS = 2;

function OrderCard({
  order,
  products,
}: {
  order: Order;
  products: Product[];
}) {
  const status = resolveStatus(getOrderStatus(order));
  const meta = STATUS_META[status];
  const items = order.items ?? [];
  const itemCount = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const preview = items.slice(0, MAX_PREVIEW_ITEMS);
  const hiddenCount = Math.max(0, items.length - preview.length);

  const stepIndex =
    status === 'Cancelled'
      ? -1
      : TIMELINE_STEPS.findIndex((s) => s.key === status);

  return (
    <li className="mo-order">
      <Link
        to={orderDetailsPath(getOrderId(order))}
        className="mo-order__link"
        aria-label={`Order ${getOrderId(order)}, ${meta.label}. View details`}
      >
        <div className="mo-order__head">
          <span className="mo-order__shop">
            <Store className="mo-ic" aria-hidden="true" />
            <span>SJC Supply Store</span>
          </span>
          <span className={`mo-chip mo-tone-${meta.tone}`}>{meta.label}</span>
        </div>

        <ul className="mo-order__items">
          {preview.map((item, i) => {
            const product = products.find((p) => p.id === item.id);
            return (
              <li className="mo-line" key={`${item.id}-${item.size ?? ''}-${i}`}>
                <span className="mo-line__thumb">
                  {product ? (
                    <ProductImage
                      product={product}
                      className="mo-line__img"
                      width={120}
                      height={120}
                    />
                  ) : (
                    <Package className="mo-ic" aria-hidden="true" />
                  )}
                </span>
                <span className="mo-line__info">
                  <span className="mo-line__name">{item.name}</span>
                  {item.size ? (
                    <span className="mo-line__variant">Size: {item.size}</span>
                  ) : null}
                </span>
                <span className="mo-line__side">
                  <span className="mo-line__price">
                    {formatPrice(Number(item.price) || 0)}
                  </span>
                  <span className="mo-line__qty">x{Number(item.qty) || 0}</span>
                </span>
              </li>
            );
          })}
        </ul>

        {hiddenCount > 0 ? (
          <p className="mo-order__more">
            +{hiddenCount} more item{hiddenCount === 1 ? '' : 's'}
          </p>
        ) : null}

        {/* 4-segment progress */}
        {status !== 'Cancelled' ? (
          <div
            className="mo-progress"
            role="img"
            aria-label={`Progress: step ${stepIndex + 1} of ${TIMELINE_STEPS.length}`}
          >
            {TIMELINE_STEPS.map((step, i) => (
              <span
                key={step.key}
                className={`mo-progress__seg ${i <= stepIndex ? 'is-done' : ''} ${
                  i === stepIndex ? 'is-current' : ''
                }`}
              />
            ))}
          </div>
        ) : null}
        <p className={`mo-order__hint mo-tone-text-${meta.tone}`}>{meta.hint}</p>

        <div className="mo-order__total">
          <span className="mo-order__total-meta">
            <Clock3 className="mo-ic mo-ic--sm" aria-hidden="true" />
            {formatDate(getOrderDate(order))}
            <i aria-hidden="true">•</i>
            {itemCount} item{itemCount === 1 ? '' : 's'}
          </span>
          <span className="mo-order__total-amount">
            <small>Order Total:</small>
            {formatPrice(getOrderTotal(order))}
          </span>
        </div>

        <div className="mo-order__foot">
          <span className="mo-order__id">#{getOrderId(order)}</span>
          <span className="mo-order__cta">
            View Details
            <ChevronRight className="mo-ic mo-ic--sm" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </li>
  );
}

function OrderSkeleton() {
  return (
    <li className="mo-order mo-skeleton" aria-hidden="true">
      <div className="mo-skeleton__row mo-skeleton__row--head" />
      <div className="mo-skeleton__line">
        <span className="mo-skeleton__thumb" />
        <span className="mo-skeleton__lines">
          <span />
          <span />
        </span>
      </div>
      <div className="mo-skeleton__row" />
    </li>
  );
}

/* ============================================
  PAGE
============================================ */
export default function MobileOrders() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session, isLoading } = useApp();

  // Logic-only flags (same as DashboardPage)
  const isImpersonating = sessionStorage.getItem('sjc_impersonating') === 'true';
  const isMagicLinkAuth = sessionStorage.getItem('sjc_magic_link_auth') === 'true';
  const isAdmin = sessionStorage.getItem('sjc_test_admin') === 'true';

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [query, setQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const [isCheckingVerification, setIsCheckingVerification] = useState(true);
  const [hasPendingVerification, setHasPendingVerification] = useState(false);

  const [pickupNotification, setPickupNotification] =
    useState<Notification | null>(null);

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  /* CHECK VERIFICATION */
  useEffect(() => {
    if (!session && !isAdmin) {
      setIsCheckingVerification(false);
      return;
    }

    if (isImpersonating || isAdmin) {
      setIsCheckingVerification(false);
      setHasPendingVerification(false);
      return;
    }

    const lastOrderId = sessionStorage.getItem('lastOrderId');
    const pendingOrderId = sessionStorage.getItem('pendingOrderId');
    const checkOrderId = lastOrderId || pendingOrderId;

    if (!checkOrderId) {
      setIsCheckingVerification(false);
      setHasPendingVerification(false);
      return;
    }

    const isVerified =
      sessionStorage.getItem(`order_verified_${checkOrderId}`) === 'true';

    setHasPendingVerification(!isVerified);
    setIsCheckingVerification(false);
  }, [session, isImpersonating, isAdmin]);

  /* REDIRECT WHEN SIGNED OUT */
  useEffect(() => {
    if (!session && !isLoading && !isImpersonating && !isMagicLinkAuth && !isAdmin) {
      toast('Please sign in to view your dashboard.', 'warning');
      const timer = window.setTimeout(
        () => navigate('/login', { replace: true }),
        500
      );
      return () => window.clearTimeout(timer);
    }
  }, [session, isLoading, navigate, toast, isImpersonating, isMagicLinkAuth, isAdmin]);

  /* LOAD ORDERS + PRODUCTS */
  useEffect(() => {
    if (!session || hasPendingVerification) {
      setOrders([]);
      setIsLoadingOrders(false);
      return;
    }

    let cancelled = false;

    const loadData = async () => {
      setIsLoadingOrders(true);
      const [ordersData, productsData] = await Promise.all([
        fetchOrders(session.id),
        fetchProducts(),
      ]);
      if (!cancelled) {
        setOrders(ordersData);
        setProducts(productsData);
        setIsLoadingOrders(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [session, hasPendingVerification]);

  /* PICKUP NOTIFICATION */
  useEffect(() => {
    if (!session?.id || hasPendingVerification) {
      setPickupNotification(null);
      return;
    }

    let cancelled = false;

    const loadPickupNotification = async () => {
      try {
        const notifications = await fetchNotifications(session.id);
        const latestPickup = notifications.find(
          (n) => n.type === 'pickup' && !n.read
        );
        if (!cancelled) setPickupNotification(latestPickup ?? null);
      } catch (error) {
        console.error('[MobileOrders] Failed to fetch pickup notification:', error);
        if (!cancelled) setPickupNotification(null);
      }
    };

    loadPickupNotification();

    const handleUpdate = (e: CustomEvent) => {
      const { userId } = e.detail;
      if (!userId || userId === session.id) loadPickupNotification();
    };

    window.addEventListener('notifications-updated', handleUpdate as EventListener);
    return () => {
      cancelled = true;
      window.removeEventListener(
        'notifications-updated',
        handleUpdate as EventListener
      );
    };
  }, [session?.id, hasPendingVerification]);

  /* Focus search when it opens */
  useEffect(() => {
    if (isSearchOpen) searchRef.current?.focus();
  }, [isSearchOpen]);

  /* Keep the active tab visible */
  useEffect(() => {
    tabRefs.current[statusFilter]?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [statusFilter]);

  const userOrders = useMemo(
    () => (session ? orders.filter((o) => o.userId === session.id) : []),
    [orders, session]
  );

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      ALL: userOrders.length,
      Pending: 0,
      Processing: 0,
      'Ready for Pickup': 0,
      Claimed: 0,
      Cancelled: 0,
    };
    userOrders.forEach((o) => {
      base[resolveStatus(getOrderStatus(o))] += 1;
    });
    return base;
  }, [userOrders]);

  const totalSpent = useMemo(
    () =>
      userOrders
        .filter((o) => resolveStatus(getOrderStatus(o)) !== 'Cancelled')
        .reduce((sum, o) => sum + getOrderTotal(o), 0),
    [userOrders]
  );

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return userOrders.filter((order) => {
      if (
        statusFilter !== 'ALL' &&
        resolveStatus(getOrderStatus(order)) !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        getOrderId(order),
        formatDate(getOrderDate(order)),
        ...(order.items ?? []).map((it) => it.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [userOrders, statusFilter, query]);

  const handleDismissBanner = async () => {
    if (!pickupNotification) return;
    const current = pickupNotification;
    setPickupNotification(null);
    try {
      await markNotificationAsRead(current.id);
    } catch (error) {
      console.error('[MobileOrders] Failed to dismiss banner:', error);
      setPickupNotification(current);
    }
  };

  const closeSearch = () => {
    setQuery('');
    setIsSearchOpen(false);
  };

  /* ---------- Gate states ---------- */
  if (
    isCheckingVerification ||
    isLoading ||
    ((isImpersonating || isMagicLinkAuth) && !session)
  ) {
    return (
      <div className="mo-page">
        <div className="mo-center" role="status">
          <Clock3 className="mo-ic mo-ic--xl mo-spin" aria-hidden="true" />
          <p>Loading your orders…</p>
        </div>
      </div>
    );
  }

  if (!session && isAdmin) {
    return (
      <div className="mo-page">
        <div className="mo-center">
          <h1 className="mo-center__title">Admin View Mode</h1>
          <p className="mo-center__text">
            You are viewing the student dashboard in read-only mode.
          </p>
          <button
            type="button"
            className="mo-btn mo-btn--primary"
            onClick={() => (window.location.href = '/admin')}
          >
            Back to Admin
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mo-page">
        <div className="mo-center">
          <p className="mo-center__title">Please sign in to continue</p>
        </div>
      </div>
    );
  }

  if (hasPendingVerification) {
    const lastOrderId =
      sessionStorage.getItem('lastOrderId') ||
      sessionStorage.getItem('pendingOrderId');
    const email = session.email || '';

    return (
      <div className="mo-page">
        <div className="mo-gate">
          <span className="mo-gate__icon">
            <Lock className="mo-ic mo-ic--xl" aria-hidden="true" />
          </span>
          <h1 className="mo-gate__title">Verify your email first</h1>
          <p className="mo-gate__text">
            To protect your account and prevent fake orders, verify your email
            before opening your order history.
          </p>

          <dl className="mo-gate__info">
            <div>
              <dt>Order ID</dt>
              <dd>{lastOrderId}</dd>
            </div>
            <div>
              <dt>Code sent to</dt>
              <dd>{email.replace(/(.{2}).*@/, '$1***@')}</dd>
            </div>
          </dl>

          <button
            type="button"
            className="mo-btn mo-btn--primary mo-btn--block"
            onClick={() =>
              navigate(
                `/verify-email?order=${encodeURIComponent(
                  lastOrderId || ''
                )}&email=${encodeURIComponent(email)}`
              )
            }
          >
            <Shield className="mo-ic" aria-hidden="true" />
            Verify Email Now
          </button>
          <Link to={MOBILE_ROUTES.catalog} className="mo-btn mo-btn--ghost mo-btn--block">
            <Store className="mo-ic" aria-hidden="true" />
            Back to Catalog
          </Link>
          <p className="mo-gate__hint">
            Check your inbox for the 6-digit verification code.
          </p>
        </div>
      </div>
    );
  }

  /* ---------- Main ---------- */
  const inProgress = counts.Pending + counts.Processing + counts['Ready for Pickup'];
  const isFiltering = statusFilter !== 'ALL' || query.trim().length > 0;

  return (
    <div className="mo-page mo-page--list">
      {/* Sticky header + tabs */}
      <div className="mo-sticky">
        <header className="mo-header">
          {isSearchOpen ? (
            <div className="mo-search">
              <Search className="mo-ic" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Order ID, item or date"
                aria-label="Search orders"
              />
              {query ? (
                <button
                  type="button"
                  className="mo-search__clear"
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X className="mo-ic mo-ic--sm" aria-hidden="true" />
                </button>
              ) : null}
              <button type="button" className="mo-search__cancel" onClick={closeSearch}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="mo-icon-btn"
                onClick={() => navigate(-1)}
                aria-label="Go back"
              >
                <ArrowLeft className="mo-ic" aria-hidden="true" />
              </button>
              <h1 className="mo-header__title mo-header__title--start">My Orders</h1>
              <button
                type="button"
                className="mo-icon-btn"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Search orders"
              >
                <Search className="mo-ic" aria-hidden="true" />
              </button>
              <Link
                to={MOBILE_ROUTES.cart}
                className="mo-icon-btn"
                aria-label="Open cart"
              >
                <ShoppingCart className="mo-ic" aria-hidden="true" />
              </Link>
            </>
          )}
        </header>

        <nav className="mo-tabs" aria-label="Filter orders by status">
          <div className="mo-tabs__scroll" role="tablist">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              const count = counts[tab.key];
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[tab.key] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`mo-tab ${active ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.key)}
                >
                  {tab.label}
                  {count > 0 && tab.key !== 'ALL' ? (
                    <span className="mo-tab__count">{count > 99 ? '99+' : count}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <main className="mo-content">
        {pickupNotification ? (
          <div className="mo-banner" role="status">
            <span className="mo-banner__icon">
              <Bell className="mo-ic" aria-hidden="true" />
            </span>
            <div className="mo-banner__body">
              <p className="mo-banner__title">{pickupNotification.title}</p>
              <p className="mo-banner__text">{pickupNotification.message}</p>
              {pickupNotification.link ? (
                <Link
                  to={pickupNotification.link}
                  className="mo-banner__action"
                  onClick={handleDismissBanner}
                >
                  {pickupNotification.actionLabel || 'View order'}
                  <ArrowUpRight className="mo-ic mo-ic--sm" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
            <button
              type="button"
              className="mo-icon-btn mo-icon-btn--sm"
              aria-label="Dismiss notification"
              onClick={handleDismissBanner}
            >
              <X className="mo-ic mo-ic--sm" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {/* Summary wallet card */}
        {!isLoadingOrders && userOrders.length > 0 && !isFiltering ? (
          <section className="mo-summary" aria-label="Order summary">
            <div className="mo-summary__top">
              <div>
                <p className="mo-summary__label">Total spent</p>
                <p className="mo-summary__amount">{formatPrice(totalSpent)}</p>
              </div>
              <Link to={MOBILE_ROUTES.catalog} className="mo-summary__shop">
                <Store className="mo-ic mo-ic--sm" aria-hidden="true" />
                Shop
              </Link>
            </div>
            <dl className="mo-summary__stats">
              <div>
                <dt>Orders</dt>
                <dd>{userOrders.length}</dd>
              </div>
              <div>
                <dt>In progress</dt>
                <dd>{inProgress}</dd>
              </div>
              <div>
                <dt>Completed</dt>
                <dd>{counts.Claimed}</dd>
              </div>
              <div>
                <dt>Cancelled</dt>
                <dd>{counts.Cancelled}</dd>
              </div>
            </dl>
          </section>
        ) : null}

        {isLoadingOrders ? (
          <ul className="mo-list" aria-busy="true" aria-label="Loading orders">
            <OrderSkeleton />
            <OrderSkeleton />
            <OrderSkeleton />
          </ul>
        ) : filteredOrders.length === 0 ? (
          <div className="mo-empty">
            <span className="mo-empty__icon">
              <PackageOpen className="mo-ic mo-ic--xl" aria-hidden="true" />
            </span>
            <h2 className="mo-empty__title">
              {isFiltering ? 'No orders match' : 'No orders yet'}
            </h2>
            <p className="mo-empty__text">
              {isFiltering
                ? 'Try another status or a different search.'
                : 'Your reservations will show up here once you place a campus pickup order.'}
            </p>
            {isFiltering ? (
              <button
                type="button"
                className="mo-btn mo-btn--ghost"
                onClick={() => {
                  setStatusFilter('ALL');
                  closeSearch();
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link to={MOBILE_ROUTES.catalog} className="mo-btn mo-btn--primary">
                <Store className="mo-ic" aria-hidden="true" />
                Browse catalog
              </Link>
            )}
          </div>
        ) : (
          <ul className="mo-list">
            {filteredOrders.map((order) => (
              <OrderCard key={getOrderId(order)} order={order} products={products} />
            ))}
          </ul>
        )}

        {!isLoadingOrders && filteredOrders.length > 0 ? (
          <p className="mo-end">
            Showing {filteredOrders.length} of {userOrders.length} order
            {userOrders.length === 1 ? '' : 's'}
          </p>
        ) : null}
      </main>
    </div>
  );
}