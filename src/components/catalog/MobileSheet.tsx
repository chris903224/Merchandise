// src/components/catalog/MobileSheet.tsx
// Native-feeling bottom sheet: drag-handle to dismiss, Esc to close,
// scroll lock, safe-area padding, focus restore.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  tone?: 'default' | 'danger';
  /** While true the sheet cannot be dismissed (saving / cancelling). */
  busy?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

const DISMISS_DISTANCE = 96;
const EXIT_MS = 180;

export default function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  icon,
  tone = 'default',
  busy = false,
  children,
  footer,
}: MobileSheetProps) {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const startY = useRef<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const requestClose = useCallback(() => {
    if (busy || isClosing) return;
    setIsClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setIsClosing(false);
      setDragY(0);
      onClose();
    }, EXIT_MS);
  }, [busy, isClosing, onClose]);

  /* Lock scroll, restore focus, Escape to close */
  useEffect(() => {
    if (!open) return;

    lastFocused.current = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    document.addEventListener('keydown', onKey);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(closeTimer.current);
      lastFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, requestClose]);

  if (!open) return null;

  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (busy) return;
    startY.current = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (startY.current === null) return;
    setDragY(Math.max(0, e.clientY - startY.current));
  };

  const onHandleUp = () => {
    if (startY.current === null) return;
    startY.current = null;
    setIsDragging(false);
    if (dragY > DISMISS_DISTANCE) requestClose();
    else setDragY(0);
  };

  const sheetStyle = isClosing
    ? undefined
    : dragY > 0
    ? { transform: `translateY(${dragY}px)` }
    : undefined;

  return createPortal(
    <div
      className={`mo-sheet-root ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="mo-sheet-scrim"
        style={{ opacity: dragY > 0 ? Math.max(0.15, 1 - dragY / 320) : undefined }}
        onClick={requestClose}
      />
      <div
        ref={sheetRef}
        tabIndex={-1}
        className={`mo-sheet mo-sheet--${tone} ${isDragging ? 'is-dragging' : ''}`}
        style={sheetStyle}
      >
        <div
          className="mo-sheet__grab"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          aria-hidden="true"
        >
          <span className="mo-sheet__grab-bar" />
        </div>

        <header className="mo-sheet__head">
          {icon ? <span className="mo-sheet__icon">{icon}</span> : null}
          <div className="mo-sheet__titles">
            <h2 className="mo-sheet__title">{title}</h2>
            {subtitle ? <p className="mo-sheet__subtitle">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="mo-icon-btn"
            onClick={requestClose}
            disabled={busy}
            aria-label="Close"
          >
            <X className="mo-ic" aria-hidden="true" />
          </button>
        </header>

        <div className="mo-sheet__body">{children}</div>

        {footer ? <footer className="mo-sheet__foot">{footer}</footer> : null}
      </div>
    </div>,
    document.body
  );
}