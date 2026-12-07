// src/components/mobile/MobileTopBar.tsx
// ✅ Mobile top bar: SEARCH + CART lang. Wala nang ibang nav links dito.

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, X } from 'lucide-react';
import { MOBILE_ROUTES } from './mobileRoutes';

interface MobileTopBarProps {
  cartCount?: number;
}

export default function MobileTopBar({ cartCount = 0 }: MobileTopBarProps) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');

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