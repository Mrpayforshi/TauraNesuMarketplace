'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/client-auth';
import styles from './portal.module.css';
import TrickDots from '@/components/TrickDots';

const TOPICS = ['Listing', 'Photos', 'Viewings', 'My account', 'Something else'];

interface Request { id: string; topic: string; message: string; status: 'open' | 'solved'; reply: string | null }

/** "Help from admin" drop-down in the dealer app bar. */
export default function HelpMenu() {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [car, setCar] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [requests, setRequests] = useState<Request[]>([]);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch('/api/dealer/help');
    if (!res.ok) return;
    const json = await res.json();
    setRequests(json.requests ?? []);
    setWhatsapp(json.whatsapp ?? null);
  }, []);

  useEffect(() => {
    if (!open) return;
    load();
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote('');
    try {
      const res = await authFetch('/api/dealer/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, car, message }),
      });
      const json = await res.json();
      if (!res.ok) { setNote(json.error || 'Could not send'); return; }
      setMessage('');
      setCar('');
      setNote("Sent. Admin's reply will show below.");
      load();
    } catch {
      setNote('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.helpWrap} ref={wrap}>
      <button type="button" className={styles.ghost} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        Help from admin ▾
      </button>
      {open && (
        <form className={`${styles.card} ${styles.help}`} onSubmit={send} aria-label="Help from admin">
          <p className={styles.muted}>Stuck on something? Send it to the TauraNesu team.</p>
          <div className={styles.chips} role="group" aria-label="What is it about?">
            {TOPICS.map(t => (
              <button key={t} type="button" aria-pressed={t === topic} onClick={() => setTopic(t)}
                className={`${styles.chip} ${t === topic ? styles.chipOn : ''}`}>{t}</button>
            ))}
          </div>
          <label className={styles.label}>
            Which car? (optional)
            <input className={styles.field} value={car} maxLength={120} placeholder="Make and model" onChange={e => setCar(e.target.value)} />
          </label>
          <label className={styles.label}>
            What happened?
            <textarea className={styles.field} rows={4} value={message} maxLength={2000} required onChange={e => setMessage(e.target.value)} />
          </label>
          <button type="submit" className={styles.cta} disabled={busy}>{busy ? <TrickDots size="sm" label="Sending" /> : 'Send to admin'}</button>
          {note && <p className={styles.muted} role="status">{note}</p>}
          {whatsapp && <a className={styles.ghost} href={whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp instead</a>}
          {requests.length > 0 && (
            <div>
              <h3 className={styles.h2}>Your requests</h3>
              {requests.map(r => (
                <div key={r.id} className={styles.item}>
                  <span className={styles.grow}>{r.topic}: {r.message.slice(0, 60)}</span>
                  <span className={r.status === 'open' ? styles.amber : styles.green}>{r.status === 'open' ? 'Open' : 'Solved'}</span>
                  {r.reply && <span className={styles.muted} style={{ flexBasis: '100%' }}>Admin: {r.reply}</span>}
                </div>
              ))}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
