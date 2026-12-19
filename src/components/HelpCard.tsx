'use client';

/**
 * "Let TauraNesu help you find a car" — for buyers who don't want to search.
 *
 * Renders an "or" divider and a card under the hero search. The card opens a short request form
 * (a centred modal on desktop, a bottom sheet on phones). Sending it opens WhatsApp with the
 * answers already written out, addressed to HELP_WHATSAPP. Nothing is stored on the server.
 */

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import styles from './HelpCard.module.css';

/** WhatsApp number that receives "find me a car" requests. International format, digits only. */
const HELP_WHATSAPP = '263771982479';

const USES = ['Family', 'Work', 'Farm', 'City', 'Not sure'];
const BUDGETS = [
  'Under $5,000',
  '$5,000 to $10,000',
  '$10,000 to $20,000',
  '$20,000 to $40,000',
  'Over $40,000',
  'Not sure yet',
];

export default function HelpCard() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [use, setUse] = useState('');
  const [budget, setBudget] = useState('');
  const [makes, setMakes] = useState('');
  const [location, setLocation] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  function openForm() {
    setError('');
    dialogRef.current?.showModal();
    document.body.style.overflow = 'hidden';
  }

  function closeForm() {
    dialogRef.current?.close();
  }

  // Runs for every way the dialog can close (button, Esc, backdrop).
  function handleClosed() {
    document.body.style.overflow = '';
  }

  // Safety net if the page is left while the form is open.
  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (!name.trim()) {
      setError('Please add your name.');
      return;
    }
    if (digits.length < 9) {
      setError('Please add a WhatsApp number we can reply to.');
      return;
    }

    const lines = ['Hi TauraNesu, please help me find a car.', ''];
    if (use) lines.push(`I need it for: ${use}`);
    if (budget) lines.push(`Budget: ${budget}`);
    if (makes.trim()) lines.push(`Preferred makes: ${makes.trim()}`);
    if (location.trim()) lines.push(`Location: ${location.trim()}`);
    lines.push(`Name: ${name.trim()}`, `My WhatsApp: ${phone.trim()}`);

    const url = `https://wa.me/${HELP_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    closeForm();
  }

  return (
    <>
      <div className={styles.or} aria-hidden="true">
        <span>or</span>
      </div>

      <div className={styles.card}>
        <span className={styles.iconTile} aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        </span>
        <div className={styles.text}>
          <strong className={styles.title}>Not sure where to start?</strong>
          <span className={styles.desc}>
            Let TauraNesu help you find a car. Tell us what you need and we do the searching.
          </span>
        </div>
        <button type="button" className={styles.cta} onClick={openForm}>
          Find me a car
        </button>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="help-title"
        onClose={handleClosed}
        onClick={e => {
          // A click on the backdrop lands on the dialog element itself
          if (e.target === e.currentTarget) closeForm();
        }}
      >
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.formHead}>
            <div>
              <h2 id="help-title" className={styles.formTitle}>Let us find your car</h2>
              <p className={styles.formSub}>Takes under a minute. We reply on WhatsApp.</p>
            </div>
            <button type="button" className={styles.close} onClick={closeForm} aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>What will you use it for?</span>
            <div className={styles.chips}>
              {USES.map(u => (
                <button
                  key={u}
                  type="button"
                  className={`${styles.chip} ${use === u ? styles.chipOn : ''}`}
                  aria-pressed={use === u}
                  onClick={() => setUse(use === u ? '' : u)}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="help-budget">Budget</label>
            <select
              id="help-budget"
              className={styles.input}
              value={budget}
              onChange={e => setBudget(e.target.value)}
            >
              <option value="">Choose a range</option>
              {BUDGETS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="help-makes">Preferred makes (optional)</label>
              <input
                id="help-makes"
                className={styles.input}
                type="text"
                placeholder="Toyota, Honda"
                value={makes}
                onChange={e => setMakes(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="help-location">Your location</label>
              <input
                id="help-location"
                className={styles.input}
                type="text"
                placeholder="Harare"
                autoComplete="address-level2"
                value={location}
                onChange={e => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="help-name">Name</label>
              <input
                id="help-name"
                className={styles.input}
                type="text"
                placeholder="Your name"
                autoComplete="name"
                value={name}
                onChange={e => { setName(e.target.value); setError(''); }}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="help-phone">WhatsApp number</label>
              <input
                id="help-phone"
                className={styles.input}
                type="tel"
                inputMode="tel"
                placeholder="077..."
                autoComplete="tel"
                value={phone}
                onChange={e => { setPhone(e.target.value); setError(''); }}
              />
            </div>
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <button type="submit" className={styles.send}>Send on WhatsApp</button>
          <p className={styles.note}>Opens WhatsApp with your details filled in.</p>
        </form>
      </dialog>
    </>
  );
}
