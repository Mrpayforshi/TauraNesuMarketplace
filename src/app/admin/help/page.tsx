'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch, clearAccessToken } from '@/lib/client-auth';
import { normalizeZimPhone } from '@/lib/phone-auth';
import { fmtWhen } from '@/lib/harare';
import styles from '@/components/portal/portal.module.css';
import { TrickDotsScreen } from '@/components/TrickDots';
import ChatThread, { type ChatMessage } from '@/components/portal/ChatThread';

interface Request {
  id: string;
  topic: string;
  car: string | null;
  message: string;
  status: 'open' | 'solved';
  created_at: string;
  messages: ChatMessage[];
  dealer: { name: string; phone: string | null; whatsapp: string | null } | null;
}

type Patch = { reply?: string; status?: 'open' | 'solved' };

export default function AdminHelpPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const call = useCallback(async (init?: RequestInit) => {
    const res = await authFetch('/api/admin/help', init);
    if (res.status === 401) { clearAccessToken(); router.push('/login'); return null; }
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Something went wrong');
    return json;
  }, [router]);

  const load = useCallback(async () => {
    const json = await call();
    if (json) setRequests(json.requests ?? []);
  }, [call]);

  useEffect(() => {
    load()
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
    // Pick up new dealer messages without a refresh
    const timer = setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 5000);
    return () => clearInterval(timer);
  }, [load]);

  async function save(id: string, patch: Patch) {
    setError('');
    try {
      const json = await call({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...patch }) });
      if (!json) return false;
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your change was not saved.');
      return false;
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.bar}><h1 className={styles.title}>Help requests</h1></header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <TrickDotsScreen />
        : requests.length === 0 ? <p className={styles.muted}>No help requests yet.</p>
        : requests.map(r => <Card key={r.id} r={r} save={save} />)}
    </main>
  );
}

function Card({ r, save }: { r: Request; save: (id: string, patch: Patch) => Promise<boolean> }) {
  const number = r.dealer?.whatsapp || r.dealer?.phone;
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h2 className={styles.h2}>{r.dealer?.name ?? 'Dealer'} · {r.topic}</h2>
        <span className={`${styles.pill} ${r.status === 'open' ? styles.amber : styles.green}`}>{r.status === 'open' ? 'Open' : 'Solved'}</span>
      </div>
      <p className={styles.muted}>{fmtWhen(r.created_at)}{r.car ? ` · ${r.car}` : ''}</p>
      <ChatThread
        me="admin"
        opening={{ body: r.message, created_at: r.created_at }}
        messages={r.messages ?? []}
        onSend={text => save(r.id, { reply: text })}
      />
      <div className={styles.actions}>
        <button className={styles.ghost} onClick={() => save(r.id, { status: r.status === 'open' ? 'solved' : 'open' })}>
          {r.status === 'open' ? 'Mark solved' : 'Reopen'}
        </button>
        {number && (
          <a className={styles.ghost} target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/${(normalizeZimPhone(number) ?? number).replace(/\D/g, '')}`}>WhatsApp dealer</a>
        )}
      </div>
    </section>
  );
}
