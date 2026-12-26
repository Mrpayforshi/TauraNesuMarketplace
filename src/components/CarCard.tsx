import Link from 'next/link';
import styles from './CarCard.module.css';

export interface CarCardData {
  slug: string;
  make: string;
  model: string;
  year: number;
  price_usd: number | null;
  body_type: string | null;
  mileage_km: number | null;
  fuel_type: string | null;
  transmission: string | null;
  trade_in_available: boolean | null;
  primary_image_url: string | null;
}

/** The one car card used on the browse page, homepage and car page. */
export default function CarCard({ car, city }: { car: CarCardData; city?: string | null }) {
  return (
    <Link href={`/listings/${car.slug}`} className={styles.card}>
    <div className={styles.cardBrand}>
      <img src="/brand/tauranesu-logo.svg" alt="TauraNesu" />
    </div>
    <div className={styles.cardImgWrap}>
      {car.body_type && <span className={styles.cardBadge}>{car.body_type}</span>}
      {car.trade_in_available && <span className={styles.tradeBadge}>Trade-in OK</span>}
      {car.primary_image_url ? (
        <img src={car.primary_image_url} alt={`${car.make} ${car.model}`} className={styles.cardImg} />
      ) : (
        <div className={styles.cardImgPlaceholder}>Photo coming soon</div>
      )}
    </div>
    <div className={styles.cardBody}>
      <div className={styles.cardHead}>
        <div className={styles.cardName}>
          <p className={styles.cardTitle}>{car.make} {car.model}</p>
          {city && (
            <p className={styles.cardPlace}>
              <img src="/icons/specs/pin.png" alt="" />
              {city}
            </p>
          )}
        </div>
        <p className={styles.cardPrice}>
          <span>USD</span>
          {car.price_usd?.toLocaleString()}
        </p>
      </div>
      <ul className={styles.specs}>
        {[
          { icon: 'calendar', label: 'Year', value: car.year },
          { icon: 'speed', label: 'Mileage', value: car.mileage_km != null ? `${car.mileage_km.toLocaleString()} km` : null },
          { icon: 'fuel', label: 'Fuel', value: car.fuel_type },
          { icon: 'gear', label: 'Gearbox', value: car.transmission },
        ].map(spec => (
          <li key={spec.label} className={styles.spec}>
            <img src={`/icons/specs/${spec.icon}.png`} alt={spec.label} />
            <span>{spec.value ?? '—'}</span>
          </li>
        ))}
      </ul>
      <span className={styles.cardCta}>
        View full listing
        <img src="/icons/specs/arrow.png" alt="" />
      </span>
    </div>
  </Link>
  );
}
