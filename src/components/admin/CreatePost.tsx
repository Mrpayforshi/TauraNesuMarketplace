'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildCaption, drawPost, PostAssets, PostCar, PostFormat } from '@/lib/post-image';
import styles from './CreatePost.module.css';

interface Props {
  car: PostCar;
  slug: string;
  photos: string[];
  onClose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    // Needed so the canvas can still be saved after drawing a Supabase photo.
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export default function CreatePost({ car, slug, photos, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<PostFormat>('square');
  const [photoIndex, setPhotoIndex] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const origin = (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '');
  const [caption, setCaption] = useState(() => buildCaption(car, `${origin}/listings/${slug}`));

  const photo = photos[photoIndex];
  const fileName = useMemo(
    () => `${car.year}-${car.make}-${car.model}-${format}`.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png',
    [car.year, car.make, car.model, format]
  );

  // Redraw when the format or photo changes. The file is prepared here, ahead of
  // the tap, because phones only open the share menu straight from a tap.
  useEffect(() => {
    let cancelled = false;
    setFile(null);
    setError('');
    (async () => {
      const [photoImg, logo, calendar, speed, fuel, gear, pin] = await Promise.all([
        photo ? loadImage(photo) : Promise.resolve(null),
        loadImage('/brand/tauranesu-logo.svg'),
        ...['calendar', 'speed', 'fuel', 'gear', 'pin'].map((n) => loadImage(`/icons/specs/${n}.png`)),
      ]);
      await document.fonts?.ready;
      const canvas = canvasRef.current;
      if (cancelled || !canvas) return;
      if (photo && !photoImg) setError('That photo could not be loaded. Try another one.');
      const assets: PostAssets = { photo: photoImg, logo, icons: { calendar, speed, fuel, gear, pin } };
      drawPost(canvas, format, car, assets, new URL(origin).host);
      canvas.toBlob((blob) => {
        if (cancelled) return;
        if (!blob) {
          setError('Could not create the image.');
          return;
        }
        setFile(new File([blob], fileName, { type: 'image/png' }));
      }, 'image/png');
    })();
    return () => { cancelled = true; };
  }, [car, format, photo, origin, fileName]);

  useEffect(() => {
    if (!file) {
      setFileUrl('');
      setCanShare(false);
      return;
    }
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    setCanShare(typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }));
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy. Select the caption and copy it by hand.');
    }
  }

  async function share() {
    if (!file) return;
    // Some apps drop the text when sharing a picture, so copy it too.
    navigator.clipboard?.writeText(caption).catch(() => {});
    try {
      await navigator.share({ files: [file], text: caption });
    } catch (e) {
      if (e instanceof Error && e.name !== 'AbortError') {
        setError('Sharing failed. Use Download instead.');
      }
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-label="Create post" onClick={(e) => e.stopPropagation()}>
        <div className={styles.head}>
          <h2 className={styles.title}>Create post</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className={styles.chips}>
          {(['square', 'status'] as PostFormat[]).map((f) => (
            <button key={f} type="button" className={`${styles.chip} ${format === f ? styles.chipActive : ''}`} onClick={() => setFormat(f)}>
              {f === 'square' ? 'Square (feed)' : 'Tall (status)'}
            </button>
          ))}
        </div>

        <canvas ref={canvasRef} className={styles.preview} />

        {photos.length > 1 && (
          <div className={styles.thumbs}>
            {photos.map((url, i) => (
              <button
                key={url}
                type="button"
                className={`${styles.thumb} ${i === photoIndex ? styles.thumbActive : ''}`}
                onClick={() => setPhotoIndex(i)}
                aria-label={`Use photo ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        )}

        <label className={styles.label} htmlFor="postCaption">Caption</label>
        <textarea id="postCaption" rows={6} className={styles.caption} value={caption} onChange={(e) => setCaption(e.target.value)} />

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.actions}>
          {canShare && (
            <button type="button" className={styles.primary} onClick={share}>Share</button>
          )}
          <a
            className={`${canShare ? styles.secondary : styles.primary} ${fileUrl ? '' : styles.disabled}`}
            href={fileUrl || undefined}
            download={fileName}
          >
            Download
          </a>
          <button type="button" className={styles.secondary} onClick={copyCaption}>
            {copied ? 'Copied' : 'Copy caption'}
          </button>
        </div>
      </div>
    </div>
  );
}
