'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import styles from './PhotoStrip.module.css';

export interface PhotoStripHandle {
  goTo: (index: number, smooth?: boolean) => void;
}

interface Props {
  images: string[];
  alt: string;
  onIndex: (index: number) => void;
  onOpen: (index: number) => void;
}

/**
 * Swipeable photos that show each picture whole. The browser does the swiping
 * (scroll snap), so the photo follows the finger. Only the photo in view and the
 * two after it are downloaded.
 */
const PhotoStrip = forwardRef<PhotoStripHandle, Props>(function PhotoStrip(
  { images, alt, onIndex, onOpen }, ref,
) {
  const track = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(0);

  useImperativeHandle(ref, () => ({
    goTo(index, smooth = true) {
      const el = track.current;
      if (!el) return;
      setReached(r => Math.max(r, index));
      el.scrollTo({ left: index * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    },
  }), []);

  function handleScroll() {
    const el = track.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setReached(r => Math.max(r, index));
    onIndex(index);
  }

  return (
    <div ref={track} className={styles.track} onScroll={handleScroll}>
      {images.map((src, i) => (
        <button
          key={src}
          type="button"
          className={styles.slide}
          onClick={() => onOpen(i)}
          aria-label={`Open photo ${i + 1} of ${images.length}, ${alt}`}
        >
          {/* The first photo loads alone; neighbours follow once someone swipes. */}
          {i <= (reached === 0 ? 1 : reached + 2) && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" aria-hidden="true" className={styles.fill} loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`${alt}, photo ${i + 1}`} className={styles.photo} loading="lazy" />
            </>
          )}
        </button>
      ))}
    </div>
  );
});

export default PhotoStrip;
