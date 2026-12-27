// Repo path: src/components/SuccessTick.tsx

import styles from './SuccessTick.module.css';

/** Full-screen green tick, shown while the next screen loads behind it. */
export default function SuccessTick({ message }: { message: string }) {
  return (
    <div className={styles.overlay} role="status">
      <svg viewBox="0 0 64 64" className={styles.icon} aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="#059669" />
        <path
          d="M17 33l11 11 20-22" pathLength={1} className={styles.mark}
          fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
      <p>{message}</p>
    </div>
  );
}
