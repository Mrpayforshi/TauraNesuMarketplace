import type { MetadataRoute } from 'next';
import { createServerClient } from '@/lib/supabase';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { data } = await createServerClient()
    .from('listings').select('slug, published_at, created_at').eq('status', 'active');

  const pages = ['', '/listings', '/sell', '/compare', '/contact', '/privacy', '/terms'].map(path => ({
    url: `${base}${path}`,
  }));
  const listings = (data ?? []).map(l => ({
    url: `${base}/listings/${l.slug}`,
    lastModified: l.published_at || l.created_at,
  }));
  return [...pages, ...listings];
}
