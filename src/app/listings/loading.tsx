import Navbar from '@/components/Navbar';
import card from '@/components/CarCard.module.css';
import styles from './listings.module.css';

/**
 * Shown instantly while the Browse page loads, so tapping Browse responds
 * immediately instead of freezing on the previous screen.
 */
export default function ListingsLoading() {
  return (
    <>
      <Navbar />
      <main className={styles.root} aria-busy="true" aria-label="Loading cars">
        <div className={styles.topBar}>
          <div className={styles.container}>
            <div className="sk" style={{ height: 26, width: 150 }} />
            <div className="sk" style={{ height: 14, width: 110, marginTop: 8 }} />
          </div>
        </div>

        <div className={styles.container}>
          <div className={styles.layout}>
            {/* Desktop sidebar placeholder */}
            <aside className="sk-desktop-only">
              <div className={styles.sidebarCard}>
                {[0, 1, 2, 3].map(i => (
                  <div key={i} style={{ marginBottom: 22 }}>
                    <div className="sk" style={{ height: 12, width: 70, marginBottom: 10 }} />
                    <div className="sk" style={{ height: 36 }} />
                  </div>
                ))}
              </div>
            </aside>

            <section className={styles.results}>
              {/* Phone: stands in for the sticky Filters bar */}
              <div className="sk-mobile-only sk" style={{ height: 40, width: 120, borderRadius: 999, marginBottom: 16 }} />

              <div className={styles.grid}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className={card.card} style={{ pointerEvents: 'none' }}>
                    <div className={card.cardImgWrap}>
                      <div className="sk" style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
                    </div>
                    <div className={card.cardBody}>
                      <div className="sk" style={{ height: 16, width: '75%' }} />
                      <div className="sk" style={{ height: 12, width: '55%', marginTop: 6 }} />
                      <div className="sk" style={{ height: 18, width: '40%', marginTop: 10 }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
