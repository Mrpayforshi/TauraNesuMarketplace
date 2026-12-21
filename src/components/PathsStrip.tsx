import Link from 'next/link';
import { IconKey, IconBanknote, IconStorefront, IconArrowRight } from '@/components/icons';
import styles from './PathsStrip.module.css';

/**
 * "One marketplace. Three ways in." — compact version.
 * A single slim bar: icon, title, one-line description and an arrow per path.
 * Sell stays the highlighted path (yellow rule on top).
 */
const PATHS = [
  {
    key: 'buy',
    title: 'Buy a car',
    desc: 'Compare stock from verified dealers.',
    href: '/listings',
    Icon: IconKey,
    primary: false,
  },
  {
    key: 'sell',
    title: 'Sell your car',
    desc: 'Dealers review your car and send offers.',
    href: '/sell',
    Icon: IconBanknote,
    primary: true,
  },
  {
    key: 'dealer',
    title: 'List as a dealer',
    desc: 'List your stock free and get seller leads.',
    href: '/login?portal=dealer',
    Icon: IconStorefront,
    primary: false,
  },
];

export default function PathsStrip() {
  return (
    <section className={styles.section} aria-labelledby="paths-heading">
      <div className={styles.container}>
        <h2 id="paths-heading" className={styles.title}>One marketplace. Three ways in.</h2>
        <div className={styles.grid}>
          {PATHS.map(({ key, title, desc, href, Icon, primary }) => (
            <Link
              key={key}
              href={href}
              className={`${styles.path} ${primary ? styles.pathPrimary : ''}`}
            >
              <Icon size={24} className={styles.icon} />
              <span className={styles.text}>
                <span className={styles.name}>{title}</span>
                <span className={styles.desc}>{desc}</span>
              </span>
              <IconArrowRight size={16} className={styles.arrow} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
