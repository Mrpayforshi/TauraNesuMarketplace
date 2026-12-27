// Zimbabwe is UTC+2 all year, so no daylight-saving handling is needed.
const TZ = 'Africa/Harare';

export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** "YYYY-MM-DD" for the Harare calendar day */
export const dayKey = (d: Date | string) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });

/** <input type="datetime-local"> value (Harare wall time) -> ISO, or null */
export function fromLocalInput(v: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+02:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 2 * 3600e3).toISOString().slice(0, 16);
}

/** Working hours (08:00-17:00, Monday to Saturday) elapsed since `iso`. */
export function workingHoursSince(iso: string, now = Date.now()): number {
  let t = new Date(iso).getTime() + 2 * 3600e3;
  const end = now + 2 * 3600e3;
  let minutes = 0;
  for (let i = 0; t < end && i < 2000 && minutes < 100 * 60; i++, t += 15 * 60e3) {
    const d = new Date(t);
    if (d.getUTCDay() !== 0 && d.getUTCHours() >= 8 && d.getUTCHours() < 17) minutes += 15;
  }
  return minutes / 60;
}
