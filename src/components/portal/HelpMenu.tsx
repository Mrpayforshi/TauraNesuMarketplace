'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/client-auth';
import styles from './portal.module.css';
import TrickDots from '@/components/TrickDots';
import ChatThread, { type ChatMessage } from './ChatThread';

const TOPICS = ['Listing', 'Photos', 'Viewings', 'My account', 'Something else'];

interface Request { id: string; topic: string; message: string; status: 'open' | 'solved'; created_at: string; messages: ChatMessage[] }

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
  const [chatId, setChatId] = useState<string | null>(null);
  const chat = requests.find(r => r.id === chatId);

  const load = useCallback(async () => {
    try {
      const res = await authFetch('/api/dealer/help');
      if (!res.ok) return;
      const json = await res.json();
      setRequests(json.requests ?? []);
      setWhatsapp(json.whatsapp ?? null);
    } catch {
      // Offline for a moment: the next check will catch up
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 5000);
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, load]);

  async function post(payload: Record<string, string>) {
    setNote('');
    try {
      const res = await authFetch('/api/dealer/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) { setNote(json.error || 'Could not send'); return null; }
      await load();
      return json.id as string;
    } catch {
      setNote('Network error. Please try again.');
      return null;
    }
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const id = await post({ topic, car, message });
    if (id) {
      setMessage('');
      setCar('');
      setChatId(id);
    }
    setBusy(false);
  }

  return (
    <div className={styles.helpWrap} ref={wrap}>
      <button type="button" className={styles.ghost} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        Help from admin ▾
      </button>
      {open && (
        <div className={`${styles.card} ${styles.help}`} aria-label="Help from admin">
          {chat ? (
            <>
              <div className={styles.head}>
                <button type="button" className={styles.ghost} onClick={() => setChatId(null)}>Back</button>
                <h3 className={styles.h2}>{chat.topic}</h3>
              </div>
              <ChatThread
                key={chat.id}
                me="dealer"
                opening={{ body: chat.message, created_at: chat.created_at }}
                messages={chat.messages ?? []}
                onSend={async text => !!(await post({ request_id: chat.id, message: text }))}
              />
              {note && <p className={styles.muted} role="status">{note}</p>}
            </>
          ) : (
            <>
              {requests.length > 0 && (
                <div>
                  <h3 className={styles.h2}>Your chats</h3>
                  {requests.map(r => {
                    const last = [...(r.messages ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).pop();
                    return (
                      <button key={r.id} type="button" className={styles.item} onClick={() => setChatId(r.id)}
                        style={{ width: '100%', background: 'none', borderWidth: '0 0 1px', color: 'inherit', font: 'inherit', fontSize: '0.85rem', textAlign: 'left', cursor: 'pointer' }}>
                        <span className={styles.grow}>
                          {r.topic}: {(last ? `${last.sender === 'admin' ? 'Admin' : 'You'}: ${last.body}` : r.message).slice(0, 60)}
                        </span>
                        <span className={r.status === 'open' ? styles.amber : styles.green}>{r.status === 'open' ? 'Open' : 'Solved'}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <form onSubmit={start} style={{ display: 'contents' }}>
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
                  <textarea className={styles.field} rows={3} value={message} maxLength={2000} required onChange={e => setMessage(e.target.value)} />
                </label>
                <button type="submit" className={styles.cta} disabled={busy}>{busy ? <TrickDots size="sm" label="Sending" /> : 'Send to admin'}</button>
              </form>
              {note && <p className={styles.muted} role="status">{note}</p>}
              {whatsapp && <a className={styles.ghost} href={whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp instead</a>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
