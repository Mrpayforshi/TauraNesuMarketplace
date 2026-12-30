'use client';

import { useState, useEffect, useRef, ChangeEvent, FormEvent, DragEvent } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import TrickDots from '@/components/TrickDots';
import styles from './sell.module.css';

const MAKES = [
  'Toyota','Honda','BMW','Mercedes-Benz','Audi','Volkswagen',
  'Mazda','Nissan','Hyundai','Ford','Isuzu','Mitsubishi',
  'Subaru','Land Rover','Jeep','Peugeot','Renault','Kia','Other',
];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1979 }, (_, i) => CURRENT_YEAR - i);

// The first four are required, matching the 4-photo minimum in
// src/app/api/submissions/[id]/images/route.ts
const SHOTS = [
  { name: 'Front', note: 'Cover photo', required: true },
  { name: 'Back', note: 'Required', required: true },
  { name: 'Side', note: 'Required', required: true },
  { name: 'Inside', note: 'Required', required: true },
  { name: 'Dashboard', note: 'Shows mileage', required: false },
  { name: 'Engine', note: 'Optional', required: false },
];
const MAX_IMAGES = 20;
const MAX_EXTRAS = MAX_IMAGES - SHOTS.length;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;
// The host rejects requests over 4.5MB, and every photo goes up in one request.
const UPLOAD_BUDGET_BYTES = 4 * 1024 * 1024;

const INTENTS = [
  { value: 'sell', label: 'Sell it' },
  { value: 'trade_in', label: 'Trade in' },
  { value: 'either', label: 'Either' },
];
const TRANSMISSIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'automatic', label: 'Automatic' },
];
const FUELS = [
  { value: 'petrol', label: 'Petrol' },
  { value: 'diesel', label: 'Diesel' },
];
const CONDITIONS = [
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

const EMPTY = {
  make: '', model: '', year: '', mileage_km: '',
  transmission: '', fuel_type: '', colour: '', condition: '',
  intent: 'sell', known_issues: '',
  asking_price: '', additional_notes: '',
  seller_name: '', seller_phone: '', seller_whatsapp: '', seller_city: '',
};
type Form = typeof EMPTY;
type Field = keyof Form;

interface Photo { file: File; url: string; }

/** First thing still missing, top to bottom. `id` is what to scroll to. */
function findProblem(f: Form, shots: (Photo | null)[]): { id: string; message: string } | null {
  const missing = SHOTS.filter((s, i) => s.required && !shots[i]).map(s => s.name.toLowerCase());
  if (missing.length) return { id: 'photos', message: `Add these photos: ${missing.join(', ')}.` };
  if (!f.make) return { id: 'make', message: 'Choose the make.' };
  if (!f.model.trim()) return { id: 'model', message: 'Enter the model.' };
  if (!f.year) return { id: 'year', message: 'Choose the year.' };
  if (!/^\d+$/.test(f.mileage_km) || Number(f.mileage_km) > 2_000_000) return { id: 'mileage_km', message: 'Enter the mileage in km, numbers only.' };
  if (!f.colour.trim()) return { id: 'colour', message: 'Enter the colour.' };
  if (!f.transmission) return { id: 'transmission', message: 'Choose manual or automatic.' };
  if (!f.fuel_type) return { id: 'fuel_type', message: 'Choose petrol or diesel.' };
  if (!f.condition) return { id: 'condition', message: 'Choose the condition.' };
  if (!f.seller_name.trim()) return { id: 'seller_name', message: 'Enter your name.' };
  if (!f.seller_city.trim()) return { id: 'seller_city', message: 'Enter your city.' };
  if (f.seller_phone.trim().length < 7) return { id: 'seller_phone', message: 'Enter a phone number we can reach you on.' };
  return null;
}

/** Redraws a photo as a smaller JPEG so that it fits within maxBytes. */
async function shrink(file: File, maxBytes: number): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  let edge = 1600;
  let quality = 0.82;
  let blob: Blob | null = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= maxBytes) break;
    edge = Math.round(edge * 0.85);
    quality = Math.max(0.6, quality - 0.05);
  }
  bitmap.close();
  if (!blob) throw new Error('Could not read photo');
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export default function SellPage() {
  const router = useRouter();
  const pickerRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<number | null>(null); // slot being filled; null = several at once

  const [form, setForm] = useState<Form>(EMPTY);
  const [shots, setShots] = useState<(Photo | null)[]>(() => SHOTS.map(() => null));
  const [extras, setExtras] = useState<Photo[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [problem, setProblem] = useState<{ id: string; message: string } | null>(null);
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  // Set once the record is created, so retrying failed photos doesn't duplicate it.
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  // Free the preview URLs when leaving the page.
  const photosRef = useRef<Photo[]>([]);
  photosRef.current = [...shots.filter((p): p is Photo => !!p), ...extras];
  useEffect(() => () => photosRef.current.forEach(p => URL.revokeObjectURL(p.url)), []);

  function set(name: Field, value: string) {
    setForm(prev => ({ ...prev, [name]: value }));
    setProblem(null);
  }
  function update(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    set(e.target.name as Field, e.target.value);
  }

  function addFiles(list: FileList, slot: number | null) {
    const good: Photo[] = [];
    let error = '';
    for (const file of Array.from(list)) {
      if (!ALLOWED_TYPES.includes(file.type)) error = `${file.name} isn't a JPEG, PNG or WebP photo.`;
      else if (file.size > MAX_ORIGINAL_BYTES) error = `${file.name} is over 25MB.`;
      else good.push({ file, url: URL.createObjectURL(file) });
    }

    const nextShots = [...shots];
    const nextExtras = [...extras];
    if (slot !== null && good.length) {
      const old = nextShots[slot];
      if (old) URL.revokeObjectURL(old.url);
      nextShots[slot] = good.shift()!;
    }
    // Anything left fills the empty slots in order, then the extras.
    for (const photo of good) {
      const empty = nextShots.indexOf(null);
      if (empty !== -1) nextShots[empty] = photo;
      else if (nextExtras.length < MAX_EXTRAS) nextExtras.push(photo);
      else { URL.revokeObjectURL(photo.url); error = `You can send up to ${MAX_IMAGES} photos.`; }
    }
    setShots(nextShots);
    setExtras(nextExtras);
    setPhotoError(error);
    setProblem(null);
  }

  function pick(slot: number | null) {
    targetRef.current = slot;
    pickerRef.current?.click();
  }
  function onPicked(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) addFiles(e.target.files, targetRef.current);
    e.target.value = '';
  }
  function onDrop(e: DragEvent, slot: number) {
    e.preventDefault();
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files, slot);
  }
  function removeShot(i: number) {
    URL.revokeObjectURL(shots[i]!.url);
    setShots(prev => prev.map((p, n) => (n === i ? null : p)));
  }
  function removeExtra(i: number) {
    URL.revokeObjectURL(extras[i].url);
    setExtras(prev => prev.filter((_, n) => n !== i));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = findProblem(form, shots);
    setProblem(found);
    setSendError('');
    if (found) {
      const el = document.getElementById(found.id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (el?.matches('input, select') ? el : el?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
      return;
    }
    setSending(true);

    try {
      // Shrink first, so a photo we can't read stops us before anything is saved.
      const photos = photosRef.current;
      const perPhoto = Math.floor(UPLOAD_BUDGET_BYTES / photos.length);
      const photoData = new FormData();
      try {
        for (const p of photos) photoData.append('images', await shrink(p.file, perPhoto));
      } catch {
        setSendError("One of your photos couldn't be read. Remove it, add it again and resend.");
        return;
      }

      let id = submissionId;
      if (!id) {
        const res = await fetch('/api/submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            make: form.make,
            model: form.model.trim(),
            year: parseInt(form.year, 10),
            mileage_km: parseInt(form.mileage_km, 10),
            transmission: form.transmission,
            fuel_type: form.fuel_type,
            colour: form.colour.trim(),
            condition: form.condition,
            intent: form.intent,
            known_issues: form.known_issues.trim() || null,
            asking_price_usd: form.asking_price ? Number(form.asking_price) : null,
            additional_notes: form.additional_notes.trim() || null,
            seller_name: form.seller_name.trim(),
            seller_phone: form.seller_phone.trim(),
            seller_whatsapp: form.seller_whatsapp.trim() || form.seller_phone.trim(),
            seller_city: form.seller_city.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSendError(data.error || 'Your car could not be saved. Please try again.');
          return;
        }
        id = data.id as string;
        setSubmissionId(id);
      }

      router.prefetch('/sell/success');
      const imgRes = await fetch(`/api/submissions/${id}/images`, { method: 'POST', body: photoData });
      // 409 means an earlier attempt already delivered the photos.
      if (!imgRes.ok && imgRes.status !== 409) {
        const data = await imgRes.json().catch(() => ({}));
        setSendError(`${data.error || 'The photos failed to upload.'} Your car details are saved, so press Send again to retry the photos.`);
        return;
      }
      router.push('/sell/success');
    } catch {
      setSendError('No connection. Check your internet and press Send again.');
    } finally {
      setSending(false);
    }
  }

  const title = [form.year, form.make === 'Other' ? '' : form.make, form.model].filter(Boolean).join(' ') || 'Your car';
  const labelOf = (list: { value: string; label: string }[], value: string) => list.find(o => o.value === value)?.label;
  const cover = shots[0];
  const stillNeeded = SHOTS.filter((s, i) => s.required && !shots[i]).length;
  const bad = (id: string) => (problem?.id === id ? { 'aria-invalid': true as const } : {});
  const fieldError = (id: string) => problem?.id === id && <p className={styles.fieldError}>{problem.message}</p>;

  function segmented(name: Field, label: string, options: { value: string; label: string }[], wide = false) {
    return (
      <fieldset id={name} className={`${styles.field} ${wide ? styles.wide : ''}`}>
        <legend className={styles.label}>{label}</legend>
        <div className={`${styles.segments} ${problem?.id === name ? styles.segmentsBad : ''}`}>
          {options.map(o => (
            <button
              key={o.value}
              type="button"
              aria-pressed={form[name] === o.value}
              className={styles.segment}
              onClick={() => set(name, o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
        {fieldError(name)}
      </fieldset>
    );
  }

  return (
    <>
      <Navbar />
      <main className={styles.root}>
        <div className={styles.layout}>
          <form className={styles.form} onSubmit={submit} noValidate>
            <h1 className={styles.title}>Sell your car</h1>
            <p className={styles.lead}>
              We reply within 24 hours. It costs nothing, and your number is never shown publicly.
            </p>

            <section id="photos" className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.heading}>Photos</h2>
                <span className={styles.status}>{stillNeeded ? `${stillNeeded} more needed` : 'Enough to send'}</span>
              </div>
              <div className={styles.shots}>
                {SHOTS.map((shot, i) => {
                  const photo = shots[i];
                  return (
                    <div key={shot.name} className={styles.shot}>
                      <button
                        type="button"
                        className={styles.shotBtn}
                        onClick={() => pick(i)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => onDrop(e, i)}
                        aria-label={photo ? `Change the ${shot.name} photo` : `Add the ${shot.name} photo`}
                      >
                        {photo && <img src={photo.url} alt="" className={styles.shotImg} />}
                        <span className={photo ? styles.shotTag : styles.shotName}>{shot.name}</span>
                        {!photo && <span className={styles.shotNote}>{shot.note}</span>}
                      </button>
                      {photo && (
                        <button type="button" className={styles.remove} onClick={() => removeShot(i)} aria-label={`Remove the ${shot.name} photo`}>
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}
                {extras.map((photo, i) => (
                  <div key={photo.url} className={styles.shot}>
                    <div className={styles.shotBtn}>
                      <img src={photo.url} alt={`Extra photo ${i + 1}`} className={styles.shotImg} />
                    </div>
                    <button type="button" className={styles.remove} onClick={() => removeExtra(i)} aria-label={`Remove extra photo ${i + 1}`}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className={styles.textBtn} onClick={() => pick(null)}>
                Add several photos at once
              </button>
              <input ref={pickerRef} type="file" accept={ALLOWED_TYPES.join(',')} multiple onChange={onPicked} hidden />
              {photoError && <p className={styles.fieldError}>{photoError}</p>}
              {fieldError('photos')}
            </section>

            <section className={styles.section}>
              <h2 className={styles.heading}>The car</h2>
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="make">Make</label>
                  <select id="make" name="make" value={form.make} onChange={update} className={styles.input} {...bad('make')}>
                    <option value="">Choose</option>
                    {MAKES.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  {fieldError('make')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="model">Model</label>
                  <input id="model" name="model" value={form.model} onChange={update} className={styles.input} placeholder="Hilux" maxLength={100} {...bad('model')} />
                  {fieldError('model')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="year">Year</label>
                  <select id="year" name="year" value={form.year} onChange={update} className={styles.input} {...bad('year')}>
                    <option value="">Choose</option>
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  {fieldError('year')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="mileage_km">Mileage in km</label>
                  <input id="mileage_km" name="mileage_km" inputMode="numeric" value={form.mileage_km}
                    onChange={e => set('mileage_km', e.target.value.replace(/\D/g, ''))}
                    className={styles.input} placeholder="85000" maxLength={7} {...bad('mileage_km')} />
                  {fieldError('mileage_km')}
                </div>
                <div className={`${styles.field} ${styles.wide}`}>
                  <label className={styles.label} htmlFor="colour">Colour</label>
                  <input id="colour" name="colour" value={form.colour} onChange={update} className={styles.input} placeholder="Silver" maxLength={50} {...bad('colour')} />
                  {fieldError('colour')}
                </div>
                {segmented('transmission', 'Gearbox', TRANSMISSIONS)}
                {segmented('fuel_type', 'Fuel', FUELS)}
                {segmented('condition', 'Condition', CONDITIONS, true)}
                <div className={`${styles.field} ${styles.wide}`}>
                  <label className={styles.label} htmlFor="known_issues">Anything wrong with it? (optional)</label>
                  <textarea id="known_issues" name="known_issues" value={form.known_issues} onChange={update}
                    className={styles.textarea} placeholder="Faults, accident history, body damage" rows={3} maxLength={1000} />
                </div>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.heading}>Price</h2>
              {segmented('intent', 'What would you like to do?', INTENTS)}
              <div className={styles.field}>
                <label className={styles.label} htmlFor="asking_price">Asking price in US dollars (optional)</label>
                <input id="asking_price" name="asking_price" inputMode="numeric" value={form.asking_price}
                  onChange={e => set('asking_price', e.target.value.replace(/\D/g, ''))}
                  className={`${styles.input} ${styles.priceInput}`} placeholder="Leave blank and we'll suggest one" maxLength={8} />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="additional_notes">Anything else? (optional)</label>
                <textarea id="additional_notes" name="additional_notes" value={form.additional_notes} onChange={update}
                  className={styles.textarea} placeholder="Service history, recent repairs, extras, reason for selling" rows={3} maxLength={1000} />
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.heading}>How we reach you</h2>
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="seller_name">Your name</label>
                  <input id="seller_name" name="seller_name" value={form.seller_name} onChange={update} className={styles.input} autoComplete="name" maxLength={100} {...bad('seller_name')} />
                  {fieldError('seller_name')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="seller_city">City</label>
                  <input id="seller_city" name="seller_city" value={form.seller_city} onChange={update} className={styles.input} placeholder="Harare" maxLength={100} {...bad('seller_city')} />
                  {fieldError('seller_city')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="seller_phone">Phone number</label>
                  <input id="seller_phone" name="seller_phone" type="tel" value={form.seller_phone} onChange={update} className={styles.input} placeholder="+263 77 123 4567" autoComplete="tel" maxLength={20} {...bad('seller_phone')} />
                  {fieldError('seller_phone')}
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="seller_whatsapp">WhatsApp, if different</label>
                  <input id="seller_whatsapp" name="seller_whatsapp" type="tel" value={form.seller_whatsapp} onChange={update} className={styles.input} maxLength={20} />
                </div>
              </div>

              {sendError && <p className={styles.sendError} role="alert">{sendError}</p>}
              {problem && <p className={styles.sendError} role="alert">{problem.message}</p>}
              <button type="submit" className={styles.send} disabled={sending}>
                {sending ? <TrickDots size="sm" label="Sending" /> : 'Send my car'}
              </button>
            </section>
          </form>

          <aside className={styles.preview} aria-label="Your listing so far">
            <p className={styles.previewLabel}>Your listing so far</p>
            <div className={styles.card}>
              <div className={styles.cardPhoto}>
                {cover ? <img src={cover.url} alt="" /> : <span>Add a front photo</span>}
              </div>
              <div className={styles.cardBody}>
                <div>
                  <div className={styles.cardTitle}>{title}</div>
                  <div className={styles.cardPrice}>
                    {form.asking_price ? `US$${Number(form.asking_price).toLocaleString('en-US')}` : 'Price on request'}
                  </div>
                </div>
                <div className={styles.cardSpecs}>
                  <span>{form.mileage_km ? `${Number(form.mileage_km).toLocaleString('en-US')} km` : 'Mileage'}</span>
                  <span>{labelOf(TRANSMISSIONS, form.transmission) ?? 'Gearbox'}</span>
                  <span>{labelOf(FUELS, form.fuel_type) ?? 'Fuel'}</span>
                  <span>{form.condition ? `${labelOf(CONDITIONS, form.condition)} condition` : 'Condition'}</span>
                </div>
              </div>
            </div>
            <p className={styles.previewNote}>A preview of your car. Our team reviews it before anything goes live.</p>
          </aside>
        </div>
      </main>
    </>
  );
}
