/**
 * Draws a social media post for a listing on a <canvas>, and writes its caption.
 * The dealer's name is deliberately not part of the input: buyers must not see it.
 */

export type PostFormat = 'square' | 'status';

export const POST_SIZES: Record<PostFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 }, // Facebook, Instagram, WhatsApp chats
  status: { width: 1080, height: 1920 }, // WhatsApp status, Stories, TikTok
};

export interface PostCar {
  make: string;
  model: string;
  year: number;
  price_usd: number;
  mileage_km: number | null;
  fuel_type: string | null;
  transmission: string | null;
  city?: string | null;
}

export interface PostAssets {
  photo: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  icons: Partial<Record<'calendar' | 'speed' | 'fuel' | 'gear' | 'pin', HTMLImageElement | null>>;
}

const NAVY = '#0F172A';
const NAVY_2 = '#1E293B';
const YELLOW = '#FFCE1B';
const WHITE = '#FFFFFF';
const MUTED = 'rgba(255,255,255,0.65)';
const HEADING = "Syne, 'DM Sans', system-ui, Arial, sans-serif";
const BODY = "'DM Sans', system-ui, Arial, sans-serif";

function titleCase(v: string) {
  return v.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function specsOf(car: PostCar) {
  return [
    { icon: 'calendar' as const, value: String(car.year) },
    { icon: 'speed' as const, value: car.mileage_km != null ? `${car.mileage_km.toLocaleString('en-US')} km` : null },
    { icon: 'fuel' as const, value: car.fuel_type ? titleCase(car.fuel_type) : null },
    { icon: 'gear' as const, value: car.transmission ? titleCase(car.transmission) : null },
  ];
}

export function buildCaption(car: PostCar, url: string): string {
  const details = specsOf(car).slice(1).map((s) => s.value).filter(Boolean).join(' · ');
  return [
    `${car.year} ${car.make} ${car.model} - US$${car.price_usd.toLocaleString('en-US')}`,
    details,
    car.city ?? '',
    '',
    `See photos and enquire: ${url}`,
  ]
    .filter((line, i) => line !== '' || i === 3)
    .join('\n');
}

/** Fill a box with the image, cropping the overflow evenly. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/** Draw a one-colour icon (the map pin) in another colour. */
function drawTinted(ctx: CanvasRenderingContext2D, img: HTMLImageElement, color: string, x: number, y: number, size: number) {
  const tmp = document.createElement('canvas');
  tmp.width = size;
  tmp.height = size;
  const t = tmp.getContext('2d');
  if (!t) return;
  t.drawImage(img, 0, 0, size, size);
  t.globalCompositeOperation = 'source-in';
  t.fillStyle = color;
  t.fillRect(0, 0, size, size);
  ctx.drawImage(tmp, x, y);
}

/** Set the largest font (up to `size`) at which the text fits `maxWidth`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, maxWidth: number) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 16 && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

export function drawPost(
  canvas: HTMLCanvasElement,
  format: PostFormat,
  car: PostCar,
  assets: PostAssets,
  siteHost: string
) {
  const { width: W, height: H } = POST_SIZES[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tall = format === 'status';
  const PAD = 60;

  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Logo strip. The tall format starts lower so status headers don't cover it.
  const stripTop = tall ? 150 : 0;
  const stripH = tall ? 180 : 130;
  if (assets.logo) {
    const lh = tall ? 78 : 62;
    const lw = (lh * assets.logo.naturalWidth) / assets.logo.naturalHeight;
    ctx.drawImage(assets.logo, (W - lw) / 2, stripTop + (stripH - lh) / 2, lw, lh);
  }

  // Photo
  const photoY = stripTop + stripH;
  const photoH = tall ? 810 : 560;
  if (assets.photo) {
    drawCover(ctx, assets.photo, 0, photoY, W, photoH);
  } else {
    ctx.fillStyle = NAVY_2;
    ctx.fillRect(0, photoY, W, photoH);
  }

  // Price badge, sitting on the bottom edge of the photo
  const price = `US$${car.price_usd.toLocaleString('en-US')}`;
  ctx.font = `800 60px ${HEADING}`;
  const badgeW = ctx.measureText(price).width + 64;
  const badgeH = 100;
  const badgeX = W - PAD - badgeW;
  const badgeY = photoY + photoH - badgeH / 2;
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 18);
  ctx.fill();
  ctx.fillStyle = NAVY;
  ctx.fillText(price, badgeX + 32, badgeY + badgeH / 2 + 3);

  // Name and city
  let y = photoY + photoH + (tall ? 130 : 82);
  const name = `${car.make} ${car.model}`;
  ctx.fillStyle = WHITE;
  fitFont(ctx, name, 800, tall ? 76 : 58, HEADING, W - PAD * 2);
  ctx.fillText(name, PAD, y);

  if (car.city) {
    y += tall ? 80 : 56;
    if (assets.icons.pin) drawTinted(ctx, assets.icons.pin, YELLOW, PAD, y - 17, 34);
    ctx.fillStyle = MUTED;
    ctx.font = `500 34px ${BODY}`;
    ctx.fillText(car.city, PAD + (assets.icons.pin ? 46 : 0), y + 2);
  }

  // Four spec boxes
  const gap = 18;
  const boxW = (W - PAD * 2 - gap * 3) / 4;
  const boxH = tall ? 170 : 130;
  const boxY = tall ? y + 80 : H - boxH - 70;
  specsOf(car).forEach((spec, i) => {
    const x = PAD + i * (boxW + gap);
    // White, so the uploaded two-colour icons show as they do on the car cards.
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.roundRect(x, boxY, boxW, boxH, 16);
    ctx.fill();
    const icon = assets.icons[spec.icon];
    const size = tall ? 60 : 46;
    if (icon) ctx.drawImage(icon, Math.round(x + (boxW - size) / 2), Math.round(boxY + boxH * 0.17), size, size);
    const value = spec.value ?? '—';
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    fitFont(ctx, value, 600, 30, BODY, boxW - 16);
    ctx.fillText(value, x + boxW / 2, boxY + boxH * 0.75);
    ctx.textAlign = 'left';
  });

  // Website address
  ctx.textAlign = 'center';
  ctx.fillStyle = MUTED;
  fitFont(ctx, siteHost, 500, 28, BODY, W - PAD * 2);
  ctx.fillText(siteHost, W / 2, tall ? boxY + boxH + 90 : H - 34);
  ctx.textAlign = 'left';
}
