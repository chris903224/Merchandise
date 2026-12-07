// src/components/catalog/MobileHome.tsx
// ✅ Mobile home: Hero (same as before) → agad products feed (TikTok Shop style)
// Desktop HomePage ay hindi ginalaw.
// ✅ Top bar + bottom nav: galing na sa StudentShell (App.tsx). Hindi na dito nire-render.

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUp, X } from 'lucide-react';

import { useApp } from '../../store';
import { useToast } from '../../toast';
import { useFavoritesStore } from '../../store/favoritesStore';
import MobileProductCard from './MobileProductCard';
import MobileHero from './MobileHero';
import type { Product } from '../../types';

const PAGE_SIZE = 12; // 6 rows × 2 columns bawat load

interface MobileHomeProps {
  products: Product[];
  /** @deprecated Hindi na ginagamit — nasa StudentShell na ang chrome. Iniwan para hindi masira ang HomePage. */
  cartCount?: number;
  /** @deprecated Hindi na ginagamit — nasa StudentShell na ang chrome. */
  withChrome?: boolean;
  /** Dito ipasok ang <WelcomeUniformModal /> */
  children?: ReactNode;
}

export default function MobileHome({ products, children }: MobileHomeProps) {
  const { session } = useApp();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  /* ---------- Search (galing sa MobileTopBar: /?search=...) ---------- */
  const search = (searchParams.get('search') ?? searchParams.get('q') ?? '')
    .toLowerCase()
    .trim();

  const clearSearch = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('search');
    next.delete('q');
    setSearchParams(next, { replace: true });
  };

  /* ---------- Favorites (same logic sa CatalogPage) ---------- */
  const favIds = useFavoritesStore((s) => s.favIds);
  const loadFavorites = useFavoritesStore((s) => s.loadFavorites);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  useEffect(() => {
    if (session?.id) {
      void loadFavorites(session.id);
    } else {
      useFavoritesStore.getState().clearFavorites();
    }
  }, [session?.id, loadFavorites]);

  const handleFav = async (product: Product) => {
    if (!session?.id) {
      toast('Please sign in to add favorites.', 'warning');
      return;
    }
    try {
      await toggleFavorite(session.id, product.id);
    } catch {
      toast('Failed to update favorites.', 'danger');
    }
  };

  /* ---------- Category chips ---------- */
  const [category, setCategory] = useState('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category || 'Other'));
    return ['ALL', ...Array.from(set)];
  }, [products]);

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        const matchesCategory =
          category === 'ALL' || (p.category || 'Other') === category;
        const matchesSearch =
          !search ||
          p.name.toLowerCase().includes(search) ||
          (p.organization ?? '').toLowerCase().includes(search) ||
          (p.category ?? '').toLowerCase().includes(search) ||
          (p.description?.toLowerCase().includes(search) ?? false);
        return matchesCategory && matchesSearch;
      }),
    [products, category, search],
  );

  // Bagong search → balik sa unang batch
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search]);

  const gridRef = useRef<HTMLDivElement>(null);

  const handleCategory = (value: string) => {
    if (value === category) return;
    setCategory(value);
    setVisibleCount(PAGE_SIZE);

    // Kung nasa gitna na ng feed, ibalik sa simula ng grid para hindi malito
    const grid = gridRef.current;
    if (grid && grid.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      grid.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  const scrollToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- Infinite scroll ---------- */
  const sentinelRef = useRef<HTMLDivElement>(null);
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(c + PAGE_SIZE, filtered.length));
        }
      },
      { rootMargin: '800px 0px' },
    );

    io.observe(el);
    return () => io.disconnect();
    // visibleCount nasa deps para kung nasa view pa rin ang sentinel, mag-load ulit
  }, [hasMore, filtered.length, visibleCount]);

  return (
    <main className="mobile-home m-home">
      {children}

      {/* HERO — walang binago */}
      <MobileHero />

      {/* PRODUCTS FEED */}
      <section className="m-feed" aria-labelledby="m-feed-title">
        <h2 id="m-feed-title" className="m-sr-only">
          All products
        </h2>

        <div
          className="m-feed__chips"
          role="group"
          aria-label="Filter by category"
        >
          {categories.map((value) => (
            <button
              key={value}
              type="button"
              className="m-chip"
              aria-pressed={category === value}
              onClick={() => handleCategory(value)}
            >
              {/* ✅ Fix: Ginawang "All" (capital A) at may fallback text */}
              {value === 'ALL' ? 'All' : value || 'Other'}
            </button>
          ))}
        </div>

        {/* ✅ Search summary — may clear button */}
        {search && (
          <div className="m-feed__search" role="status">
            <span>
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'} for “
              {searchParams.get('search') ?? searchParams.get('q')}”
            </span>
            <button type="button" onClick={clearSearch} aria-label="Clear search">
              <X aria-hidden="true" />
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="m-feed__empty">
            {search
              ? 'No products match your search.'
              : 'No products in this category yet.'}
          </p>
        ) : (
          <div className="mobile-catalog-grid m-feed__grid" ref={gridRef}>
            {visible.map((product) => (
              <MobileProductCard
                key={product.id}
                product={product}
                isFav={favIds.has(product.id)}
                onToggleFav={handleFav}
              />
            ))}
          </div>
        )}

        {hasMore ? (
          <div ref={sentinelRef} className="m-feed__sentinel" aria-hidden="true" />
        ) : (
          filtered.length > 0 && (
            <div className="m-feed__end">
              <p>That’s everything for now.</p>
              {/* /catalog ay nire-redirect na sa home sa mobile, kaya "Back to top" na lang */}
              <button type="button" className="m-feed__end-link" onClick={scrollToTop}>
                Back to top
                <ArrowUp aria-hidden="true" />
              </button>
            </div>
          )
        )}
      </section>
    </main>
  );
}