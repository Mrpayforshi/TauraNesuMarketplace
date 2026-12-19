'use client';

/**
 * Hero search bar with a typing placeholder that shows people what they can search by:
 *   "Search by make" -> erases "make" -> types "model" -> "body type" -> "keyword" -> loops.
 *
 * - Stops the moment the field is focused or has text in it, and resumes when it is left empty.
 * - Reduced-motion users get a static placeholder.
 * - Typing a body type on its own ("SUV", "pickups") goes to the body-type filter, because the
 *   free-text search (?q=) only matches make, model and description.
 *
 * It reuses the hero search styles that already live in home.module.css.
 */

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import styles from '@/app/home.module.css';

const PREFIX = 'Search by ';
const WORDS = ['make', 'model', 'body type', 'keyword'];
const IDLE_PLACEHOLDER = 'Search by make, model or keyword...';

// Must match the body types on the browse page.
const BODY_TYPES = ['SUV', 'Sedan', 'Hatchback', 'Pickup', 'Minivan', 'Coupe', 'Convertible', 'Wagon', 'Truck', 'Bus'];

function matchBodyType(text: string): string | null {
  const t = text.trim().toLowerCase();
  for (const bt of BODY_TYPES) {
    const b = bt.toLowerCase();
    if (t === b || t === `${b}s` || t === `${b}es`) return bt;
  }
  return null;
}

export default function HeroSearch() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [typed, setTyped] = useState('');
  const [caret, setCaret] = useState(true);

  const wordIdx = useRef(0);
  const charCount = useRef(0);
  const deleting = useRef(false);

  const animating = !reduced && !focused && value === '';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // The type / erase loop. Picks up where it left off after a pause.
  useEffect(() => {
    if (!animating) return;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      const word = WORDS[wordIdx.current];
      if (!deleting.current) {
        charCount.current += 1;
        setTyped(word.slice(0, charCount.current));
        if (charCount.current >= word.length) {
          deleting.current = true;
          timer = setTimeout(step, 1400); // hold the finished word
          return;
        }
        timer = setTimeout(step, 75);
      } else {
        charCount.current -= 1;
        setTyped(word.slice(0, Math.max(0, charCount.current)));
        if (charCount.current <= 0) {
          deleting.current = false;
          wordIdx.current = (wordIdx.current + 1) % WORDS.length;
          timer = setTimeout(step, 350);
          return;
        }
        timer = setTimeout(step, 40);
      }
    };

    timer = setTimeout(step, 400);
    return () => clearTimeout(timer);
  }, [animating]);

  // Blinking caret, only while animating.
  useEffect(() => {
    if (!animating) return;
    const id = setInterval(() => setCaret(c => !c), 530);
    return () => clearInterval(id);
  }, [animating]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    const bodyType = matchBodyType(value);
    if (bodyType) {
      e.preventDefault();
      router.push(`/listings?body_type=${encodeURIComponent(bodyType)}`);
    }
    // Anything else submits as a normal GET to /listings?q=...
  }

  const placeholder = animating ? `${PREFIX}${typed}${caret ? '|' : ' '}` : IDLE_PLACEHOLDER;

  return (
    <form className={styles.heroSearch} action="/listings" method="GET" onSubmit={handleSubmit}>
      <span className={styles.heroSearchIcon}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
      </span>
      <input
        name="q"
        type="text"
        value={value}
        onChange={e => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        aria-label="Search cars by make, model, body type or keyword"
        autoComplete="off"
        className={styles.heroSearchInput}
      />
      <button type="submit" className={styles.heroSearchBtn}>Search</button>
    </form>
  );
}
