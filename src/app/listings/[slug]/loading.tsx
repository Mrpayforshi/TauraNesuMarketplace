import Navbar from '@/components/Navbar';
import styles from './listing.module.css';

/**
 * Shown instantly when a car card is tapped, while the listing loads.
 * Mirrors the real page: gallery, specs, then the price card.
 */
export default function ListingLoading() {
  return (
    <>
      <Navbar />
      <main className={styles.root} aria-busy="true" aria-label="Loading car details">
        <div className={styles.container}>
          <div className={styles.layout}>
            <div>
              <div className={styles.mainImgWrap}>
                <div className="sk" style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
              </div>

              <div className={styles.specsCard} style={{ marginTop: 16 }}>
                <div className="sk" style={{ height: 14, width: 120, marginBottom: 20 }} />
                {[0, 1, 2, 3, 4].map(i => (
                  <div key={i} className="sk" style={{ height: 14, width: `${85 - i * 8}%`, marginBottom: 14 }} />
                ))}
              </div>
            </div>

            <div>
              <div className={styles.priceCard}>
                <div className="sk" style={{ height: 22, width: '65%' }} />
                <div className="sk" style={{ height: 13, width: '45%', marginTop: 10 }} />
                <div className="sk" style={{ height: 32, width: '40%', marginTop: 20 }} />
                <div className="sk" style={{ height: 48, marginTop: 24, borderRadius: 10 }} />
                <div className="sk" style={{ height: 44, marginTop: 10, borderRadius: 10 }} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
