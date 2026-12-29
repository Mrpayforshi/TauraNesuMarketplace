'use client';

import { useState, useRef, useCallback, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { setAccessToken } from '@/lib/client-auth';
import { warmRoute } from '@/lib/warm-route';
import AuthShell from '@/components/auth/AuthShell';
import PasswordLine, { PasswordLineHandle } from '@/components/auth/PasswordLine';
import styles from '@/components/auth/auth.module.css';
import TrickDots from '@/components/TrickDots';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [won, setWon] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const line = useRef<PasswordLineHandle>(null);

  const typePassword = useCallback((v: string) => {
    setPassword(v);
    if (v) setError('');
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    let settled = false;
    try {
      const [res] = await Promise.all([
        fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        }),
        line.current?.pull(),
      ]);

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed. Please try again.');
        if (res.status === 401) {
          settled = true;
          await line.current?.fire();
        }
        return;
      }

      // This portal is admin-only. A valid login that isn't an admin
      // account is rejected here rather than silently signing them into
      // their dealer/buyer session through the wrong door.
      if (data.role !== 'admin') {
        setError('This account does not have admin access.');
        return;
      }

      if (data.session) {
        setAccessToken(data.session);
      }

      settled = true;
      const ready = warmRoute(router, '/admin');
      setWon(true);
      await line.current?.ring();
      setWelcome('Welcome back');
      await ready();
      router.push('/admin');
    } catch {
      setError('Network error — please check your connection.');
    } finally {
      if (!settled) await line.current?.relax();
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Admin sign in"
      won={won}
      welcome={welcome}
      below="Restricted access. Authorized personnel only."
    >
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <div className={`${styles.field} ${styles.fade}`}>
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

        <PasswordLine
          ref={line}
          id="password"
          label="Password"
          value={password}
          onChange={typePassword}
          autoComplete="current-password"
          readOnly={loading}
        />

        <p className={`${styles.message} ${styles.fade}`} aria-live="polite">{error}</p>

        <button type="submit" className={`${styles.submit} ${styles.fade}`} disabled={loading}>
          {loading ? <TrickDots size="sm" label="Checking" /> : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}
