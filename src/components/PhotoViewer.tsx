'use client';

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './PhotoViewer.module.css';

interface Props {
  images: string[];
  start: number;
  alt: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Called with the photo that was on screen, so the page can stay on it. */
  onClose: (index: number) => void;
}

const MAX_ZOOM = 4;

/**
 * Full-screen photos: swipe across, pinch or double-tap to zoom, swipe down (or
 * press Back) to close.
 */
export default function PhotoViewer({ images, start, alt, title, subtitle, action, onClose }: Props) {
  const [index, setIndex] = useState(start);
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const indexRef = useRef(start);
  const view = useRef({ s: 1, x: 0, y: 0 });
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const count = images.length;

  const photo = () => strip.current?.children[indexRef.current]?.firstElementChild as HTMLElement | undefined;

  const applyZoom = () => {
    const el = photo();
    const { s, x, y } = view.current;
    if (el) el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  };

  const place = useCallback((animate: boolean, dx = 0, dy = 0) => {
    const el = strip.current;
    if (!el) return;
    el.style.transition = animate ? 'transform 0.25s ease-out' : 'none';
    el.style.transform = `translate(calc(${-indexRef.current * 100}% + ${dx}px), ${dy}px)`;
    if (root.current) root.current.style.backgroundColor = `rgba(0,0,0,${1 - Math.min(0.6, dy / 500)})`;
  }, []);

  const go = useCallback((next: number) => {
    if (next >= 0 && next < count && next !== indexRef.current) {
      view.current = { s: 1, x: 0, y: 0 };
      applyZoom();
      indexRef.current = next;
      setIndex(next);
    }
    place(true);
  }, [count, place]);

  const close = useCallback(() => {
    if (window.history.state?.photoViewer) window.history.back();
    else closeRef.current(indexRef.current);
  }, []);

  // Stop the page behind scrolling, and make the phone's Back button close this.
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!window.history.state?.photoViewer) window.history.pushState({ photoViewer: true }, '');
    const onPop = () => closeRef.current(indexRef.current);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(indexRef.current + 1);
      if (e.key === 'ArrowLeft') go(indexRef.current - 1);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    place(false);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
    };
  }, [close, go, place]);

  // Touch and mouse gestures.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const points = new Map<number, { x: number; y: number }>();
    let drag: { x: number; y: number; vx: number; vy: number; t: number; axis: 'x' | 'y' | null; dx: number; dy: number } | null = null;
    let pinch: { distance: number; s: number } | null = null;
    let lastTap = 0;

    const distance = () => {
      const [a, b] = Array.from(points.values());
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('[data-ui]')) return;
      el.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 2) {
        pinch = { distance: distance(), s: view.current.s };
        drag = null;
        place(false);
      } else {
        drag = { x: e.clientX, y: e.clientY, vx: view.current.x, vy: view.current.y, t: Date.now(), axis: null, dx: 0, dy: 0 };
      }
    };

    const move = (e: PointerEvent) => {
      if (!points.has(e.pointerId)) return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) {
        if (points.size === 2) {
          const s = Math.min(MAX_ZOOM, Math.max(1, (pinch.s * distance()) / pinch.distance));
          view.current = s === 1 ? { s, x: 0, y: 0 } : { ...view.current, s };
          applyZoom();
        }
        return;
      }
      if (!drag) return;
      drag.dx = e.clientX - drag.x;
      drag.dy = e.clientY - drag.y;
      if (view.current.s > 1) {
        const maxX = (el.clientWidth * (view.current.s - 1)) / 2;
        const maxY = (el.clientHeight * (view.current.s - 1)) / 2;
        view.current.x = Math.max(-maxX, Math.min(maxX, drag.vx + drag.dx));
        view.current.y = Math.max(-maxY, Math.min(maxY, drag.vy + drag.dy));
        applyZoom();
        return;
      }
      if (!drag.axis && Math.hypot(drag.dx, drag.dy) > 8) {
        drag.axis = Math.abs(drag.dx) > Math.abs(drag.dy) ? 'x' : 'y';
      }
      if (drag.axis === 'x') {
        const i = indexRef.current;
        const atEdge = (i === 0 && drag.dx > 0) || (i === count - 1 && drag.dx < 0);
        place(false, atEdge ? drag.dx / 3 : drag.dx);
      }
      if (drag.axis === 'y') place(false, 0, Math.max(0, drag.dy));
    };

    const up = (e: PointerEvent) => {
      if (!points.delete(e.pointerId)) return;
      if (pinch) {
        if (points.size === 0) pinch = null;
        return;
      }
      if (!drag) return;
      const { dx, dy, axis, t } = drag;
      const quick = Date.now() - t < 250;
      drag = null;
      if (Math.hypot(dx, dy) < 8) {
        if (Date.now() - lastTap < 300) {
          view.current = { s: view.current.s > 1 ? 1 : 2.2, x: 0, y: 0 };
          applyZoom();
          lastTap = 0;
        } else {
          lastTap = Date.now();
        }
        return;
      }
      if (view.current.s > 1) return;
      if (axis === 'y' && (dy > 110 || (quick && dy > 40))) { close(); return; }
      if (axis === 'x' && (Math.abs(dx) > el.clientWidth * 0.25 || (quick && Math.abs(dx) > 30))) {
        go(indexRef.current + (dx < 0 ? 1 : -1));
        return;
      }
      place(true);
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [close, go, place, count]);

  return createPortal(
    <div ref={root} className={styles.viewer} role="dialog" aria-modal="true" aria-label={`Photos of ${alt}`}>
      <div ref={strip} className={styles.strip}>
        {images.map((src, i) => (
          <div key={src} className={styles.slide}>
            {Math.abs(i - index) <= 2 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={`${alt}, photo ${i + 1}`} draggable={false} />
            )}
          </div>
        ))}
      </div>

      <div className={styles.top} data-ui>
        <span>{index + 1} / {count}</span>
        <button type="button" className={styles.close} onClick={close} aria-label="Close photos">×</button>
      </div>

      {index > 0 && (
        <button type="button" data-ui className={`${styles.arrow} ${styles.prev}`} onClick={() => go(index - 1)} aria-label="Previous photo">‹</button>
      )}
      {index < count - 1 && (
        <button type="button" data-ui className={`${styles.arrow} ${styles.next}`} onClick={() => go(index + 1)} aria-label="Next photo">›</button>
      )}

      <div className={styles.bottom} data-ui>
        <div>
          <p className={styles.title}>{title}</p>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {action && <div className={styles.action}>{action}</div>}
      </div>
    </div>,
    document.body,
  );
}
