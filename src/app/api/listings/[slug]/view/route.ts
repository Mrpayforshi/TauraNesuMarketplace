import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

/** Counts one view per visitor per listing per hour. Always answers 204. */
export async function POST(req: NextRequest, { params }: { params: { slug: string } }) {
  const done = new NextResponse(null, { status: 204 });
  const limit = await checkRateLimit(`${getClientIp(req)}:${params.slug}`, {
    prefix: 'view', limit: 1, windowSec: 3600,
  });
  if (!limit.ok) return done;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from('listings').select('id').eq('slug', params.slug).eq('status', 'active').maybeSingle();
  if (data) {
    const { error } = await supabase.rpc('record_listing_view', { p_listing: data.id });
    if (error) console.error('record_listing_view error:', error.message);
  }
  return done;
}
