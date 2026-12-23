'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authFetch, clearAccessToken } from '@/lib/client-auth';
import { normalizeZimPhone } from '@/lib/phone-auth';
import styles from './enquiries.module.css';

const STATUSES = [
  { key: 'new', label: 'New' },
  { key: 'talking', label: 'Talking' },
  { key: 'ready_to_view', label: 'Ready to view' },
  { key: 'sent_to_dealer', label: 'Sent to dealer' },
  { key: 'sold', label: 'Sold' },
  { key: 'lost', label: 'Lost' },
] as const;

type Status = (typeof STATUSES)[number]['key'];

interface Enquiry {
  id: string;
  ref_no: number;
  car_label: string;
  car_price_usd: number | null;
  buyer_name: string;
  buyer_phone: string;
  status: Status;
  viewing_time: string | null;
  notes: string | null;
  forwarded_at: string | null;
  created_at: string;
  dealer: { name: string; phone: string | null; whatsapp: string | null } | null;
  listing: { slug: string | null; status: string } | null;
}

const statusLabel = (s: Status) => STATUSES.find(x => x.key === s)?.label ?? s;
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const waNumber = (raw: string) => (normalizeZimPhone(raw) ?? raw).replace(/\D/g, '');

/** WhatsApp link that hands the car, the client and the viewing time to the dealer. */
function dealerLink(e: Enquiry, viewingTime: string): string | null {
  const number = e.dealer?.whatsapp || e.dealer?.phone;
  if (!number) return null;
  const price = e.car_price_usd ? ` ($${Number(e.car_price_usd).toLocaleString('en-US')})` : '';
  const lines = [
    `Viewing request, ref TN-${e.ref_no}`,
    `Car: ${e.car_label}${price}`,
    `Client: ${e.buyer_name}, ${e.buyer_phone}`,
    `Preferred time: ${viewingTime}`,
  ];
  if (e.listing?.slug && typeof window !== 'undefined') {
    lines.push(`${window.location.origin}/listings/${e.listing.slug}`);
  }
  return `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function AdminEnquiriesPage() {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [tab, setTab] = useState<Status | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const signOut = useCallback(() => {
    clearAccessToken();
    router.push('/login');
  }, [router]);

  const load = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/enquiries');
      if (res.status === 401) { signOut(); return; }
      const json = await res.json();
      if (!res.ok) { setError(json.error || 'Failed to load enquiries'); return; }
      setEnquiries(json.enquiries ?? []);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [signOut]);

  useEffect(() => { load(); }, [load]);

  async function save(id: string, patch: Record<string, unknown>) {
    setError('');
    try {
      const res = await authFetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) { signOut(); return; }
      const json = await res.json();
      if (!res.ok) { setError(json.error || 'Failed to save'); return; }
      setEnquiries(list => list.map(e => (e.id === id ? { ...e, ...json.saved } : e)));
    } catch {
      setError('Network error. Your change was not saved.');
    }
  }

  const shown = tab === 'all' ? enquiries : enquiries.filter(e => e.status === tab);
  const count = (s: Status) => enquiries.filter(e => e.status === s).length;

  return (
    <div className={styles.root}>
      <h1 className={styles.heading}>Enquiries</h1>
      <p className={styles.sub}>Buyers who tapped Enquire on WhatsApp.</p>

      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'all' ? styles.tabOn : ''}`} onClick={() => setTab('all')}>
          All {enquiries.length}
        </button>
        {STATUSES.map(s => (
          <button key={s.key} className={`${styles.tab} ${tab === s.key ? styles.tabOn : ''}`} onClick={() => setTab(s.key)}>
            {s.label} {count(s.key)}
          </button>
        ))}
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? (
        <p className={styles.empty}>Loading…</p>
      ) : shown.length === 0 ? (
        <p className={styles.empty}>No enquiries here yet.</p>
      ) : (
        <ul className={styles.list}>
          {shown.map(e => (
            <li key={e.id} className={styles.item}>
              <button className={styles.row} onClick={() => setOpenId(openId === e.id ? null : e.id)} aria-expanded={openId === e.id}>
                <span className={styles.main}>
                  <strong>{e.car_label}</strong>
                  <span>{e.buyer_name} · {e.buyer_phone}</span>
                </span>
                <span className={styles.meta}>
                  <span>TN-{e.ref_no} · {formatDate(e.created_at)}</span>
                  <span>{e.dealer?.name ?? 'No dealer'}</span>
                </span>
                <span className={styles.status}>{statusLabel(e.status)}</span>
              </button>
              {openId === e.id && <Detail e={e} save={save} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Detail({ e, save }: { e: Enquiry; save: (id: string, patch: Record<string, unknown>) => Promise<void> }) {
  const [time, setTime] = useState(e.viewing_time ?? '');
  const [notes, setNotes] = useState(e.notes ?? '');
  const ready = time.trim().length > 0;
  const forward = ready ? dealerLink(e, time.trim()) : null;

  return (
    <div className={styles.detail}>
      <div className={styles.links}>
        <a className={styles.link} href={`https://wa.me/${waNumber(e.buyer_phone)}`} target="_blank" rel="noopener noreferrer">Message buyer</a>
        {e.listing?.slug && e.listing.status === 'active' && (
          <Link className={styles.link} href={`/listings/${e.listing.slug}`} target="_blank">View car</Link>
        )}
      </div>

      <label className={styles.label}>
        Status
        <select className={styles.input} value={e.status} onChange={ev => save(e.id, { status: ev.target.value })}>
          {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </label>
      <label className={styles.label}>
        Viewing day and time
        <input className={styles.input} value={time} maxLength={120} placeholder="Saturday, 10am"
          onChange={ev => setTime(ev.target.value)} />
      </label>
      <label className={styles.label}>
        Your notes (not sent to anyone)
        <textarea className={styles.input} rows={3} value={notes} maxLength={2000} onChange={ev => setNotes(ev.target.value)} />
      </label>

      <div className={styles.actions}>
        <button className={styles.secondary} onClick={() => save(e.id, { viewing_time: time, notes })}>Save</button>
        {forward ? (
          <a className={styles.primary} href={forward} target="_blank" rel="noopener noreferrer"
            onClick={() => save(e.id, { viewing_time: time, notes, forwarded: true })}>
            Forward to dealer
          </a>
        ) : (
          <span className={`${styles.primary} ${styles.off}`}>Forward to dealer</span>
        )}
      </div>
      {!ready && <p className={styles.hint}>Add a viewing day and time to forward.</p>}
      {ready && !forward && <p className={styles.hint}>This dealer has no number. Add one under Dealers.</p>}
      {e.forwarded_at && <p className={styles.hint}>Last forwarded {formatDate(e.forwarded_at)}.</p>}
    </div>
  );
}
