import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { createServerClient } from '@/lib/supabase';
import styles from './compare.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Compare cars — TauraNesu',
  description: 'Compare cars from different dealers in one place before you decide.',
};

const REASONS = [
  {
    title: 'Prices side by side',
    text: 'See what your budget gets you before you travel.',
    paths: ['M12 3v18', 'M7 21h10', 'M5 7h14', 'm5 7-3 7a3 3 0 0 0 6 0z', 'm19 7-3 7a3 3 0 0 0 6 0z'],
  },
  {
    title: 'Know what you are looking at',
    text: 'Photos, year, mileage, fuel and gearbox on the listings.',
    paths: ['M4 6h16', 'M4 12h16', 'M4 18h10'],
  },
  {
    title: 'One place to enquire',
    text: 'Found the one? Message us on WhatsApp.',
    paths: ['M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 20.5l1.5-5.2A8.4 8.4 0 1 1 21 11.5z'],
  },
];

/** Two real listings with photos, ideally of the same body type but not the same car. */
async function getPair() {
  const { data, error } = await createServerClient()
    .from('listings')
    .select('make, model, body_type, primary_image_url')
    .eq('status', 'active')
    .not('primary_image_url', 'is', null)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) console.error('compare getPair error:', error.message);

  const cars = data ?? [];
  const differs = (a: (typeof cars)[number], b: (typeof cars)[number]) =>
    a.make !== b.make || a.model !== b.model;

  for (const a of cars) {
    const b = cars.find(c => c.body_type === a.body_type && differs(a, c));
    if (b) return [a, b];
  }
  const second = cars.find(c => differs(cars[0], c));
  return second ? [cars[0], second] : [];
}

export default async function ComparePage() {
  const pair = await getPair();

  return (
    <>
      <Navbar />
      <main className={styles.root}>
        <div className={styles.wrap}>
          <p className={styles.eyebrow}>Why compare on TauraNesu</p>
          <h1 className={styles.title}>Don&apos;t buy the first car you see.</h1>
          <p className={styles.sub}>See cars from different dealers in one place, then decide.</p>

          {pair.length === 2 && (
            <div className={styles.stage}>
              {pair.map((car, i) => (
                <figure key={i} className={`${styles.car} ${i === 0 ? styles.carA : styles.carB}`}>
                  <img className={styles.photo} src={car.primary_image_url} alt="" />
                  <figcaption className={styles.name}>{car.make} {car.model}</figcaption>
                </figure>
              ))}
              <span className={styles.vs} aria-hidden="true">VS</span>
            </div>
          )}

          <ul className={styles.reasons}>
            {REASONS.map(r => (
              <li key={r.title} className={styles.reason}>
                <svg className={styles.icon} width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {r.paths.map(d => <path key={d} d={d} />)}
                </svg>
                <div>
                  <h2 className={styles.reasonTitle}>{r.title}</h2>
                  <p className={styles.reasonText}>{r.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <Link href="/listings" className={styles.cta}>Browse cars</Link>
        </div>
      </main>
    </>
  );
}
