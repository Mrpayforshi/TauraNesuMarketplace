'use client';

import { useState, useRef, useCallback, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import PasswordLine, { PasswordLineHandle } from '@/components/auth/PasswordLine';
import { passwordStrength } from '@/components/auth/strength';
import { setAccessToken } from '@/lib/client-auth';
import styles from '@/components/auth/auth.module.css';

export default function SignupPage() {
  const router = useRouter();
  // True when Supabase email confirmation is on: the account exists but there
  // is no session yet, so we show "check your email" instead of redirecting.
  const [confirmEmail, setConfirmEmail] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [won, setWon] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const line = useRef<PasswordLineHandle>(null);
  const confirmLine = useRef<PasswordLineHandle>(null);

  function clearError() { setError(''); }

  const typePassword = useCallback((v: string) => { setPassword(v); if (v) setError(''); }, []);
  const typeConfirm = useCallback((v: string) => { setConfirm(v); if (v) setError(''); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!fullName.trim() || fullName.trim().length < 2) { setError('Please enter your full name.'); return; }
    if (!email.trim() || !email.includes('@')) { setError('Please enter a valid email address.'); return; }
    if (!password) { setError('Please choose a password.'); return; }

    setLoading(true);
    let settled = false;
    try {
      // A weak password, or a repeat that doesn't match, gets fired away.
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
        fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: fullName.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        }),
        line.current?.pull(),
      ]);

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign up failed. Please try again.');
        return;
      }

      // The API returns a session only when the account is usable right
      // away. Store it so authFetch() works.
      if (data.session) setAccessToken(data.session);

      settled = true;
      setWon(true);
      await line.current?.ring();

      if (data.session) {
        setWelcome('You\u2019re in');
        await new Promise(resolve => setTimeout(resolve, 600));
        router.push('/listings');
        router.refresh();
      } else {
        setWon(false);
        setConfirmEmail(true);
      }
    } catch {
      setError('Network error — please check your connection.');
    } finally {
      if (!settled) await line.current?.relax();
      setLoading(false);
    }
  }

  if (confirmEmail) {
    return (
      <AuthShell title="Check your email">
        <div className={styles.form}>
          <p className={styles.text}>
            We sent a confirmation link to {email.trim().toLowerCase()}. Open it to
            activate your account, then sign in.
          </p>
          <p className={styles.hint}>Can&apos;t find it? Check your spam folder.</p>
          <Link href="/login" className={styles.submit}>Go to sign in</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      won={won}
      welcome={welcome}
      below={<>Already have an account? <Link href="/login" className={styles.link}>Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <div className={`${styles.field} ${styles.fade}`}>
          <label className={styles.label} htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e: ChangeEvent<HTMLInputElement>) => { setFullName(e.target.value); clearError(); }}
            className={styles.input}
            autoComplete="name"
            autoFocus
            maxLength={100}
          />
        </div>

        <div className={`${styles.field} ${styles.fade}`}>
          <label className={styles.label} htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e: ChangeEvent<HTMLInputElement>) => { setEmail(e.target.value); clearError(); }}
            className={styles.input}
            autoComplete="email"
          />
        </div>

        <PasswordLine
          ref={line}
          id="password"
          label="Password"
          value={password}
          onChange={typePassword}
          autoComplete="new-password"
          meter
          readOnly={loading}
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

        <p className={`${styles.hint} ${styles.fade}`}>
          By creating an account you agree to our{' '}
          <Link href="/terms" className={styles.link} target="_blank">Terms of Service</Link>
          {' '}and{' '}
          <Link href="/privacy" className={styles.link} target="_blank">Privacy Policy</Link>.
        </p>

        <button type="submit" className={`${styles.submit} ${styles.fade}`} disabled={loading}>
          {loading ? 'Checking…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
