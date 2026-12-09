// src/components/catalog/MobileProfileHub.tsx
// Mobile-only "Me" page (Shopee-style layout, SJCM theme). Desktop ProfilePage untouched.

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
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
  Palette,
  ImagePlus,
  Loader2,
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
  /** Cover photo. All optional. The button is ALWAYS visible:
   *  - onCoverSelected(file): parent uploads the chosen file (reuse the desktop upload fn)
   *  - onChangeCover(): alternative, if the parent already owns a hidden file input
   *  Without either, the picked image is only previewed locally. */
  coverPhoto?: string | null;
  isUploadingCover?: boolean;
  onCoverSelected?: (file: File) => void;
  onChangeCover?: () => void;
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
  const [coverFailed, setCoverFailed] = useState(false);
  const [localCover, setLocalCover] = useState<string | null>(null);
  const [coverError, setCoverError] = useState('');
  const coverInput = useRef<HTMLInputElement>(null);

  // A new cover URL from the parent (after upload) replaces the local preview.
  useEffect(() => {
    setCoverFailed(false);
    setLocalCover(null);
  }, [p.coverPhoto]);

  // Free the preview blob when it is replaced or the page unmounts.
  useEffect(() => {
    return () => {
      if (localCover) URL.revokeObjectURL(localCover);
    };
  }, [localCover]);

  const openCoverPicker = () => {
    setCoverError('');
    if (p.onChangeCover) p.onChangeCover();
    else coverInput.current?.click();
  };

  const onCoverFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCoverError('Please choose an image file.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setCoverError('Image is too large. Max 8 MB.');
      return;
    }
    setCoverError('');
    setCoverFailed(false);
    setLocalCover(URL.createObjectURL(file));
    p.onCoverSelected?.(file);
  };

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

  const metCount = p.statusChecks.filter((c) => c.met).length;
  const totalChecks = p.statusChecks.length;
  const nextCheck = p.statusChecks.find((c) => !c.met);

  const coverSrc = localCover ?? p.coverPhoto ?? null;
  const hasCover = !!coverSrc && !coverFailed;

  return (
    <div className="m-me">
      {/* COVER + IDENTITY */}
      <header className="m-me__head">
        <div
          className={`m-me__cover${hasCover ? '' : ' m-me__cover--auto'}`}
          aria-busy={p.isUploadingCover || undefined}
        >
          {hasCover && (
            <img
              className="m-me__cover-img"
              src={coverSrc as string}
              alt=""
              decoding="async"
              onError={() => setCoverFailed(true)}
            />
          )}

          <button
            type="button"
            className="m-me__cover-btn"
            onClick={openCoverPicker}
            disabled={p.isUploadingCover}
            aria-label={hasCover ? 'Change cover photo' : 'Add cover photo'}
          >
            <ImagePlus aria-hidden="true" />
            <span>{hasCover ? 'Edit cover' : 'Add cover photo'}</span>
          </button>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            hidden
            onChange={onCoverFile}
          />

          <Link to="/settings" aria-label="Settings" className="m-me__icon-btn">
            <Settings aria-hidden="true" />
          </Link>

          {coverError && (
            <p className="m-me__cover-error" role="alert">
              {coverError}
            </p>
          )}

          {p.isUploadingCover && (
            <div className="m-me__cover-busy" role="status">
              <Loader2 aria-hidden="true" />
              <span>Uploading cover</span>
            </div>
          )}
        </div>

        <div className="m-me__user">
          <div className="m-me__avatar">
            <div className="m-me__avatar-img">
              <ProfilePicture name={p.name} imageUrl={p.profilePicture} size="xl" />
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
            <div className="m-me__meta">
              {p.role && <span className="m-me__role">{p.role}</span>}
              <span className="m-me__handle">@{p.username}</span>
            </div>
            {p.organization && <p className="m-me__org">{p.organization}</p>}
          </div>
        </div>

        <div className="m-me__cta-row">
          <Link to="/settings?tab=profile" className="m-me__cta">
            <Pencil aria-hidden="true" />
            <span>Edit profile</span>
          </Link>
          <Link
            to="/settings?tab=themes"
            className="m-me__cta m-me__cta--ghost"
            aria-label="Themes and appearance"
          >
            <Palette aria-hidden="true" />
            <span>Themes</span>
          </Link>
        </div>
      </header>

      {/* PROFILE STRENGTH — real data from statusChecks */}
      {totalChecks > 0 && (
        <section className="m-me__card m-me__strength" aria-label="Account completion">
          <div className="m-me__strength-top">
            <h2>
              <ShieldCheck aria-hidden="true" /> Account setup
            </h2>
            <strong>
              {metCount}/{totalChecks}
            </strong>
          </div>
          <div
            className="m-me__bar"
            role="progressbar"
            aria-label="Account setup progress"
            aria-valuemin={0}
            aria-valuemax={totalChecks}
            aria-valuenow={metCount}
          >
            <i style={{ transform: `scaleX(${metCount / totalChecks})` }} />
          </div>
          <p>{nextCheck ? `Next: ${nextCheck.label}` : 'All set. Your account is complete.'}</p>
        </section>
      )}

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

        <Link to="/settings?tab=themes">
          <Palette aria-hidden="true" />
          <span>Themes &amp; Appearance</span>
          <ChevronRight aria-hidden="true" />
        </Link>

        <Link to="/settings">
          <Settings aria-hidden="true" />
          <span>App Settings</span>
          <ChevronRight aria-hidden="true" />
        </Link>

        <Link to="/settings?tab=profile">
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