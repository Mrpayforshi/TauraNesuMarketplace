// Repo path: src/components/TrickDots.tsx

import styles from './TrickDots.module.css';

type Props = { size?: 'sm' | 'md' | 'lg'; label?: string };

/** The site's loading animation. `sm` sits inside buttons, the others stand alone. */
export default function TrickDots({ size = 'md', label = 'Loading' }: Props) {
  return (
    <span role="status" aria-label={label}>
      <svg viewBox="-34 -40 68 66" className={`${styles.dots} ${styles[size]}`} aria-hidden="true">
        <circle r="7" className={`${styles.dot} ${styles.a}`} />
        <circle r="7" className={`${styles.dot} ${styles.b}`} />
        <circle r="7" className={`${styles.dot} ${styles.c}`} />
      </svg>
    </span>
  );
}

/** Centred in the space a page or panel will fill. */
export function TrickDotsScreen({ label }: { label?: string }) {
  return (
    <div className={styles.screen}>
      <TrickDots size="lg" label={label} />
    </div>
  );
}

/** Floats over the current screen while a slow navigation is on its way. */
export function TrickDotsOverlay() {
  return (
    <div className={styles.overlay}>
      <div className={styles.badge}>
        <TrickDots size="md" />
      </div>
    </div>
  );
}
