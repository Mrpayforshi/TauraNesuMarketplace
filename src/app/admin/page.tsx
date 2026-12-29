'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authFetch, clearAccessToken } from '@/lib/client-auth';
import { Bars, Calendar, Donut } from '@/components/portal/charts';
import styles from '@/components/portal/portal.module.css';
import { TrickDotsScreen } from '@/components/TrickDots';

interface Stats {
  listings: { total: number; live: number; review: number; value: number };
  dealers: { total: number; active: number; pending: number };
  year: string;
  months: number[];
  body: { label: string; value: number }[];
  today: string;
  booked: string[];
  new_enquiries: number;
  viewings_to_sort: number;
  open_help: number;
  submissions: { total: number; recent: { id: string; make: string; model: string; year: number; intent: string; status: string; created_at: string }[] };
  transactions: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const words = (s: string) => (s === 'suv' ? 'SUV' : s.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()));

export default function AdminDashboard() {
  const router = useRouter();
  const [s, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    authFetch('/api/admin/stats')
      .then(async res => {
        if (res.status === 401) { clearAccessToken(); router.push('/login'); return; }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load stats');
        setStats(data);
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Something went wrong'));
  }, [router]);

  return (
    <main className={styles.page}>
      <header className={styles.bar}><h1 className={styles.title}>Overview</h1></header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!s ? !error && <TrickDotsScreen /> : (
        <>
          <div className={styles.row}>
            <section className={`${styles.card} ${styles.wide}`}>
              <div className={styles.head}><h2 className={styles.h2}>Listings added</h2><span className={styles.pill}>{s.year}</span></div>
              <div className={styles.head} style={{ justifyContent: 'flex-start' }}>
                <span className={styles.big}>{s.listings.total}</span>
                <span className={styles.pill}>{s.listings.live} live now</span>
                <span className={styles.muted}>${s.listings.value.toLocaleString('en-US')} value on sale</span>
              </div>
              <Bars data={s.months.map((value, i) => ({ label: MONTHS[i], value }))} highlight={Number(s.today.slice(5, 7)) - 1} />
            </section>
            <section className={`${styles.card} ${styles.side}`}>
              <Calendar today={s.today} booked={s.booked} />
              <p className={styles.muted}>Outlined days have a confirmed viewing.</p>
            </section>
          </div>

          <div className={styles.row}>
            <section className={`${styles.card} ${styles.third}`}>
              <h2 className={styles.h2}>Needs your attention</h2>
              <div className={styles.tiles}>
                {[
                  ['/admin/listings', 'Listings to review', s.listings.review],
                  ['/admin/enquiries', 'New enquiries', s.new_enquiries],
                  ['/admin/enquiries', 'Viewings to sort out', s.viewings_to_sort],
                  ['/admin/help', 'Open help requests', s.open_help],
                  ['/admin/dealers', `Active dealers of ${s.dealers.total}`, s.dealers.active],
                  ['/admin/dealers', 'Dealers pending', s.dealers.pending],
                ].map(([href, label, value]) => (
                  <Link key={label} href={String(href)} className={styles.tile}>
                    <span className={styles.muted}>{label}</span>
                    <span className={styles.big}>{value}</span>
                  </Link>
                ))}
              </div>
            </section>
            <section className={`${styles.card} ${styles.third}`}>
              <h2 className={styles.h2}>Cars by body type</h2>
              <Donut parts={s.body.map(b => ({ label: words(b.label), value: b.value }))} />
            </section>
            <section className={`${styles.card} ${styles.third}`}>
              <h2 className={styles.h2}>Submissions</h2>
              <p className={styles.muted}>{s.submissions.total} in total · {s.transactions} transactions</p>
              {s.submissions.recent.map(r => (
                <Link key={r.id} href={`/admin/submissions/${r.id}`} className={styles.item}>
                  <span className={styles.grow}>{r.make} {r.model} {r.year}<br /><span className={styles.muted}>{words(r.intent || '')}</span></span>
                  <span className={styles.pill}>{words(r.status)}</span>
                </Link>
              ))}
              <Link href="/admin/submissions" className={styles.ghost}>View all submissions</Link>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
