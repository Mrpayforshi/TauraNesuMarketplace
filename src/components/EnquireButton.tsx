'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch, clearAccessToken, getAccessToken } from '@/lib/client-auth';
import styles from './EnquireButton.module.css';
import TrickDots from '@/components/TrickDots';

/**
 * The only way a buyer contacts anyone about a car. Signed out: go to sign-up
 * and come back to this car. Signed in: save the enquiry and open WhatsApp.
 */
export default function EnquireButton({
  listingId, slug, className, label = 'Enquire on WhatsApp',
}: {
  listingId: string;
  slug: string;
  className: string;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [askPhone, setAskPhone] = useState(false);
  const [phone, setPhone] = useState('');
  const [returned, setReturned] = useState(false);

  // Back from sign-up or sign-in: point at the button.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('enquire') === '1' && getAccessToken()) setReturned(true);
  }, []);

  function signUp() {
    router.push(`/signup?next=${encodeURIComponent(`/listings/${slug}?enquire=1`)}`);
  }

  async function send(withPhone?: string) {
    if (busy) return;
    if (!getAccessToken()) { signUp(); return; }
    setBusy(true);
    setError('');
    try {
      const res = await authFetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, phone: withPhone }),
      });
      if (res.status === 401) { clearAccessToken(); signUp(); return; }
      const data = await res.json();
      if (data.needPhone) {
        setAskPhone(true);
        setError(withPhone ? data.error : '');
        return;
      }
      if (!res.ok) { setError(data.error || 'Something went wrong. Please try again.'); return; }
      setAskPhone(false);
      // Same tab, so pop-up blockers don't stop it. Phones open the WhatsApp app.
      window.location.assign(data.url);
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setBusy(false);
    }
  }

  function submitPhone(e: FormEvent) {
    e.preventDefault();
    send(phone.trim());
  }

  return (
    <div className={styles.wrap}>
      {returned && !askPhone && <p className={styles.note}>You&apos;re signed in. Tap to send your enquiry.</p>}
      {askPhone ? (
        <form onSubmit={submitPhone} className={styles.form}>
          <input
            type="tel" className={styles.input} value={phone} autoFocus
            onChange={e => setPhone(e.target.value)}
            placeholder="Your phone number" aria-label="Your phone number" autoComplete="tel"
          />
          <button type="submit" className={className} disabled={busy || !phone.trim()}>
            {busy ? <TrickDots size="sm" label="Opening" /> : 'Continue to WhatsApp'}
          </button>
        </form>
      ) : (
        <button type="button" className={className} onClick={() => send()} disabled={busy}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z" />
          </svg>
          {busy ? <TrickDots size="sm" label="Opening" /> : label}
        </button>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}
