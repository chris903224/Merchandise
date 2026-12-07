// src/components/catalog/MobileOrderDetails.tsx
// Mobile order details — replaces OrderDetailsPage on phones.
// Same data/actions as the desktop page (load, edit profile, cancel, receipt PDF).

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  CreditCard,
  DoorOpen,
  GraduationCap,
  LifeBuoy,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Printer,
  Shield,
  Store,
  User,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../store';
import { useToast } from '../../toast';
import ProductImage from '../ProductImage';
import { supabase } from '../../lib/supabaseClient';
import { COURSE_OPTIONS, YEAR_LEVELS, getCourseLabel } from '../../data/constants';
import {
  formatDateTime,
  formatPrice,
  getOrderCustomerName,
  getOrderDate,
  getOrderEmail,
  getOrderId,
  getOrderStatus,
  getOrderStudentId,
  getOrderTotal,
} from '../../services';
import { fetchOrders, cancelOrder } from '../../services/orders';
import { fetchProducts } from '../../services/products';
import type { Order, Product } from '../../types';
import MobileSheet from './MobileSheet';
import {
  STATUS_META,
  TIMELINE_STEPS,
  getInitials,
  resolveStatus,
  splitClaimLocation,
} from './mobileOrderMeta';
import { generateReceiptPdf, type ReceiptProfile } from './mobileReceipt';
import { MOBILE_ROUTES } from './mobileRoutes';


const EMPTY_PROFILE: ReceiptProfile = {
  course: '',
  yearLevel: '',
  dateOfBirth: '',
  phone: '',
};

const STEPPER_LABELS: Record<string, string> = {
  Pending: 'Placed',
  Processing: 'Preparing',
  'Ready for Pickup': 'Pickup',
  Claimed: 'Done',
};

const CANCEL_REASONS = [
  'Changed my mind',
  'Wrong size',
  'Duplicate order',
  'Ordered by mistake',
];

export default function MobileOrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { session, signIn } = useApp();

  const [order, setOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<ReceiptProfile>(EMPTY_PROFILE);
  const [isLoading, setIsLoading] = useState(true);

  /* Edit sheet */
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editCourse, setEditCourse] = useState('');
  const [editYearLevel, setEditYearLevel] = useState('');
  const [editDateOfBirth, setEditDateOfBirth] = useState('');
  const [editPhone, setEditPhone] = useState('');

  /* Cancel sheet */
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const [isPrintingReceipt, setIsPrintingReceipt] = useState(false);
  const [copied, setCopied] = useState(false);
  const redirectTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(redirectTimer.current), []);

  /* Redirect when signed out */
  useEffect(() => {
    if (!session) {
      toast('Please sign in to view order details.', 'warning');
      const timer = window.setTimeout(
        () => navigate('/login', { replace: true }),
        500
      );
      return () => window.clearTimeout(timer);
    }
  }, [session, navigate, toast]);

  /* Load order + products + profile */
  useEffect(() => {
    if (!session || !id) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;

    const loadData = async () => {
      setIsLoading(true);

      const [ordersData, productsData, profileRes] = await Promise.all([
        fetchOrders(session.id),
        fetchProducts(),
        supabase
          .from('profiles')
          .select('course_strand, year_level, date_of_birth, phone')
          .eq('id', session.id)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      const foundOrder = ordersData.find(
        (o) => getOrderId(o) === id && o.userId === session.id
      );
      setOrder(foundOrder ?? null);
      setProducts(productsData);

      if (profileRes.data) {
        setProfile({
          course: profileRes.data.course_strand ?? '',
          yearLevel: profileRes.data.year_level ?? '',
          dateOfBirth: profileRes.data.date_of_birth ?? '',
          phone: profileRes.data.phone ?? '',
        });
      } else {
        setProfile(EMPTY_PROFILE);
      }

      setIsLoading(false);
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [session, id]);

  /* Populate edit form when the sheet opens */
  useEffect(() => {
    if (isEditOpen) {
      setEditCourse(profile.course || '');
      setEditYearLevel(profile.yearLevel || '');
      setEditDateOfBirth(profile.dateOfBirth || '');
      setEditPhone(profile.phone || '');
    }
  }, [isEditOpen, profile]);

  /* ---------- Actions ---------- */
  const handleSaveProfile = async () => {
    if (!session?.id) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          course_strand: editCourse || null,
          year_level: editYearLevel || null,
          date_of_birth: editDateOfBirth || null,
          phone: editPhone || null,
        })
        .eq('id', session.id);

      if (error) throw error;

      setProfile({
        course: editCourse,
        yearLevel: editYearLevel,
        dateOfBirth: editDateOfBirth,
        phone: editPhone,
      });

      signIn({
        ...session,
        course: editCourse,
        yearLevel: editYearLevel,
        dateOfBirth: editDateOfBirth,
        phone: editPhone,
      } as any);

      toast('Profile updated successfully!', 'success');
      setIsEditOpen(false);
    } catch (error: any) {
      console.error('[MobileOrderDetails] Failed to save profile:', error);
      toast(error?.message || 'Failed to save profile', 'danger');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order || !session) return;

    setIsCancelling(true);
    try {
      await cancelOrder(getOrderId(order), cancelReason.trim() || 'Cancelled by user');
      toast('Order cancelled successfully', 'success');
      setIsCancelOpen(false);
      setCancelReason('');

      setOrder({ ...order, orderStatus: 'Cancelled' } as Order);

      redirectTimer.current = window.setTimeout(
        () => navigate(MOBILE_ROUTES.orders),
        2000
      );
    } catch (error: any) {
      console.error('[MobileOrderDetails] Cancel failed:', error);
      toast(error?.message || 'Failed to cancel order', 'danger');
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePrintReceipt = async () => {
    if (!order || !session || isPrintingReceipt) return;

    const items = order.items ?? [];
    const totalItems = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
    const { building, room } = splitClaimLocation(order.claimLocation);

    setIsPrintingReceipt(true);
    try {
      await generateReceiptPdf({
        order,
        profile,
        items,
        totalItems,
        total: getOrderTotal(order),
        pickupBuilding: building,
        pickupRoom: room,
        customerName: getOrderCustomerName(order),
        studentId: getOrderStudentId(order),
        email: getOrderEmail(order),
        status: String(getOrderStatus(order)),
      });
      toast('Receipt PDF downloaded', 'success');
    } catch (error) {
      console.error('[MobileOrderDetails] Receipt PDF failed:', error);
      toast('Failed to generate receipt PDF', 'danger');
    } finally {
      setIsPrintingReceipt(false);
    }
  };

  const handleCopyId = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(getOrderId(order));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast('Could not copy order ID', 'warning');
    }
  };

  if (!session) return null;

  /* ---------- Shared top bar ---------- */
  const goBack = () => navigate(MOBILE_ROUTES.orders);

  const renderTopBar = (showPrint?: boolean) => (
    <header className="mo-header mo-header--solid">
      <button
        type="button"
        className="mo-icon-btn"
        onClick={goBack}
        aria-label="Back to My Orders"
      >
        <ArrowLeft className="mo-ic" aria-hidden="true" />
      </button>
      <h1 className="mo-header__title">Order Details</h1>
      {showPrint ? (
        <button
          type="button"
          className="mo-icon-btn"
          onClick={handlePrintReceipt}
          disabled={isPrintingReceipt}
          aria-label="Print receipt"
        >
          {isPrintingReceipt ? (
            <Loader2 className="mo-ic mo-spin" aria-hidden="true" />
          ) : (
            <Printer className="mo-ic" aria-hidden="true" />
          )}
        </button>
      ) : (
        <span className="mo-header__spacer" aria-hidden="true" />
      )}
    </header>
  );

  /* ---------- Loading ---------- */
  if (isLoading) {
    return (
      <div className="mo-page mo-page--details">
        {renderTopBar()}
        <main className="mo-content" aria-busy="true" aria-label="Loading order">
          <div className="mo-skel-hero" />
          <div className="mo-skel-card" />
          <div className="mo-skel-card mo-skel-card--tall" />
        </main>
      </div>
    );
  }

  /* ---------- Not found ---------- */
  if (!order) {
    return (
      <div className="mo-page mo-page--details">
        {renderTopBar()}
        <div className="mo-empty">
          <span className="mo-empty__icon">
            <AlertCircle className="mo-ic mo-ic--xl" aria-hidden="true" />
          </span>
          <h2 className="mo-empty__title">Order not found</h2>
          <p className="mo-empty__text">
            This reservation doesn’t exist or isn’t part of your account.
          </p>
          <Link to={MOBILE_ROUTES.orders} className="mo-btn mo-btn--primary">
            Return to My Orders
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- Data prep ---------- */
  const status = resolveStatus(getOrderStatus(order));
  const meta = STATUS_META[status];
  const isCancelled = status === 'Cancelled';
  const items = order.items ?? [];
  const totalItems = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const total = getOrderTotal(order);
  const { building: pickupBuilding, room: pickupRoom } = splitClaimLocation(
    order.claimLocation
  );

  const canCancel = status === 'Pending';
  const showLockNote = status === 'Processing';
  const currentIndex = isCancelled
    ? -1
    : TIMELINE_STEPS.findIndex((s) => s.key === status);

  const HeroIcon = isCancelled
    ? XCircle
    : status === 'Claimed'
    ? Check
    : status === 'Ready for Pickup'
    ? MapPin
    : status === 'Processing'
    ? Package
    : Clock3;

  return (
    <div className="mo-page mo-page--details">
      {renderTopBar(true)}

      <main className="mo-content mo-content--details">
        {/* HERO */}
        <section className={`mo-hero mo-hero--${meta.tone}`}>
          <div className="mo-hero__row">
            <span className="mo-hero__icon">
              <HeroIcon className="mo-ic mo-ic--lg" aria-hidden="true" />
            </span>
            <div className="mo-hero__copy">
              <p className="mo-hero__title">{meta.heroTitle}</p>
              <p className="mo-hero__desc">{meta.heroDesc}</p>
            </div>
          </div>

          {!isCancelled ? (
            <ol className="mo-stepper" aria-label="Order progress">
              {TIMELINE_STEPS.map((step, i) => (
                <li
                  key={step.key}
                  className={`mo-stepper__step ${i <= currentIndex ? 'is-done' : ''} ${
                    i === currentIndex ? 'is-current' : ''
                  }`}
                >
                  <span className="mo-stepper__dot">
                    {i < currentIndex || (i === currentIndex && status === 'Claimed') ? (
                      <Check className="mo-ic mo-ic--xs" aria-hidden="true" />
                    ) : null}
                  </span>
                  <span className="mo-stepper__label">
                    {STEPPER_LABELS[step.key]}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </section>

        {/* ORDER ID */}
        <section className="mo-card mo-idcard">
          <div className="mo-idcard__main">
            <p className="mo-idcard__label">Order ID</p>
            <p className="mo-idcard__value">{getOrderId(order)}</p>
            <p className="mo-idcard__date">
              Placed {formatDateTime(getOrderDate(order))}
            </p>
          </div>
          <button type="button" className="mo-pill-btn" onClick={handleCopyId}>
            {copied ? (
              <Check className="mo-ic mo-ic--sm" aria-hidden="true" />
            ) : (
              <Copy className="mo-ic mo-ic--sm" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </section>

        {showLockNote ? (
          <div className="mo-note mo-note--warning" role="note">
            <Lock className="mo-ic" aria-hidden="true" />
            <span>
              Order is being processed and can’t be cancelled. Contact the supply
              office if you need help.
            </span>
          </div>
        ) : null}

        {/* PICKUP */}
        <section className="mo-card">
          <header className="mo-card__head">
            <MapPin className="mo-ic" aria-hidden="true" />
            <h2>Pickup information</h2>
          </header>
          <div className="mo-pickup">
            <div className="mo-pickup__row">
              <span className="mo-pickup__icon">
                <Building2 className="mo-ic" aria-hidden="true" />
              </span>
              <div>
                <p className="mo-kv__label">Building</p>
                <p className="mo-kv__value">{pickupBuilding}</p>
              </div>
            </div>
            <div className="mo-pickup__row">
              <span className="mo-pickup__icon">
                <DoorOpen className="mo-ic" aria-hidden="true" />
              </span>
              <div>
                <p className="mo-kv__label">Room / Office</p>
                <p className="mo-kv__value">{pickupRoom}</p>
              </div>
            </div>
            <div className="mo-pickup__row">
              <span className="mo-pickup__icon">
                <Clock3 className="mo-ic" aria-hidden="true" />
              </span>
              <div>
                <p className="mo-kv__label">Hours</p>
                <p className="mo-kv__value">Mon – Fri · 8:00 AM – 4:00 PM</p>
              </div>
            </div>
          </div>
          <div className="mo-note">
            <Shield className="mo-ic" aria-hidden="true" />
            <span>
              Present this receipt together with your Student ID at the campus
              merchandise counter.
            </span>
          </div>
        </section>

        {/* ITEMS */}
        <section className="mo-card">
          <header className="mo-card__head">
            <Store className="mo-ic" aria-hidden="true" />
            <h2>SJC Supply Store</h2>
            <span className="mo-card__count">
              {totalItems} item{totalItems === 1 ? '' : 's'}
            </span>
          </header>

          <ul className="mo-lines">
            {items.map((item, i) => {
              const product = products.find((p) => p.id === item.id);
              const qty = Number(item.qty) || 0;
              const price = Number(item.price) || 0;
              return (
                <li key={`${item.id}-${item.size ?? ''}-${i}`}>
                  <Link
                    to={`/products/${encodeURIComponent(item.id)}`}
                    className="mo-line mo-line--lg"
                  >
                    <span className="mo-line__thumb">
                      {product ? (
                        <ProductImage
                          product={product}
                          className="mo-line__img"
                          width={160}
                          height={160}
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
                      <span className="mo-line__unit">
                        {formatPrice(price)} × {qty}
                      </span>
                    </span>
                    <span className="mo-line__side">
                      <span className="mo-line__price">{formatPrice(price * qty)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* PAYMENT */}
        <section className="mo-card">
          <header className="mo-card__head">
            <CreditCard className="mo-ic" aria-hidden="true" />
            <h2>Payment summary</h2>
          </header>
          <dl className="mo-sum">
            <div>
              <dt>Merchandise subtotal ({totalItems})</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
            <div>
              <dt>Pickup fee</dt>
              <dd className="mo-sum__free">FREE</dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{order.paymentMethod || 'Cash on pickup'}</dd>
            </div>
            <div className="mo-sum__total">
              <dt>Order total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
        </section>

        {/* TIMELINE */}
        <section className="mo-card">
          <header className="mo-card__head">
            <Clock3 className="mo-ic" aria-hidden="true" />
            <h2>Order status</h2>
          </header>

          {isCancelled ? (
            <ol className="mo-timeline">
              <li className="mo-timeline__step is-done is-current is-cancelled">
                <span className="mo-timeline__marker">
                  <XCircle className="mo-ic mo-ic--xs" aria-hidden="true" />
                </span>
                <div>
                  <p className="mo-timeline__label">Cancelled</p>
                  <p className="mo-timeline__desc">This order was cancelled.</p>
                </div>
              </li>
              <li className="mo-timeline__step is-done">
                <span className="mo-timeline__marker">
                  <Check className="mo-ic mo-ic--xs" aria-hidden="true" />
                </span>
                <div>
                  <p className="mo-timeline__label">Order placed</p>
                  <p className="mo-timeline__time">
                    {formatDateTime(getOrderDate(order))}
                  </p>
                </div>
              </li>
            </ol>
          ) : (
            <ol className="mo-timeline">
              {[...TIMELINE_STEPS].reverse().map((step) => {
                const i = TIMELINE_STEPS.findIndex((s) => s.key === step.key);
                const isDone = i <= currentIndex;
                const isCurrent = i === currentIndex;
                return (
                  <li
                    key={step.key}
                    className={`mo-timeline__step ${isDone ? 'is-done' : ''} ${
                      isCurrent ? 'is-current' : ''
                    }`}
                  >
                    <span className="mo-timeline__marker">
                      {isDone ? (
                        <Check className="mo-ic mo-ic--xs" aria-hidden="true" />
                      ) : null}
                    </span>
                    <div>
                      <p className="mo-timeline__label">{step.label}</p>
                      <p className="mo-timeline__desc">{step.desc}</p>
                      {isCurrent ? (
                        <p className="mo-timeline__time">
                          {formatDateTime(getOrderDate(order))}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* CUSTOMER */}
        <section className="mo-card">
          <header className="mo-card__head">
            <User className="mo-ic" aria-hidden="true" />
            <h2>Customer information</h2>
            <button
              type="button"
              className="mo-pill-btn mo-pill-btn--end"
              onClick={() => setIsEditOpen(true)}
            >
              <Pencil className="mo-ic mo-ic--sm" aria-hidden="true" />
              Edit
            </button>
          </header>

          <div className="mo-customer">
            <span className="mo-customer__avatar">
              {session.profilePicture ? (
                <img src={session.profilePicture} alt="" />
              ) : (
                <span>{getInitials(session.name)}</span>
              )}
            </span>
            <div className="mo-customer__info">
              <p className="mo-customer__name">{getOrderCustomerName(order)}</p>
              <p className="mo-customer__meta">{session.role}</p>
              <p className="mo-customer__meta">
                ID: {getOrderStudentId(order) || '—'}
              </p>
              <p className="mo-customer__meta mo-customer__meta--wrap">
                {getOrderEmail(order)}
              </p>
            </div>
          </div>

          <ul className="mo-details">
            <li>
              <span className="mo-details__label">
                <GraduationCap className="mo-ic mo-ic--sm" aria-hidden="true" />
                Year level
              </span>
              <span className="mo-details__value">{profile.yearLevel || '—'}</span>
            </li>
            <li>
              <span className="mo-details__label">
                <BookOpen className="mo-ic mo-ic--sm" aria-hidden="true" />
                Course / Strand
              </span>
              <span className="mo-details__value">
                {profile.course ? getCourseLabel(profile.course) : '—'}
              </span>
            </li>
            <li>
              <span className="mo-details__label">
                <Calendar className="mo-ic mo-ic--sm" aria-hidden="true" />
                Date of birth
              </span>
              <span className="mo-details__value">{profile.dateOfBirth || '—'}</span>
            </li>
            <li>
              <span className="mo-details__label">
                <Phone className="mo-ic mo-ic--sm" aria-hidden="true" />
                Contact number
              </span>
              <span className="mo-details__value">{profile.phone || '—'}</span>
            </li>
          </ul>
        </section>

        {/* HELP */}
        <a href="mailto:suppliesjc@gmail.com" className="mo-card mo-help">
          <span className="mo-help__icon">
            <LifeBuoy className="mo-ic" aria-hidden="true" />
          </span>
          <span className="mo-help__copy">
            <strong>Need help with this order?</strong>
            <small>Email the supply office</small>
          </span>
          <Mail className="mo-ic mo-ic--sm" aria-hidden="true" />
          <ChevronRight className="mo-ic mo-ic--sm" aria-hidden="true" />
        </a>
      </main>

      {/* STICKY ACTION BAR */}
      <div className="mo-actionbar">
        <div className="mo-actionbar__total">
          <small>Total</small>
          <strong>{formatPrice(total)}</strong>
        </div>
        {canCancel ? (
          <button
            type="button"
            className="mo-btn mo-btn--danger-ghost"
            onClick={() => setIsCancelOpen(true)}
          >
            <XCircle className="mo-ic" aria-hidden="true" />
            Cancel
          </button>
        ) : null}
        <button
          type="button"
          className="mo-btn mo-btn--primary"
          onClick={handlePrintReceipt}
          disabled={isPrintingReceipt}
        >
          {isPrintingReceipt ? (
            <Loader2 className="mo-ic mo-spin" aria-hidden="true" />
          ) : (
            <Printer className="mo-ic" aria-hidden="true" />
          )}
          {isPrintingReceipt ? 'Generating…' : 'Receipt'}
        </button>
      </div>

      {/* EDIT PROFILE SHEET */}
      <MobileSheet
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        busy={isSaving}
        title="Edit profile"
        subtitle="Update your personal information"
        icon={<Pencil className="mo-ic" aria-hidden="true" />}
        footer={
          <>
            <button
              type="button"
              className="mo-btn mo-btn--ghost"
              onClick={() => setIsEditOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="mo-btn mo-btn--primary mo-btn--grow"
              onClick={handleSaveProfile}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mo-ic mo-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </>
        }
      >
        <div className="mo-note">
          <Lock className="mo-ic" aria-hidden="true" />
          <span>
            Full name, Student ID and email are locked. Contact support to change
            them.
          </span>
        </div>

        <div className="mo-field">
          <label htmlFor="m-edit-phone">Phone number</label>
          <input
            id="m-edit-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            placeholder="09XX XXX XXXX"
            disabled={isSaving}
          />
        </div>

        <div className="mo-field">
          <label htmlFor="m-edit-course">Course / Strand</label>
          <select
            id="m-edit-course"
            value={editCourse}
            onChange={(e) => setEditCourse(e.target.value)}
            disabled={isSaving}
          >
            <option value="">Select course / strand</option>
            {COURSE_OPTIONS.map((course) => (
              <option key={course.value} value={course.value}>
                {course.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mo-field">
          <label htmlFor="m-edit-year">Year level</label>
          <select
            id="m-edit-year"
            value={editYearLevel}
            onChange={(e) => setEditYearLevel(e.target.value)}
            disabled={isSaving}
          >
            <option value="">Select year level</option>
            {YEAR_LEVELS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div className="mo-field">
          <label htmlFor="m-edit-dob">Date of birth</label>
          <input
            id="m-edit-dob"
            type="date"
            autoComplete="bday"
            value={editDateOfBirth}
            onChange={(e) => setEditDateOfBirth(e.target.value)}
            disabled={isSaving}
          />
        </div>
      </MobileSheet>

      {/* CANCEL ORDER SHEET */}
      <MobileSheet
        open={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        busy={isCancelling}
        tone="danger"
        title="Cancel this order?"
        subtitle={`Order ${getOrderId(order)}`}
        icon={<AlertTriangle className="mo-ic" aria-hidden="true" />}
        footer={
          <>
            <button
              type="button"
              className="mo-btn mo-btn--ghost mo-btn--grow"
              onClick={() => setIsCancelOpen(false)}
              disabled={isCancelling}
            >
              Keep order
            </button>
            <button
              type="button"
              className="mo-btn mo-btn--danger mo-btn--grow"
              onClick={handleCancelOrder}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <>
                  <Loader2 className="mo-ic mo-spin" aria-hidden="true" />
                  Cancelling…
                </>
              ) : (
                <>
                  <XCircle className="mo-ic" aria-hidden="true" />
                  Yes, cancel
                </>
              )}
            </button>
          </>
        }
      >
        <div className="mo-note mo-note--danger" role="alert">
          <AlertTriangle className="mo-ic" aria-hidden="true" />
          <span>
            This can’t be undone. You’ll need to place a new order if you change
            your mind.
          </span>
        </div>

        <p className="mo-field__title">Reason (optional)</p>
        <div className="mo-reasons" role="group" aria-label="Quick reasons">
          {CANCEL_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              className={`mo-reason ${cancelReason === reason ? 'is-active' : ''}`}
              aria-pressed={cancelReason === reason}
              onClick={() => setCancelReason(cancelReason === reason ? '' : reason)}
              disabled={isCancelling}
            >
              {reason}
            </button>
          ))}
        </div>

        <div className="mo-field">
          <label htmlFor="m-cancel-reason" className="mo-sr-only">
            Cancellation reason
          </label>
          <textarea
            id="m-cancel-reason"
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Tell us more (optional)…"
            disabled={isCancelling}
          />
        </div>
      </MobileSheet>
    </div>
  );
}