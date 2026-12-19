import Link from 'next/link';
import type { MakeTile } from '@/lib/catalogue';
import styles from './ManufacturerGrid.module.css';

/**
 * "Browse by manufacturer" — every make in the catalogue plus any make that has
 * stock, as text tiles linking to the existing /listings?make= filter.
 * Makes with cars in stock show their count; the A–Z strip jumps to a letter.
 */
export default function ManufacturerGrid({ makes }: { makes: MakeTile[] }) {
  if (makes.length === 0) return null;

  const letters = Array.from(new Set(makes.map(m => m.name[0].toUpperCase()))).sort();

  return (
    <section className={styles.section} aria-labelledby="makes-heading">
      <div className={styles.container}>
        <h2 id="makes-heading" className={styles.heading}>BROWSE BY MANUFACTURER</h2>

        <nav className={styles.az} aria-label="Jump to letter">
          {letters.map(l => (
            <a key={l} href={`#make-${l}`} className={styles.azLink}>{l}</a>
          ))}
        </nav>

        <div className={styles.grid}>
          {makes.map((m, i) => {
            const letter = m.name[0].toUpperCase();
            const firstOfLetter = i === 0 || makes[i - 1].name[0].toUpperCase() !== letter;
            return (
              <Link
                key={m.name}
                id={firstOfLetter ? `make-${letter}` : undefined}
                href={`/listings?make=${encodeURIComponent(m.name)}`}
                className={`${styles.tile} ${m.count === 0 ? styles.tileEmpty : ''}`}
              >
                <span className={styles.name}>{m.name}</span>
                <span className={styles.count}>
                  {m.count > 0 ? `${m.count} in stock` : 'Browse'}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
