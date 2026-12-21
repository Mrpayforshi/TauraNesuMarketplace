'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent as ReactMouseEvent } from 'react';
import { useRouter } from 'next/navigation';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/listings?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
    setMenuOpen(false);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  // Tapping the magnifier while it is closed opens the inline field.
  // On a phone this bar is normally replaced by MobileShell (which has its own search icon),
  // but if it is ever shown there, jump straight to the browse page instead.
  function handleSearchButton(e: ReactMouseEvent<HTMLButtonElement>) {
    if (searchOpen) return; // open: the button is a normal submit button
    e.preventDefault();
    if (window.matchMedia('(max-width: 768px)').matches) {
      setMenuOpen(false);
      router.push('/listings');
      return;
    }
    setSearchOpen(true);
  }

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  // Close the field on Escape or a click anywhere outside it.
  useEffect(() => {
    if (!searchOpen) return;
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [searchOpen]);

  return (
    // data-site-nav: on phones the MobileShell hides this bar and shows its own top bar + tab bar.
    <nav className={styles.nav} data-site-nav="">
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} onClick={closeMenu} aria-label="TauraNesu home">
          <img src="/brand/tauranesu-logo.svg" alt="TauraNesu" style={{ height: 30, width: 'auto', display: 'block' }} />
        </Link>

        {/* Phone only: keeps the main action visible without opening the menu */}
        <Link href="/sell" className={styles.mobileSell} onClick={closeMenu}>Sell My Car</Link>

        <button
          type="button"
          className={styles.menuToggle}
          onClick={() => setMenuOpen(o => !o)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          )}
        </button>

        <div className={`${styles.menuPanel} ${menuOpen ? styles.menuPanelOpen : ''}`}>
          <div className={styles.links}>
            <Link href="/listings" className={styles.navLink} onClick={closeMenu}>Browse</Link>
          </div>

          <div className={styles.actions}>
            {/* Search: a magnifier that expands into a field inline */}
            <div className={styles.search} ref={searchRef}>
              <form
                className={`${styles.searchForm} ${searchOpen ? styles.searchFormOpen : ''}`}
                onSubmit={handleSearch}
                role="search"
              >
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search make, model, keyword..."
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  className={styles.searchInput}
                  aria-label="Search cars"
                  tabIndex={searchOpen ? 0 : -1}
                />
                <button
                  type={searchOpen ? 'submit' : 'button'}
                  className={styles.searchBtn}
                  onClick={handleSearchButton}
                  aria-label={searchOpen ? 'Search' : 'Open search'}
                  aria-expanded={searchOpen}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                  </svg>
                </button>
              </form>
            </div>

            <Link href="/login" className={styles.signIn} onClick={closeMenu}>Sign In</Link>
            <Link href="/login?portal=dealer" className={styles.dealerBtn} onClick={closeMenu}>Dealer</Link>
            <Link href="/sell" className={styles.sellBtn} onClick={closeMenu}>Sell My Car</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

successfully downloaded text file (SHA: 091272c67501c7e0995fca38c2522ab7fc9a9bb3)
