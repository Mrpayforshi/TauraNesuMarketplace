'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import EnquireButton from '@/components/EnquireButton';
import styles from './StickyEnquire.module.css';

/**
 * Phones only: price and "Enquire on WhatsApp" pinned to the bottom of a car page.
 * Rendered into <body> so the screen slide animation can't drag it around.
 */
export default function StickyEnquire({
  listingId, slug, price,
}: {
  listingId: string;
  slug: string;
  price: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <div className={styles.bar}>
      <span className={styles.price}>{price}</span>
      <div className={styles.action}>
        <EnquireButton listingId={listingId} slug={slug} className={styles.button} />
      </div>
    </div>,
    document.body,
  );
}
