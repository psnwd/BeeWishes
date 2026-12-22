import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import { EASE_OUT, springPanel } from '../lib/motion';
import { useEscape, useScrollLock } from '../lib/hooks';
import { XIcon } from './Icons';

/* ------------------------------- Overlay shell ------------------------------- */

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  variant?: 'center' | 'right' | 'bottom';
  labelledBy?: string;
  className?: string;
  overlayClassName?: string;
  closeOnBackdrop?: boolean;
}

export function Overlay({
  open,
  onClose,
  children,
  variant = 'center',
  labelledBy,
  className = '',
  overlayClassName = '',
  closeOnBackdrop = true,
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();
  useEscape(open, onClose);
  useScrollLock(open);

  // Shared motion tokens: springs settle the panel in, a soft ease carries it out.
  const panelTransition = reduceMotion ? { duration: 0 } : springPanel;
  const panelExit = (exit: TargetAndTransition): TargetAndTransition => ({
    ...exit,
    transition: reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
  });

  // Keep keyboard focus inside the dialog while it is open.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    const timer = window.setTimeout(() => {
      const auto = panel.querySelector<HTMLElement>('[data-autofocus="true"]');
      if (auto) auto.focus({ preventScroll: true });
      else panel.focus({ preventScroll: true });
    }, 80);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      panel.removeEventListener('keydown', onKey);
      if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (typeof document === 'undefined') return null;

  const content =
    variant === 'right' ? (
      <div className={`overlay overlay--side ${overlayClassName}`} onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose()}>
        <motion.div
          ref={panelRef}
          className={`panel panel--right ${className}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          tabIndex={-1}
          initial={reduceMotion ? false : { x: '104%', opacity: 0.65 }}
          animate={{ x: 0, opacity: 1 }}
          exit={panelExit({ x: '104%', opacity: 0.65 })}
          transition={panelTransition}
        >
          {children}
        </motion.div>
      </div>
    ) : variant === 'bottom' ? (
      <div className={`overlay overlay--sheet ${overlayClassName}`} onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose()}>
        <motion.div
          ref={panelRef}
          className={`panel panel--bottom ${className}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          tabIndex={-1}
          initial={reduceMotion ? false : { y: '104%' }}
          animate={{ y: 0 }}
          exit={panelExit({ y: '104%' })}
          transition={panelTransition}
        >
          {children}
        </motion.div>
      </div>
    ) : (
      <div className={`overlay overlay--center ${overlayClassName}`} onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose()}>
        <motion.div
          ref={panelRef}
          className={`panel panel--center ${className}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          tabIndex={-1}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={panelExit({ opacity: 0, scale: 0.96, y: 10 })}
          transition={panelTransition}
        >
          {children}
        </motion.div>
      </div>
    );

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="overlay-root"
          className="overlay-root"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: reduceMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_OUT } }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }}
        >
          {content}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* --------------------------------- Panel chrome --------------------------------- */

export function PanelHeader({
  title,
  subtitle,
  onClose,
  titleId,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  titleId?: string;
}) {
  return (
    <header className="panel-head">
      <div>
        <h2 className="panel-title" id={titleId}>
          {title}
        </h2>
        {subtitle && <p className="panel-sub">{subtitle}</p>}
      </div>
      <button type="button" className="icon-btn icon-btn--glass" onClick={onClose} aria-label="Close">
        <XIcon size={18} />
      </button>
    </header>
  );
}

export { useToast } from './Toast';

/* ---------------------------------- Focus ref ---------------------------------- */

export type { RefObject };
