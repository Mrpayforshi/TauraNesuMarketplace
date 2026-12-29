// Repo path: src/lib/warm-route.ts

import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types';
import type { useRouter } from 'next/navigation';
import { preload } from '@/lib/client-auth';

// What each screen asks for as soon as it opens.
const SCREEN_DATA: Record<string, string[]> = {
  '/admin': ['/api/admin/stats'],
  '/dealer/dashboard': ['/api/dealer/analytics?days=30', '/api/dealer/overview'],
};

// Never hold the person on the success screen longer than this.
const MAX_WAIT_MS = 4000;
// Long enough for the tick to be seen, even when everything is already loaded.
const MIN_SHOW_MS = 400;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// The screen being loaded right now, so the sign-in dots can dance until it arrives.
let pending: Promise<unknown> = Promise.resolve();
export const screenReady = () => pending;

/**
 * Loads the next screen (page and data) in the background. Call it as soon as
 * success is confirmed, then await the returned function when the animation is
 * done: it resolves once the screen is ready.
 */
export function warmRoute(router: ReturnType<typeof useRouter>, path: string) {
  router.prefetch(path, { kind: PrefetchKind.FULL });
  const data = Promise.all((SCREEN_DATA[path.split('?')[0]] ?? []).map(preload));
  const loaded = Promise.race([data, sleep(MAX_WAIT_MS)]);
  pending = loaded;
  return () => Promise.all([sleep(MIN_SHOW_MS), loaded]);
}
