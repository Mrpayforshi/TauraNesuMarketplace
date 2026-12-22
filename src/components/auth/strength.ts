// Repo path: src/components/auth/strength.ts

/** 0 = empty, 1 = weak, 2 = getting there, 3 = strong enough to accept. */
export function passwordStrength(v: string): 0 | 1 | 2 | 3 {
  if (!v) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(v)).length;
  if (v.length >= 8 && kinds >= 2) return 3;
  return v.length >= 6 ? 2 : 1;
}
