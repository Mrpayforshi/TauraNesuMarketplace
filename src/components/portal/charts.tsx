import styles from './portal.module.css';

export function Bars({ data, highlight }: { data: { label: string; value: number }[]; highlight?: number }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className={styles.bars}>
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className={styles.barCol}>
          <div className={styles.barTrack}>
            <div className={`${styles.barFill} ${i === highlight ? styles.barNow : ''}`} style={{ height: `${(d.value / max) * 100}%` }}>
              {d.value || ''}
            </div>
          </div>
          {d.label}
        </div>
      ))}
    </div>
  );
}

const COLOURS = ['#FFCE1B', '#fb923c', '#4ade80', '#60a5fa', '#c4b5fd', '#71717a'];

export function Donut({ parts }: { parts: { label: string; value: number }[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  let at = 0;
  const stops = parts.map((p, i) => {
    const from = at;
    at += total ? (p.value / total) * 360 : 0;
    return `${COLOURS[i % COLOURS.length]} ${from}deg ${at}deg`;
  });
  return (
    <div className={styles.donutWrap}>
      <div className={styles.donut} aria-hidden="true" style={{ background: total ? `conic-gradient(${stops.join(',')})` : '#232326' }}>
        <div className={styles.hole}>{total}</div>
      </div>
      <div className={styles.legend}>
        {parts.map((p, i) => (
          <div key={p.label} className={styles.legendRow}>
            <span className={styles.dot} style={{ background: COLOURS[i % COLOURS.length] }} />
            <span className={styles.grow}>{p.label}</span>
            <span className={styles.muted}>{p.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Current month; `booked` holds "YYYY-MM-DD" days, `today` is one too. */
export function Calendar({ today, booked }: { today: string; booked: string[] }) {
  const [y, m, d] = today.split('-').map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <>
      <h2 className={styles.h2}>Viewings · {month}</h2>
      <div className={styles.cal}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((w, i) => <span key={i} className={styles.muted}>{w}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} className={`${styles.day} ${styles.dayBlank}`} />)}
        {Array.from({ length }, (_, i) => {
          const n = i + 1;
          const key = `${today.slice(0, 8)}${String(n).padStart(2, '0')}`;
          const has = booked.includes(key);
          return (
            <span key={key} className={`${styles.day} ${has ? styles.dayBooked : ''} ${n === d ? styles.dayToday : ''}`}
              title={has ? 'Viewing booked' : undefined}>{n}</span>
          );
        })}
      </div>
    </>
  );
}
