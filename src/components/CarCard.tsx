'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PhotoStrip, { PhotoStripHandle } from '@/components/PhotoStrip';
import PhotoViewer from '@/components/PhotoViewer';
import viewerStyles from '@/components/PhotoViewer.module.css';
import { photosOf } from '@/lib/photos';
import styles from './CarCard.module.css';

export interface CarCardData {
  slug: string;
  make: string;
  model: string;
  year: number;
  price_usd: number | null;
  mileage_km: number | null;
  fuel_type: string | null;
  transmission: string | null;
  trade_in_available: boolean | null;
  primary_image_url: string | null;
  listing_images?: { image_url: string; display_order: number }[] | null;
}

const icon = (paths: React.ReactNode) => (
  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const ICONS = {
  year: icon(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M7 14h.01M12 14h.01M17 14h.01M7 17.500h.01M12 17.500h.01" /></>),
  mileage: icon(<path d="M3 18a9 9 0 1 1 18 0M12 17l4-5M3.500 18H6M18 18h2.500M5.800 11.800l1.700 1M12 9v2" />),
  fuel: icon(<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6.500 7h5v4h-5zM14 9h2a2 2 0 0 1 2 2v5a1.500 1.500 0 0 0 3 0V8l-3-3" />),
  gear: icon(<><path d="M5 6v12M12 6v12M19 6v6H5" /><circle cx="5" cy="4.500" r="1.500" /><circle cx="12" cy="4.500" r="1.500" /><circle cx="19" cy="4.500" r="1.500" /><circle cx="5" cy="19.500" r="1.500" /><circle cx="12" cy="19.500" r="1.500" /></>),
};

const capitalise = (s: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null);

/** The one car card used on the browse page, homepage and car page. */
export default function CarCard({ car, city }: { car: CarCardData; city?: string | null }) {
  const router = useRouter();
  const strip = useRef<PhotoStripHandle>(null);
  const [index, setIndex] = useState(0);
  const [openAt, setOpenAt] = useState<number | null>(null);

  const photos = photosOf(car);
  const name = `${car.make} ${car.model}`;
  const href = `/listings/${car.slug}`;
  const price = car.price_usd != null ? `US$${car.price_usd.toLocaleString('en-US')}` : null;

  const specs = [
    { icon: ICONS.year, label: 'Year', value: car.year },
    { icon: ICONS.mileage, label: 'Mileage', value: car.mileage_km != null ? `${car.mileage_km.toLocaleString('en-US')} km` : null },
    { icon: ICONS.fuel, label: 'Fuel', value: capitalise(car.fuel_type) },
    { icon: ICONS.gear, label: 'Transmission', value: capitalise(car.transmission) },
  ];

  function closeViewer(at: number) {
    setOpenAt(null);
    setIndex(at);
    strip.current?.goTo(at, false);
  }

  return (
    <article className={styles.card}>
      <Link href={href} className={styles.cardBrand} aria-label={`View ${name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/tauranesu-logo.svg" alt="TauraNesu" />
      </Link>

      <div className={styles.cardImgWrap}>
        {car.trade_in_available && <span className={styles.tradeBadge}>Trade-in OK</span>}
        {photos.length > 0 ? (
          <PhotoStrip ref={strip} images={photos} alt={name} onIndex={setIndex} onOpen={setOpenAt} />
        ) : (
          <Link href={href} className={styles.cardImgPlaceholder}>Photo coming soon</Link>
        )}
        {photos.length > 1 && (
          <>
            <span className={styles.count}>{index + 1}/{photos.length}</span>
            <span className={styles.dots} aria-hidden="true">
              {photos.map((src, i) => <i key={src} className={i === index ? styles.dotOn : undefined} />)}
            </span>
            {index > 0 && (
              <button type="button" className={`${styles.arrow} ${styles.prev}`} onClick={() => strip.current?.goTo(index - 1)} aria-label="Previous photo">‹</button>
            )}
            {index < photos.length - 1 && (
              <button type="button" className={`${styles.arrow} ${styles.next}`} onClick={() => strip.current?.goTo(index + 1)} aria-label="Next photo">›</button>
            )}
          </>
        )}
      </div>

      <Link href={href} className={styles.cardBody}>
        <div className={styles.cardHead}>
          <div className={styles.cardName}>
            <p className={styles.cardTitle}>{name}</p>
            {city && (
              <p className={styles.cardPlace}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M12 2a8 8 0 0 0-8 8c0 5.500 8 12 8 12s8-6.500 8-12a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                </svg>
                {city}, Zimbabwe
              </p>
            )}
          </div>
          {price && <p className={styles.cardPrice}>{price}</p>}
        </div>
        <ul className={styles.specs}>
          {specs.map(spec => (
            <li key={spec.label} className={styles.spec}>
              {spec.icon}
              <strong>{spec.value ?? '—'}</strong>
              <small>{spec.label}</small>
            </li>
          ))}
        </ul>
      </Link>

      {openAt !== null && (
        <PhotoViewer
          images={photos}
          start={openAt}
          alt={name}
          title={name}
          subtitle={price ?? undefined}
          onClose={closeViewer}
          action={
            <button type="button" className={viewerStyles.button} onClick={() => router.replace(href)}>
              View car
            </button>
          }
        />
      )}
    </article>
  );
}
