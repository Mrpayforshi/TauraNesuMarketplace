// Repo path: src/app/reset-password/page.tsx

'use client';

import { useEffect, useState, useRef, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import PasswordLine, { PasswordLineHandle } from '@/components/auth/PasswordLine';
import { passwordStrength } from '@/components/auth/strength';
import { clearAccessToken } from '@/lib/client-auth';
import styles from '@/components/auth/auth.module.css';
import TrickDots from '@/components/TrickDots';

// Supabase sends the person back here as /reset-password#access_token=...&type=recovery
// (or #error=...&error_description=... if the link is expired/used). The
// fragment never reaches the server, so we read it in the browser, keep the
// token in memory only, and remove it from the address bar.

export default function ResetPasswordPage() {
  const [recoveryToken, setRecoveryToken] = useState<string | null>(null);
  const [linkProblem, setLinkProblem] = useState(false);
  const [ready, setReady] = useState(false);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [won, setWon] = useState(false);
  const line = useRef<PasswordLineHandle>(null);
  const confirmLine = useRef<PasswordLineHandle>(null);

  const typePassword = useCallback((v: string) => { setPassword(v); if (v) setError(''); }, []);
  const typeConfirm = useCallback((v: string) => { setConfirm(v); if (v) setError(''); }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('access_token');
    const type = params.get('type');

    if (token && type === 'recovery') {
      setRecoveryToken(token);
    } else {
      setLinkProblem(true);
    }

    // Don't leave the token sitting in the URL / browser history.
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setReady(true);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!password) { setError('Please choose a password.'); return; }

    setLoading(true);
    let settled = false;
    try {
      const weak = passwordStrength(password) < 3;
      if (weak || password !== confirm) {
        const target = weak ? line : confirmLine;
        setError(weak
          ? 'Too weak. Use 8 or more characters and mix letters with numbers or symbols.'
          : 'Passwords do not match.');
        settled = true;
        await target.current?.pull();
        await target.current?.fire();
        if (weak) setConfirm('');
        return;
      }

      const [res] = await Promise.all([
        fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${recoveryToken}`,
          },
          body: JSON.stringify({ password }),
        }),
        line.current?.pull(),
      ]);
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          setLinkProblem(true);
        } else {
          setError(data.error || 'Could not update your password. Please try again.');
        }
        return;
      }

      // Drop any old session on this browser; they sign in fresh.
      clearAccessToken();
      settled = true;
      setWon(true);
      await line.current?.ring();
      setWon(false);
      setRecoveryToken(null);
      setDone(true);
    } catch {
      setError('Network error — please check your connection.');
    } finally {
      if (!settled) await line.current?.relax();
      setLoading(false);
    }
  }

  const title = done ? 'Password updated' : linkProblem ? 'Link expired' : 'Choose a new password';

  return (
    <AuthShell title={title} won={won}>
      {!ready ? null : done ? (
        <div className={styles.form}>
          <p className={styles.text}>Your password has been changed. You can now sign in with it.</p>
          <Link href="/login" className={styles.submit}>Go to sign in</Link>
        </div>
      ) : linkProblem ? (
        <div className={styles.form}>
          <p className={styles.text}>
            This reset link is invalid or has expired. Reset links can only be used once.
          </p>
          <Link href="/forgot-password" className={styles.submit}>Request a new link</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <PasswordLine
            ref={line}
            id="password"
            label="New password"
            value={password}
            onChange={typePassword}
            autoComplete="new-password"
            meter
            readOnly={loading}
            autoFocus
          />

          <div className={styles.fade}>
            <PasswordLine
              ref={confirmLine}
              id="confirm"
              label="Confirm password"
              value={confirm}
              onChange={typeConfirm}
              autoComplete="new-password"
              readOnly={loading}
            />
          </div>

          <p className={`${styles.message} ${styles.fade}`} aria-live="polite">{error}</p>

          <button type="submit" className={`${styles.submit} ${styles.fade}`} disabled={loading}>
            {loading ? <TrickDots size="sm" label="Saving" /> : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
