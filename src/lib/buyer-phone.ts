import { normalizeZimPhone } from './phone-auth';

/**
 * A buyer's number in +<country><number> form, or null if it isn't usable.
 * Zimbabwean local numbers (0771234567) are accepted, and so is any
 * international number written with a leading + (buyers abroad).
 */
export function normalizeBuyerPhone(raw: string): string | null {
  const zim = normalizeZimPhone(raw);
  if (zim) return zim;
  const cleaned = (raw || '').trim().replace(/[\s\-()]/g, '');
  return /^\+(?!263)\d{8,15}$/.test(cleaned) ? cleaned : null;
}

/** Only ever send people to a path on this site after sign-in. */
export function safeNext(next: string | null): string | null {
  return next && /^\/(?![/\\])[^\s\\]*$/.test(next) ? next : null;
}
