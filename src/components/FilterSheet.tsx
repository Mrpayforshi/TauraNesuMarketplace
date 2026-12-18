'use client';

import { useEffect, useState, type ReactNode } from 'react';
import styles from './FilterSheet.module.css';

/**
 * Wraps the browse page's filter sidebar.
 *
 * Desktop: renders the sidebar exactly as before (the wrapper is display: contents).
 * Phone:   the sidebar becomes a bottom sheet, opened from a sticky "Filters" bar.
 *
 * The sidebar markup itself stays server-rendered; this only controls where it
 * lives and when it's visible.
 */
export default function FilterSheet({
  children,
  activeCount,
  total,
}: {
  children: ReactNode;
  activeCount: number;
  total: number;
}) {
  const [open, setOpen] = useState(false);

  // Any navigation (Apply, Clear all, a chip, a link) closes the sheet.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener('tn:nav-start', close);
    return () => window.removeEventListener('tn:nav-start', close);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      {/* Phone only: sticky bar under the top bar */}
      <div className={styles.bar}>
        <button
          type="button"
          className={styles.filterBtn}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 6h16" />
            <path d="M7 12h10" />
            <path d="M10 18h4" />
          </svg>
          Filters
          {activeCount > 0 && <span className={styles.count}>{activeCount}</span>}
        </button>
        <span className={styles.total}>
          {total.toLocaleString()} car{total !== 1 ? 's' : ''}
        </span>
      </div>

      <div className={styles.backdrop} data-open={open} onClick={() => setOpen(false)} />

      <div className={styles.host} data-open={open}>
        <div className={styles.head}>
          <span className={styles.headTitle}>Filters</span>
          <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close filters">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </>
  );
}
