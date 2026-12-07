// src/components/catalog/mobileOrderMeta.ts
// Shared status metadata for the mobile order screens.

export type OrderStatusKey =
  | 'Pending'
  | 'Processing'
  | 'Ready for Pickup'
  | 'Claimed'
  | 'Cancelled';

export type StatusFilter = 'ALL' | OrderStatusKey;

interface StatusMeta {
  /** Short label shown on chips / badges */
  label: string;
  /** CSS tone modifier: mo-tone-* */
  tone: 'pending' | 'processing' | 'ready' | 'done' | 'cancelled';
  /** One-line, human hint shown on the order card */
  hint: string;
  /** Longer copy used in the order-details hero */
  heroTitle: string;
  heroDesc: string;
}

export const STATUS_META: Record<OrderStatusKey, StatusMeta> = {
  Pending: {
    label: 'Pending',
    tone: 'pending',
    hint: 'Waiting for the supply office to review your order.',
    heroTitle: 'Order placed',
    heroDesc: 'The supply office is reviewing your order.',
  },
  Processing: {
    label: 'Processing',
    tone: 'processing',
    hint: 'Your items are being prepared.',
    heroTitle: 'Preparing your items',
    heroDesc: 'Admin is getting your order ready for pickup.',
  },
  'Ready for Pickup': {
    label: 'For Pickup',
    tone: 'ready',
    hint: 'Ready! Bring your Student ID to claim it.',
    heroTitle: 'Ready for pickup',
    heroDesc: 'Head to the supply office with your Student ID.',
  },
  Claimed: {
    label: 'Completed',
    tone: 'done',
    hint: 'Order claimed. Thank you!',
    heroTitle: 'Order completed',
    heroDesc: 'This order has been successfully claimed.',
  },
  Cancelled: {
    label: 'Cancelled',
    tone: 'cancelled',
    hint: 'This order was cancelled.',
    heroTitle: 'Order cancelled',
    heroDesc: 'This order is no longer active.',
  },
};

export const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Processing', label: 'Processing' },
  { key: 'Ready for Pickup', label: 'For Pickup' },
  { key: 'Claimed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

/** Happy-path steps (Cancelled is handled separately). */
export const TIMELINE_STEPS: {
  key: OrderStatusKey;
  label: string;
  desc: string;
}[] = [
  {
    key: 'Pending',
    label: 'Order placed',
    desc: 'Your order is being reviewed by the seller.',
  },
  {
    key: 'Processing',
    label: 'Processing',
    desc: 'Admin is preparing your items.',
  },
  {
    key: 'Ready for Pickup',
    label: 'For pickup',
    desc: 'Your order is ready for pickup.',
  },
  {
    key: 'Claimed',
    label: 'Completed',
    desc: 'Order has been successfully claimed.',
  },
];

export function resolveStatus(raw: unknown): OrderStatusKey {
  const value = String(raw ?? '');
  return (value in STATUS_META ? value : 'Pending') as OrderStatusKey;
}

export function splitClaimLocation(claimLocation?: string | null) {
  const parts = (claimLocation || '').split(' — ');
  return {
    building: parts[0]?.trim() || 'SJCM Main Campus',
    room: parts[1]?.trim() || 'Supply Office',
  };
}

export function getInitials(name?: string | null) {
  return (
    (name || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'U'
  );
}