// Repo path: src/app/login/page.tsx

'use client';

import { useState, useRef, useCallback, Suspense, ChangeEvent, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import PasswordLine, { PasswordLineHandle } from '@/components/auth/PasswordLine';
import { setAccessToken } from '@/lib/client-auth';
import { warmRoute } from '@/lib/warm-route';
import { normalizeZimPhone } from '@/lib/phone-auth';
import { safeNext } from '@/lib/buyer-phone';
import styles from '@/components/auth/auth.module.css';
import TrickDots from '@/components/TrickDots';

// Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel (Settings → Environment Variables).
// If it isn't set, the dealer page shows plain text instead of a broken link.
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Set when the person arrived via the "Dealer" entry point (Navbar /
  // homepage card both link to /login?portal=dealer). Carries their intent
  // through the shared login form so the redirect after sign-in honours
  // *what they came here to do*, not just whatever the account's default
  // priority role happens to be.
  const portal = searchParams.get('portal');
  const isDealerPortal = portal === 'dealer';
  // Set when a buyer was on a car and had to sign in first.
  const next = safeNext(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [won, setWon] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const line = useRef<PasswordLineHandle>(null);

  // Firing the password empties the field; keep the message that explains why.
  const typePassword = useCallback((v: string) => {
    setPassword(v);
    if (v) setError('');
  }, []);

  /** Ring, tick, yellow wash, then on to the next screen. */
  async function enter(path: string) {
    // The next screen loads while the tick is drawing.
    const ready = warmRoute(router, path);
    setWon(true);
    await line.current?.ring();
    setWelcome('Welcome back');
    await ready();
    router.push(path);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (isDealerPortal) {
      const looksLikeEmail = email.includes('@');
      if (!email.trim()) {
        setError('Please enter your email or phone number.');
        return;
      }
      if (!looksLikeEmail && !normalizeZimPhone(email)) {
        setError('Enter a valid email address or Zimbabwean phone number (e.g. 0771234567).');
        return;
      }
    } else if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    // Set when the line has already done its final move (fired or curled).
    let settled = false;
    try {
      // The line stays pulled back while the password is checked.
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
        // Only a wrong password gets fired away. Rate limits and server
        // errors keep what was typed.
        if (res.status === 401) {
          settled = true;
          await line.current?.fire();
        }
        return;
      }

      // Came in through the Dealer entry point — honour that intent.
      // isAdmin and isDealer are not mutually exclusive, so don't fall back
      // to /admin just because the account also carries the admin flag.
      if (isDealerPortal && !data.isDealer) {
        setError(
          "This account isn't registered as a dealer. Sign in with your dealer account, or contact us to set one up."
        );
        return;
      }

      // Store the access token so authFetch() can attach it to protected
      // admin/dealer requests going forward.
      if (data.session) {
        setAccessToken(data.session);
      }

      settled = true;
      await enter(
        isDealerPortal || data.role === 'dealer' ? '/dealer/dashboard'
          : data.role === 'admin' ? '/admin'
          : next ?? '/listings'
      );
    } catch {
      setError('Network error — please check your connection.');
    } finally {
      if (!settled) await line.current?.relax();
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={isDealerPortal ? 'Dealer sign in' : 'Sign in'}
      won={won}
      welcome={welcome}
      below={isDealerPortal ? (
        <>
          Dealer accounts are created by TauraNesu.<br />
          {CONTACT_EMAIL ? (
            <a href={`mailto:${CONTACT_EMAIL}`} className={styles.link}>Contact us to get set up</a>
          ) : (
            'Contact us to get set up.'
          )}
          <br />
          <Link href="/login" className={styles.link}>Not a dealer? Sign in here</Link>
        </>
      ) : (
        <>
          <Link href="/login?portal=dealer" className={styles.link}>Sign in as a dealer</Link>
          <br />
          New to TauraNesu? <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'} className={styles.link}>Create an account</Link>
        </>
      )}
    >
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <div className={`${styles.field} ${styles.fade}`}>
          <label className={styles.label} htmlFor="email">
            {isDealerPortal ? 'Email or phone number' : 'Email address'}
          </label>
          <input
            id="email"
            type={isDealerPortal ? 'text' : 'email'}
            value={email}
            onChange={(e: ChangeEvent<HTMLInputElement>) => { setEmail(e.target.value); setError(''); }}
            className={styles.input}
            autoComplete={isDealerPortal ? 'username' : 'email'}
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
          aside={<Link href="/forgot-password" className={styles.textBtn}>Forgot password?</Link>}
        />

        <p className={`${styles.message} ${styles.fade}`} aria-live="polite">{error}</p>

        <button type="submit" className={`${styles.submit} ${styles.fade}`} disabled={loading}>
          {loading ? <TrickDots size="sm" label="Checking" /> : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  // useSearchParams() requires a Suspense boundary, or `next build` fails
  // with "useSearchParams() should be wrapped in a suspense boundary" —
  // the same class of bug as the middleware fix above: code that's valid
  // in dev but breaks the production build. Wrapping here keeps that
  // failure from ever reaching Vercel.
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
