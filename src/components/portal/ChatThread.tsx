'use client';

import { useEffect, useRef, useState } from 'react';
import { fmtWhen } from '@/lib/harare';
import TrickDots from '@/components/TrickDots';
import styles from './ChatThread.module.css';

export interface ChatMessage { id: string; sender: 'admin' | 'dealer'; body: string; created_at: string }

interface Props {
  me: 'admin' | 'dealer';
  /** The request that started the conversation, always the dealer's. */
  opening: { body: string; created_at: string };
  messages: ChatMessage[];
  onSend: (text: string) => Promise<boolean>;
}

export default function ChatThread({ me, opening, messages, onSend }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const all = [
    { id: 'opening', sender: 'dealer' as const, ...opening },
    ...[...messages].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  ];

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [all.length]);

  async function send() {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    if (await onSend(text)) setDraft('');
    setBusy(false);
  }

  return (
    <div className={styles.thread}>
      <div className={styles.list} ref={list} role="log" aria-label="Conversation">
        {all.map(m => (
          <div key={m.id} className={`${styles.bubble} ${m.sender === me ? styles.mine : styles.theirs}`}>
            <p className={styles.body}>{m.body}</p>
            <span className={styles.time}>
              {m.sender === me ? 'You' : m.sender === 'admin' ? 'Admin' : 'Dealer'} · {fmtWhen(m.created_at)}
            </span>
          </div>
        ))}
      </div>
      <div className={styles.compose}>
        <textarea
          className={styles.input}
          rows={1}
          maxLength={2000}
          value={draft}
          placeholder="Write a message"
          aria-label="Write a message"
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            // Enter sends with a keyboard; on phones it stays a new line
            if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button type="button" className={styles.send} onClick={send} disabled={busy || !draft.trim()}>
          {busy ? <TrickDots size="sm" label="Sending" /> : 'Send'}
        </button>
      </div>
    </div>
  );
}
