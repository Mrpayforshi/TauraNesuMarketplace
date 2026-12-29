// Repo path: src/app/forgot-password/page.tsx

'use client';

import { useState, ChangeEvent, FormEvent } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import styles from '@/components/auth/auth.module.css';
import TrickDots from '@/components/TrickDots';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter the email address you signed up with.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        return;
      }
      setSent(true);
    } catch {
      setError('Network error — please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      below={<>Remembered it? <Link href="/login" className={styles.link}>Back to sign in</Link></>}
    >
      {sent ? (
        <div className={styles.form}>
          <p className={styles.text}>
            If an account exists for {email.trim().toLowerCase()}, a reset link is on its way.
            Check your inbox and spam folder.
          </p>
          <p className={styles.hint}>
            Dealers who sign in with a phone number don&apos;t have an email reset —
            please contact TauraNesu and we&apos;ll set a new password for you.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e: ChangeEvent<HTMLInputElement>) => { setEmail(e.target.value); setError(''); }}
              className={styles.input}
              autoComplete="email"
              autoFocus
            />
          </div>

          <p className={styles.message} aria-live="polite">{error}</p>

          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? <TrickDots size="sm" label="Sending" /> : 'Send reset link'}
          </button>

          <p className={styles.hint}>
            Dealers who sign in with a phone number: contact TauraNesu to reset your password.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
