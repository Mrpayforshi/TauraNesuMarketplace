'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch, clearAccessToken } from '@/lib/client-auth';
import styles from './settings.module.css';
import TrickDots from '@/components/TrickDots';

const FIELDS = [
  { key: 'contact_phone', label: 'Phone number', hint: 'Shown on the Contact page', placeholder: '0771234567' },
  { key: 'whatsapp', label: 'WhatsApp number', hint: 'Car enquiries, footer icon, Contact page and the "Help me find a car" form', placeholder: '0771234567' },
  { key: 'contact_email', label: 'Email', hint: 'Shown on the Contact page', placeholder: 'hello@example.co.zw' },
  { key: 'facebook_url', label: 'Facebook link', hint: 'Leave empty to hide the icon', placeholder: 'https://facebook.com/…' },
  { key: 'instagram_url', label: 'Instagram link', hint: 'Leave empty to hide the icon', placeholder: 'https://instagram.com/…' },
  { key: 'footer_tagline', label: 'Footer tagline', hint: 'Line under the logo', placeholder: '' },
] as const;

export default function AdminSettingsPage() {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function fill(settings: Record<string, string | null> | null) {
    setValues(Object.fromEntries(FIELDS.map(f => [f.key, settings?.[f.key] ?? ''])));
  }

  useEffect(() => {
    (async () => {
      const res = await authFetch('/api/admin/settings');
      if (res.status === 401) {
        clearAccessToken();
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || 'Failed to load settings' });
        return;
      }
      fill(data.settings);
      setLoaded(true);
    })();
  }, [router]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      fill(data.settings);
      setMessage({ ok: true, text: 'Saved. The site shows the new details now.' });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.root}>
      <h1 className={styles.heading}>Site settings</h1>
      <p className={styles.sub}>Contact details and footer links</p>
      <form onSubmit={save} className={styles.form}>
        {FIELDS.map(f => (
          <label key={f.key} className={styles.field}>
            <span className={styles.label}>{f.label}</span>
            <input
              className={styles.input}
              value={values[f.key] ?? ''}
              placeholder={f.placeholder}
              disabled={!loaded}
              onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
            />
            <span className={styles.hint}>{f.hint}</span>
          </label>
        ))}
        {message && <p className={message.ok ? styles.ok : styles.error}>{message.text}</p>}
        <button type="submit" className={styles.button} disabled={!loaded || saving}>
          {saving ? <TrickDots size="sm" label="Saving" /> : 'Save changes'}
        </button>
      </form>
    </main>
  );
}
