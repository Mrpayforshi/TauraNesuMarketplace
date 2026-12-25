'use client';

/**
 * MobileShell — the persistent "app frame" around every public page.
 *
 * On phones (<= 768px) it adds:
 *   - a compact top bar (logo on tab screens, back arrow + title on pushed screens)
 *   - a bottom tab bar on the two tab screens (Home, Browse)
 *   - a slide-in transition between screens
 *   - a thin progress bar, only when a navigation is slow
 *   - a "More" bottom sheet (sign in, dealer portal, legal, install app)
 *
 * On desktop none of the bars render and nothing changes, so the desktop site
 * is untouched. Admin and dealer areas get their own bars (see PortalBars).
 */

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types';
import { IconCar } from '@/components/icons';
import PortalBars from '@/components/PortalBars';
import styles from './MobileShell.module.css';

/* ── helpers ─────────────────────────────────────────────────────────────── */

function screenTitle(p: string): string {
  if (p.startsWith('/listings/')) return 'Car details';
  if (p.startsWith('/sell/success')) return 'Submitted';
  if (p.startsWith('/sell')) return 'Sell your car';
  if (p.startsWith('/signup')) return 'Create account';
  if (p.startsWith('/login')) return 'Sign in';
  if (p.startsWith('/forgot-password')) return 'Forgot password';
  if (p.startsWith('/reset-password')) return 'New password';
  if (p.startsWith('/contact')) return 'Contact';
  if (p.startsWith('/terms')) return 'Terms of Use';
  if (p.startsWith('/privacy')) return 'Privacy Policy';
  return 'TauraNesu';
}

function backFallback(p: string): string {
  return p.startsWith('/listings/') ? '/listings' : '/';
}

function Glyph({ paths, size = 22 }: { paths: string[]; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** Solid (filled) glyphs, same style as the car icon. */
function SolidGlyph({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

const S = {
  home: 'M12 3.2 2.8 11.1a.9.9 0 0 0 .6 1.6H5V20a1 1 0 0 0 1 1h4v-5.5h4V21h4a1 1 0 0 0 1-1v-7.3h1.6a.9.9 0 0 0 .6-1.6L12 3.2z',
  plus: 'M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5z',
  user: 'M12 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM4 20.5c0-3.6 3.6-6 8-6s8 2.4 8 6a.5.5 0 0 1-.5.5h-15a.5.5 0 0 1-.5-.5z',
  store: 'M5.2 3.5h13.6l2.7 6a2.5 2.5 0 0 1-4.5 1.5 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-4.5-1.5zM4.5 14.5h15V21H14v-4h-4v4H4.5z',
  doc: 'M6.5 2.5H14l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1.5-1.5zM8 12h8v1.6H8zm0 4h8v1.6H8z',
  shield: 'M12 2.5 4 5.8v5.7c0 4.6 3.3 8.4 8 10 4.7-1.6 8-5.4 8-10V5.8L12 2.5z',
  download: 'M10.5 3h3v8h3.4L12 16.8 7.1 11h3.4zM4 18.5h16V21H4z',
};

const G = {
  home: ['M3 11.5 12 4l9 7.5', 'M5.5 10v9.5h13V10', 'M10 19.5v-5h4v5'],
  plus: ['M12 5v14', 'M5 12h14'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  back: ['m15 5-7 7 7 7'],
  search: ['M21 21l-4.35-4.35', 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'],
  chevron: ['m9 6 6 6-6 6'],
  user: ['M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  store: ['M4 9.5 5.5 4h13L20 9.5', 'M5 12.5V20h14v-7.5', 'M10 20v-4.5h4V20'],
  doc: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h6'],
  shield: ['M12 3 4.5 6v5.5c0 4.4 3.1 8 7.5 9.5 4.4-1.5 7.5-5.1 7.5-9.5V6L12 3z'],
  download: ['M12 4v11', 'm7 11 5 5 5-5', 'M5 20h14'],
};

/* Navigations quicker than this show no loading state at all. */
const SLOW_NAV_MS = 500;

/* ── navigation progress bar ─────────────────────────────────────────────── */

function NavProgress() {
  const pathname = usePathname() || '/';
  const sp = useSearchParams();
  const search = sp ? sp.toString() : '';
  const url = `${pathname}?${search}`;

  const [pct, setPct] = useState(0);
  const [visible, setVisible] = useState(false);
  const lastUrl = useRef(url);
  const tick = useRef<number | undefined>(undefined);
  const timers = useRef<number[]>([]);

  const clearAll = useCallback(() => {
    if (tick.current) window.clearInterval(tick.current);
    tick.current = undefined;
    timers.current.forEach(t => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const start = useCallback(() => {
    clearAll();
    setVisible(false);
    setPct(0);
    timers.current.push(window.setTimeout(() => {
      document.documentElement.dataset.navLoading = '1';
      setVisible(true);
      setPct(12);
      tick.current = window.setInterval(() => {
        setPct(p => (p < 88 ? p + (90 - p) * 0.1 : p));
      }, 250);
    }, SLOW_NAV_MS));
    // Safety net: never leave the bar hanging if a navigation never lands.
    timers.current.push(window.setTimeout(() => finishRef.current(), 12000));
  }, [clearAll]);

  const finish = useCallback(() => {
    clearAll();
    delete document.documentElement.dataset.navLoading;
    // A bar that never appeared stays hidden.
    setPct(p => (p > 0 ? 100 : 0));
    timers.current.push(window.setTimeout(() => setVisible(false), 220));
    timers.current.push(window.setTimeout(() => setPct(0), 520));
  }, [clearAll]);

  const finishRef = useRef(finish);
  finishRef.current = finish;

  // The URL changed, so whatever we were waiting for has landed.
  useEffect(() => {
    if (url !== lastUrl.current) {
      lastUrl.current = url;
      finish();
    }
  }, [url, finish]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || !a.getAttribute('href')) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      let u: URL;
      try {
        u = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (u.origin !== window.location.origin) return;
      if (u.pathname === window.location.pathname && u.search === window.location.search) return;
      window.dispatchEvent(new Event('tn:nav-start'));
    };
    const onStart = () => start();
    const onEnd = () => finish();

    document.addEventListener('click', onClick, true);
    window.addEventListener('tn:nav-start', onStart);
    window.addEventListener('tn:nav-end', onEnd);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('tn:nav-start', onStart);
      window.removeEventListener('tn:nav-end', onEnd);
      clearAll();
      delete document.documentElement.dataset.navLoading;
    };
  }, [start, finish, clearAll]);

  return (
    <div className={styles.progress} data-visible={visible} aria-hidden="true">
      <div className={styles.progressBar} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ── install prompt (Android Chrome) / hint (iOS Safari) ─────────────────── */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/* ── the shell ───────────────────────────────────────────────────────────── */

export default function MobileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();

  const off = pathname.startsWith('/admin') || pathname.startsWith('/dealer');
  const isRoot = pathname === '/' || pathname === '/listings';

  /* Phones: fetch the two tab screens in the background, so tapping them is instant.
     Done here because <Link prefetch> is ignored once any other link to the same
     page has been preloaded. */
  useEffect(() => {
    if (off || !window.matchMedia('(max-width: 768px)').matches) return;
    const t = window.setTimeout(() => {
      for (const href of ['/', '/listings']) {
        if (href !== pathname) router.prefetch(href, { kind: PrefetchKind.FULL });
      }
    }, 1200);
    return () => window.clearTimeout(t);
  }, [pathname, off, router]);

  /* More sheet */
  const [moreOpen, setMoreOpen] = useState(false);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBip);
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true,
    );
    return () => window.removeEventListener('beforeinstallprompt', onBip);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [moreOpen]);

  /* Screen-stack bookkeeping: how deep are we, and which way did we just go? */
  const depth = useRef(0);
  const dirRef = useRef<'forward' | 'back'>('forward');
  const prevPath = useRef(pathname);
  const firstRender = useRef(true);

  useEffect(() => {
    const onPop = () => {
      dirRef.current = 'back';
    };
    window.addEventListener('popstate', onPop);
    firstRender.current = false;
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    depth.current =
      dirRef.current === 'back' ? Math.max(0, depth.current - 1) : depth.current + 1;
    dirRef.current = 'forward';
  }, [pathname]);

  // Picked once per screen change, so filter/search changes on the same screen never replay it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const enterClass = useMemo(() => {
    if (firstRender.current) return '';
    return dirRef.current === 'back' ? styles.enterBack : styles.enterForward;
  }, [pathname]);

  const goBack = () => {
    if (depth.current > 0) router.back();
    else router.push(backFallback(pathname));
  };

  const promptInstall = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    setInstallEvt(null);
    setMoreOpen(false);
  };

  if (off) {
    // Admin / dealer screens keep their own layout; just clear the notch when installed.
    const dealer = pathname.startsWith('/dealer');
    return (
      <div className={dealer ? styles.dealer : styles.admin}>
        {dealer && <PortalBars area="dealer" />}
        {children}
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
      </div>
    );
  }

  const showInstall = !standalone && (installEvt !== null || isIOS);

  return (
    <div
      className={styles.root}
      data-route={pathname === '/' ? 'home' : undefined}
      data-tabs={isRoot ? 'on' : undefined}
    >
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>

      {/* ── top bar (phones only) ── */}
      <header className={styles.topbar}>
        {isRoot ? (
          <>
            <Link href="/" className={styles.logo} aria-label="TauraNesu home">
              <img src="/brand/tauranesu-logo.svg" alt="TauraNesu" style={{ height: 26, width: 'auto', display: 'block' }} />
            </Link>
            {pathname === '/' && (
              <Link href="/listings" className={styles.iconBtn} aria-label="Search cars">
                <Glyph paths={G.search} />
              </Link>
            )}
          </>
        ) : (
          <>
            <button type="button" className={`${styles.iconBtn} ${styles.back}`} onClick={goBack} aria-label="Go back">
              <Glyph paths={G.back} size={24} />
            </button>
            <span className={styles.title}>{screenTitle(pathname)}</span>
          </>
        )}
      </header>

      {/* ── the screen itself ── */}
      <div key={pathname} className={`${styles.content} ${enterClass}`}>
        {children}
      </div>

      {/* ── bottom tab bar (tab screens only) ── */}
      {isRoot && (
        <nav className={styles.tabbar} aria-label="Primary">
          <Link href="/" className={styles.tab} aria-current={pathname === '/' ? 'page' : undefined}>
            <span className={styles.tabIcon}>
              <SolidGlyph d={S.home} />
            </span>
            Home
          </Link>
          <Link href="/listings" className={styles.tab} aria-current={pathname === '/listings' ? 'page' : undefined}>
            <span className={styles.tabIcon}>
              <IconCar size={22} strokeWidth={1.75} />
            </span>
            Browse
          </Link>
          <Link href="/sell" className={`${styles.tab} ${styles.tabAccent}`}>
            <span className={styles.tabIcon}>
              <SolidGlyph d={S.plus} />
            </span>
            Sell
          </Link>
          <button type="button" className={styles.tab} onClick={() => setMoreOpen(true)} aria-haspopup="dialog">
            <span className={styles.tabIcon}>
              <Glyph paths={G.menu} />
            </span>
            More
          </button>
        </nav>
      )}

      {/* ── More sheet ── */}
      <div className={styles.backdrop} data-open={moreOpen} onClick={() => setMoreOpen(false)} />
      <div
        className={styles.sheet}
        data-open={moreOpen}
        role="dialog"
        aria-modal="true"
        aria-label="More"
        aria-hidden={!moreOpen}
      >
        <div className={styles.grabber} />
        <ul className={styles.sheetList}>
          <li>
            <Link href="/login" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.user} size={20} /></span>
              Sign in
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
          <li>
            <Link href="/signup" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.plus} size={20} /></span>
              Create account
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
          <li>
            <Link href="/login?portal=dealer" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.store} size={20} /></span>
              Dealer portal
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
          <li>
            <Link href="/contact" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.doc} size={20} /></span>
              Contact us
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
          <li>
            <Link href="/terms" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.doc} size={20} /></span>
              Terms of Use
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={styles.row} onClick={() => setMoreOpen(false)}>
              <span className={styles.rowIcon}><SolidGlyph d={S.shield} size={20} /></span>
              Privacy Policy
              <span className={styles.rowChevron}><Glyph paths={G.chevron} size={18} /></span>
            </Link>
          </li>
        </ul>

        {showInstall && installEvt && (
          <button type="button" className={styles.installBtn} onClick={promptInstall}>
            <SolidGlyph d={S.download} size={18} /> Install TauraNesu on your phone
          </button>
        )}
        {showInstall && !installEvt && isIOS && (
          <p className={styles.installHint}>
            To install: tap the Share button in Safari, then <strong>Add to Home Screen</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
