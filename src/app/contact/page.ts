import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { getSiteSettings, waDigits } from '@/lib/site-settings';
import styles from '../legal.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Contact — TauraNesu' };

export default async function ContactPage() {
  const s = await getSiteSettings();
  const email = s.contact_email || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const hasAny = s.contact_phone || s.whatsapp || email;

  return (
    <>
      <Navbar />
      <main className={styles.root}>
        <div className={styles.container}>
          <h1 className={styles.title}>Contact us</h1>
          {s.whatsapp && (
            <p className={styles.p}>WhatsApp: <a className={styles.link} href={`https://wa.me/${waDigits(s.whatsapp)}`} target="_blank" rel="noopener noreferrer">{s.whatsapp}</a></p>
          )}
          {s.contact_phone && (
            <p className={styles.p}>Phone: <a className={styles.link} href={`tel:${s.contact_phone.replace(/\s/g, '')}`}>{s.contact_phone}</a></p>
          )}
          {email && (
            <p className={styles.p}>Email: <a className={styles.link} href={`mailto:${email}`}>{email}</a></p>
          )}
          {!hasAny && <p className={styles.p}>Contact details are coming soon.</p>}
          <p className={styles.p}>Selling a car? <Link className={styles.link} href="/sell">Start here</Link>.</p>
        </div>
      </main>
    </>
  );
}
