'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAccessToken } from '@/lib/client-auth';
import { IconCar, IconStorefront } from '@/components/icons';
import styles from './portal.module.css';

// Solid icons, drawn to match the TauraNesu car
const PATHS = {
  home: 'M12 3 2.5 11H5v10h5v-6h4v6h5V11h2.5z',
  chat: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.5-1.2A9 9 0 1 0 12 3z',
  inbox: 'M5 4h14l3 9v7H2v-7zm1.4 2-2 7H9a3 3 0 0 0 6 0h4.6l-2-7z',
  sliders: 'M3 6h9v2H3zM18 6h3v2h-3zM15 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3 16h3v2H3zM12 16h9v2h-9zM9 14a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  person: 'M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM3.5 21c0-4.4 3.8-7 8.5-7s8.500 2.600 8.500 7z',
  help: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm0 5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z',
  out: 'M3 3h9v4h-2V5H5v14h5v-2h2v4H3zM15 7l6 5-6 5v-4H9v-2h6z',
};

type Name = keyof typeof PATHS | 'car' | 'store';
type Item = [href: string, label: string, icon: Name];

const ITEMS: Record<'admin' | 'dealer', Item[]> = {
  admin: [
    ['/admin', 'Dashboard', 'home'],
    ['/admin/dealers', 'Dealers', 'store'],
    ['/admin/listings', 'Listings', 'car'],
    ['/admin/enquiries', 'Enquiries', 'chat'],
    ['/admin/submissions', 'Submissions', 'inbox'],
    ['/admin/help', 'Help requests', 'help'],
    ['/admin/settings', 'Site settings', 'sliders'],
  ],
  dealer: [
    ['/dealer/dashboard', 'Overview', 'car'],
    ['/dealer/leads', 'Leads', 'chat'],
    ['/dealer/profile', 'Profile', 'person'],
  ],
};

function Glyph({ name }: { name: Name }) {
  if (name === 'car') return <IconCar size={24} />;
  if (name === 'store') return <IconStorefront size={22} />;
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export default function PortalRail({ area }: { area: 'admin' | 'dealer' }) {
  const pathname = usePathname() || '';
  const router = useRouter();

  async function logOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearAccessToken();
      router.push(area === 'dealer' ? '/login?portal=dealer' : '/login');
    }
  }

  return (
    <nav className={styles.rail} aria-label={area === 'admin' ? 'Admin' : 'Dealer'}>
      <Link href="/" aria-label="TauraNesu home">
        <img src="/brand/tauranesu-icon.svg" alt="" className={styles.logo} />
      </Link>
      {ITEMS[area].map(([href, label, icon]) => {
        const on = href === '/admin'
          ? pathname === href
          : pathname.startsWith(href) || (href === '/dealer/dashboard' && pathname.startsWith('/dealer/listings'));
        return (
          <Link key={href} href={href} aria-label={label} title={label} aria-current={on ? 'page' : undefined}
            className={`${styles.railLink} ${on ? styles.railOn : ''}`}>
            <Glyph name={icon} />
          </Link>
        );
      })}
      <span className={styles.spacer} />
      {area === 'dealer' && (
        <Link href="/" className={styles.railLink} aria-label="View website" title="View website">
          <Glyph name="home" />
        </Link>
      )}
      <button type="button" className={styles.railLink} onClick={logOut} aria-label="Log out" title="Log out">
        <Glyph name="out" />
      </button>
    </nav>
  );
}
