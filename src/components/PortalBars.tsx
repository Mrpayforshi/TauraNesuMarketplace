'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAccessToken } from '@/lib/client-auth';
import { IconCar } from '@/components/icons';
import styles from './PortalBars.module.css';

/**
 * Phone-only top bar and bottom tabs for the admin and dealer areas,
 * matching the buyer app shell. Nothing here renders on desktop.
 */

type Tab = { href: string; label: string; icon: string };

const ADMIN_TABS: Tab[] = [
  { href: '/admin', label: 'Dashboard', icon: 'grid' },
  { href: '/admin/listings', label: 'Listings', icon: 'car' },
  { href: '/admin/enquiries', label: 'Enquiries', icon: 'chat' },
  { href: '/admin/submissions', label: 'Submissions', icon: 'inbox' },
];

const ADMIN_MORE = [
  { href: '/admin/dealers', label: 'Dealers' },
  { href: '/admin/help', label: 'Help requests' },
  { href: '/admin/settings', label: 'Site settings' },
  { href: '/', label: 'View website' },
];

const DEALER_TABS: Tab[] = [
  { href: '/dealer/dashboard', label: 'Inventory', icon: 'car' },
  { href: '/dealer/leads', label: 'Leads', icon: 'inbox' },
  { href: '/dealer/profile', label: 'Profile', icon: 'user' },
];

const DEALER_MORE = [
  { href: '/', label: 'View website' },
];

const PATHS: Record<string, string[]> = {
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
  chat: ['M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'],
  user: ['M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  back: ['m15 5-7 7 7 7'],
};

function Glyph({ name }: { name: string }) {
  if (name === 'car') return <IconCar size={22} strokeWidth={1.75} />;
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name].map(d => <path key={d} d={d} />)}
    </svg>
  );
}

function title(p: string): string {
  if (p === '/admin') return 'Dashboard';
  if (p.startsWith('/admin/dealers')) return 'Dealers';
  if (p.startsWith('/admin/listings/')) return 'Listing';
  if (p.startsWith('/admin/listings')) return 'Listings';
  if (p.startsWith('/admin/enquiries')) return 'Enquiries';
  if (p.startsWith('/admin/submissions/')) return 'Submission';
  if (p.startsWith('/admin/submissions')) return 'Submissions';
  if (p.startsWith('/admin/settings')) return 'Site settings';
  if (p.startsWith('/admin/help')) return 'Help requests';
  if (p === '/dealer/listings/new') return 'New listing';
  if (p.endsWith('/edit')) return 'Edit listing';
  if (p.startsWith('/dealer/listings/')) return 'Listing';
  if (p.startsWith('/dealer/leads')) return 'Leads';
  if (p.startsWith('/dealer/profile')) return 'Profile';
  return 'Inventory';
}

/** Screens that sit one level below a tab get a back arrow to it. */
function parentOf(p: string): string | null {
  if (p.startsWith('/admin/listings/')) return '/admin/listings';
  if (p.startsWith('/admin/submissions/')) return '/admin/submissions';
  if (p.startsWith('/dealer/listings/')) return '/dealer/dashboard';
  return null;
}

export default function PortalBars({ area }: { area: 'admin' | 'dealer' }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const tabs = area === 'admin' ? ADMIN_TABS : DEALER_TABS;
  const more = area === 'admin' ? ADMIN_MORE : DEALER_MORE;
  const parent = parentOf(pathname);

  useEffect(() => setOpen(false), [pathname]);

  async function logOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearAccessToken();
      router.push(area === 'dealer' ? '/login?portal=dealer' : '/login');
    }
  }

  function isActive(href: string) {
    if (href === '/admin') return pathname === '/admin';
    if (href === '/dealer/dashboard' && pathname.startsWith('/dealer/listings')) return true;
    return pathname.startsWith(href);
  }

  const moreActive = more.some(m => m.href !== '/' && pathname.startsWith(m.href));

  return (
    <>
      <header className={styles.topbar}>
        {parent ? (
          <Link href={parent} className={styles.back} aria-label="Go back">
            <Glyph name="back" />
          </Link>
        ) : (
          <Link href="/" aria-label="TauraNesu home">
            <img src="/brand/tauranesu-icon.svg" alt="" className={styles.logo} />
          </Link>
        )}
        <span className={styles.title}>{title(pathname)}</span>
      </header>

      <nav className={styles.tabbar} aria-label={area === 'admin' ? 'Admin' : 'Dealer'}>
        {tabs.map(t => (
          <Link key={t.href} href={t.href} className={styles.tab} aria-current={isActive(t.href) ? 'page' : undefined}>
            <span className={styles.icon}><Glyph name={t.icon} /></span>
            {t.label}
          </Link>
        ))}
        <button type="button" className={styles.tab} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-current={moreActive ? 'page' : undefined}>
          <span className={styles.icon}><Glyph name="menu" /></span>
          More
        </button>
      </nav>

      {open && (
        <div className={styles.backdrop} onClick={() => setOpen(false)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label="More" onClick={e => e.stopPropagation()}>
            {more.map(m => (
              <Link key={m.href} href={m.href} className={styles.row} onClick={() => setOpen(false)}>{m.label}</Link>
            ))}
            <button type="button" className={styles.row} onClick={logOut}>Log out</button>
          </div>
        </div>
      )}
    </>
  );
}
