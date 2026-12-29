  'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { authFetch } from '@/lib/client-auth';
import { dayKey, fmtWhen } from '@/lib/harare';
import { IconStorefront } from '@/components/icons';
import { Bars, Calendar, Donut } from './charts';
import HelpMenu from './HelpMenu';
import styles from './portal.module.css';
import { TrickDotsScreen } from '@/components/TrickDots';

interface Viewing {
  id: string;
  ref_no: number;
  car_label: string;
  buyer_name: string;
  viewing_at: string | null;
  dealer_response: 'pending' | 'confirmed' | 'new_time' | 'unavailable' | null;
  dealer_suggested_at: string | null;
}

interface Overview {
  dealer: { name: string; contact_name: string | null; city: string | null; phone: string | null; whatsapp: string | null; plan: string; listing_limit: number; status: string };
  counts: { live: number; review: number; sold: number };
  listings_used: number;
  stock_value: number;
  views_30d: number;
  requests_30d: number;
  months: { key: string; views: number; requests: number }[];
  top: { id: string; label: string; views: number; requests: number }[];
  today: string;
  viewings: Viewing[];
}

const monthName = (key: string) => new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });

export default function DealerOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [metric, setMetric] = useState<'views' | 'requests'>('views');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await authFetch('/api/dealer/overview');
      if (res.status === 401) return; // the page below handles sign-in
      const json = await res.json();
      if (!res.ok) { setError(json.error || 'Could not load your overview'); return; }
      setData(json);
    } catch {
      setError('Network error. Please try again.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function reply(id: string, action: string, time?: string) {
    setError('');
    try {
      const res = await authFetch('/api/dealer/overview', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, time }),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error || 'Failed to save'); return; }
      load();
    } catch {
      setError('Network error. Your reply was not saved.');
    }
  }

  const stats = data && [
    ['Live cars', data.counts.live, `${data.counts.review} in review`],
    ['Views, 30 days', data.views_30d, 'On your listings'],
    ['Viewing requests, 30 days', data.requests_30d, 'Sent to you'],
    ['Stock value', `$${data.stock_value.toLocaleString('en-US')}`, 'Live cars only'],
  ];

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <h1 className={styles.title}>Overview</h1>
        <HelpMenu />
        <Link href="/dealer/listings/new" className={styles.cta}>+ New listing</Link>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!data ? <TrickDotsScreen label="Loading your figures" /> : (
        <>
          <section className={styles.card} aria-label="Your dealership">
            <div className={styles.row} style={{ alignItems: 'center' }}>
              <IconStorefront size={32} />
              <div className={styles.grow}>
                <h2 className={styles.h2}>{data.dealer.name}</h2>
                <span className={`${styles.muted} ${styles.green}`}>{data.dealer.status === 'active' ? 'Active dealer' : data.dealer.status}</span>
              </div>
              <Link href="/dealer/profile" className={styles.ghost}>Edit profile</Link>
            </div>
            <dl className={styles.details}>
              <div><dt>Contact person</dt><dd>{data.dealer.contact_name || 'Not set'}</dd></div>
              <div><dt>City</dt><dd>{data.dealer.city || 'Not set'}</dd></div>
              <div><dt>Phone</dt><dd>{data.dealer.phone || 'Not set'}</dd></div>
              <div><dt>WhatsApp</dt><dd>{data.dealer.whatsapp || 'Not set'}</dd></div>
              <div><dt>Plan</dt><dd style={{ textTransform: 'capitalize' }}>{data.dealer.plan}</dd></div>
              <div><dt>Listings used</dt><dd>{data.listings_used} of {data.dealer.listing_limit}</dd></div>
            </dl>
          </section>

          <div className={styles.stats}>
            {stats!.map(([label, value, hint]) => (
              <div key={label} className={styles.stat}>
                <span className={styles.muted}>{label}</span>
                <span className={styles.big}>{value}</span>
                <span className={styles.muted}>{hint}</span>
              </div>
            ))}
          </div>

          <div className={styles.row}>
            <section className={`${styles.card} ${styles.wide}`}>
              <div className={styles.head}>
                <h2 className={styles.h2}>Performance</h2>
                <div className={styles.chips} role="group" aria-label="Chart shows">
                  {(['views', 'requests'] as const).map(m => (
                    <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}
                      className={`${styles.chip} ${metric === m ? styles.chipOn : ''}`}>
                      {m === 'views' ? 'Views' : 'Viewing requests'}
                    </button>
                  ))}
                </div>
              </div>
              <Bars data={data.months.map(m => ({ label: monthName(m.key), value: m[metric] }))} highlight={data.months.length - 1} />
            </section>
            <section className={`${styles.card} ${styles.side}`}>
              <Calendar today={data.today} booked={data.viewings.filter(v => v.dealer_response === 'confirmed' && v.viewing_at).map(v => dayKey(v.viewing_at!))} />
            </section>
          </div>

          <div className={styles.row}>
            <section className={`${styles.card} ${styles.wide}`}>
              <h2 className={styles.h2}>Upcoming viewings</h2>
              {data.viewings.length === 0 && <p className={styles.muted}>Nothing yet. When TauraNesu sends you a viewing, confirm it here.</p>}
              {data.viewings.map(v => <ViewingRow key={v.id} v={v} reply={reply} />)}
            </section>
            <section className={`${styles.card} ${styles.side}`}>
              <h2 className={styles.h2}>Stock status</h2>
              <Donut parts={[{ label: 'Live', value: data.counts.live }, { label: 'In review', value: data.counts.review }, { label: 'Sold', value: data.counts.sold }]} />
              <h2 className={styles.h2}>Most viewed cars</h2>
              {data.top.length === 0 && <p className={styles.muted}>No live cars yet.</p>}
              {data.top.map(c => (
                <div key={c.id}>
                  <div className={styles.head}><span className={styles.muted}>{c.label}</span><span className={styles.muted}>{c.views} views · {c.requests} requests</span></div>
                  <div className={styles.meter} aria-hidden="true"><div style={{ width: `${(c.views / Math.max(1, data.top[0].views)) * 100}%` }} /></div>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function ViewingRow({ v, reply }: { v: Viewing; reply: (id: string, action: string, time?: string) => void }) {
  const [suggesting, setSuggesting] = useState(false);
  const [time, setTime] = useState('');
  const state = {
    pending: ['Needs your reply', styles.amber],
    confirmed: ['Confirmed', styles.green],
    new_time: ['Waiting for the buyer', styles.blue],
    unavailable: ['Not available', styles.red],
  }[v.dealer_response ?? 'pending'];

  return (
    <div className={styles.item}>
      <div className={styles.grow}>
        <div>{v.car_label}</div>
        <div className={styles.muted}>
          {v.buyer_name} · {v.viewing_at ? fmtWhen(v.viewing_at) : 'Time to be agreed'} · TN-{v.ref_no}
          {v.dealer_response === 'new_time' && v.dealer_suggested_at ? ` · you suggested ${fmtWhen(v.dealer_suggested_at)}` : ''}
        </div>
      </div>
      <span className={`${styles.pill} ${state[1]}`}>{state[0]}</span>
      <div className={styles.actions}>
        {v.dealer_response !== 'confirmed' && v.viewing_at && (
          <button type="button" className={styles.cta} onClick={() => reply(v.id, 'confirm')}>Confirm</button>
        )}
        <button type="button" className={styles.ghost} onClick={() => setSuggesting(s => !s)} aria-expanded={suggesting}>Another time</button>
        {v.dealer_response === 'confirmed' ? (
          <>
            <button type="button" className={styles.ghost} onClick={() => reply(v.id, 'came')}>Came</button>
            <button type="button" className={styles.ghost} onClick={() => reply(v.id, 'no_show')}>Didn&apos;t show</button>
            <button type="button" className={styles.ghost} onClick={() => reply(v.id, 'sold')}>Sold</button>
          </>
        ) : v.dealer_response !== 'unavailable' && (
          <button type="button" className={styles.ghost} onClick={() => reply(v.id, 'unavailable')}>Car not available</button>
        )}
      </div>
      {suggesting && (
        <div className={styles.actions} style={{ flexBasis: '100%' }}>
          <input type="datetime-local" className={styles.field} style={{ width: 'auto' }} value={time} aria-label="Suggested day and time" onChange={e => setTime(e.target.value)} />
          <button type="button" className={styles.cta} disabled={!time} onClick={() => { reply(v.id, 'new_time', time); setSuggesting(false); }}>Send time</button>
        </div>
      )}
    </div>
  );
}
