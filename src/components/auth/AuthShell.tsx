// Repo path: src/components/auth/AuthShell.tsx

import Link from 'next/link';
import styles from './auth.module.css';

type Props = {
  title: string;
  /** The card holding the form. */
  children: React.ReactNode;
  /** The smaller box under the card (other ways in). */
  below?: React.ReactNode;
  /** True once the password line has started curling: everything else fades. */
  won?: boolean;
  /** Set to wash the screen yellow before leaving the page. */
  welcome?: string | null;
};

export default function AuthShell({ title, children, below, won, welcome }: Props) {
  return (
    <main className={`${styles.root} ${won ? styles.won : ''}`}>
      <div className={styles.column}>
        <header className={`${styles.header} ${styles.fade}`}>
          <Link href="/" aria-label="TauraNesu home">
            <img src="/brand/tauranesu-logo.svg" alt="TauraNesu" className={styles.logo} />
          </Link>
          <h1 className={styles.title}>{title}</h1>
        </header>

        <div className={styles.card}>{children}</div>

        {below && <div className={`${styles.below} ${styles.fade}`}>{below}</div>}

        <footer className={`${styles.footer} ${styles.fade}`}>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/listings">Browse cars</Link>
        </footer>
      </div>

      {welcome && (
        <div className={styles.welcome} role="status">
          <img src="/brand/tauranesu-icon.svg" alt="" className={styles.welcomeIcon} />
          <p>{welcome}</p>
        </div>
      )}
    </main>
  );
}
