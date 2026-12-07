// src/components/catalog/MobileProfileHub.tsx
// Mobile-only "Me" page (Shopee-style layout, SJCM theme). Desktop ProfilePage untouched.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Settings,
  Camera,
  ChevronRight,
  Clock3,
  Package,
  Store,
  CircleCheck,
  Heart,
  Pencil,
  LifeBuoy,
  ShieldCheck,
} from 'lucide-react';
import ProfilePicture from '../ProfilePicture';
import { fetchOrders } from '../../services/orders';
import { getOrderStatus } from '../../services';

interface Props {
  userId: string;
  name: string;
  role: string;
  organization: string;
  username: string;
  profilePicture: string | null;
  isUploading: boolean;
  onChangePhoto: () => void;
  details: { label: string; value: string; locked?: boolean }[];
  statusChecks: { label: string; met: boolean }[];
}

const orderTabs = [
  { status: 'Pending', label: 'Pending', icon: Clock3 },
  { status: 'Processing', label: 'Processing', icon: Package },
  { status: 'Ready for Pickup', label: 'Ready', icon: Store },
  { status: 'Claimed', label: 'Claimed', icon: CircleCheck },
] as const;

export default function MobileProfileHub(p: Props) {
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    fetchOrders(p.userId)
      .then((orders) => {
        if (cancelled) return;
        const next: Record<string, number> = {};
        orders.forEach((o) => {
          const s = getOrderStatus(o);
          next[s] = (next[s] ?? 0) + 1;
        });
        setCounts(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [p.userId]);

  return (
    <div className="m-me">
      {/* HEADER — settings nasa taas, tulad ng Shopee. Cart/search: nasa MobileTopBar na */}
      <header className="m-me__head">
        <div className="m-me__actions">
          <Link to="/settings" aria-label="Settings" className="m-me__icon-btn">
            <Settings aria-hidden="true" />
          </Link>
        </div>

        <div className="m-me__user">
          <div className="m-me__avatar">
            <div className="m-me__avatar-img">
              <ProfilePicture name={p.name} imageUrl={p.profilePicture} size="xl" bordered />
            </div>
            <button
              type="button"
              className="m-me__avatar-btn"
              onClick={p.onChangePhoto}
              disabled={p.isUploading}
              aria-label="Change profile photo"
            >
              <Camera aria-hidden="true" />
            </button>
          </div>
          <div className="m-me__who">
            <h1>{p.name}</h1>
            <p>
              {p.role}
              {p.organization ? ` · ${p.organization}` : ''}
            </p>
            <p>@{p.username}</p>
          </div>
        </div>
      </header>

      {/* MY ORDERS */}
      <section className="m-me__card">
        <Link to="/dashboard" className="m-me__card-head">
          <h2>My Orders</h2>
          <span>
            View order history <ChevronRight aria-hidden="true" />
          </span>
        </Link>
        <div className="m-me__orders">
          {orderTabs.map(({ status, label, icon: Icon }) => (
            <Link key={status} to="/dashboard" className="m-me__order">
              <span className="m-me__order-icon">
                <Icon aria-hidden="true" />
                {!!counts[status] && <b>{counts[status]}</b>}
              </span>
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* SHORTCUTS */}
      <section className="m-me__card m-me__list">
        <Link to="/favorites">
          <Heart aria-hidden="true" />
          <span>My Favorites</span>
          <ChevronRight aria-hidden="true" />
        </Link>
        <Link to="/settings">
          <Pencil aria-hidden="true" />
          <span>Edit profile &amp; password</span>
          <ChevronRight aria-hidden="true" />
        </Link>
        <a href="mailto:suppliesjc@gmail.com">
          <LifeBuoy aria-hidden="true" />
          <span>Help &amp; Support</span>
          <ChevronRight aria-hidden="true" />
        </a>
      </section>

      {/* ACCOUNT STATUS */}
      <section className="m-me__card">
        <div className="m-me__card-head">
          <h2>
            <ShieldCheck aria-hidden="true" /> Account Status
          </h2>
        </div>
        <ul className="m-me__status">
          {p.statusChecks.map((c) => (
            <li key={c.label} className={c.met ? 'is-met' : ''}>
              <CircleCheck aria-hidden="true" />
              {c.label}
            </li>
          ))}
        </ul>
      </section>

      {/* DETAILS */}
      <section className="m-me__card">
        <div className="m-me__card-head">
          <h2>My Details</h2>
        </div>
        <dl className="m-me__details">
          {p.details.map((d) => (
            <div key={d.label}>
              <dt>{d.label}</dt>
              <dd>{d.value || 'N/A'}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}