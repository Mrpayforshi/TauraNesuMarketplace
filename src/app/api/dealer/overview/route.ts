import { NextRequest, NextResponse } from 'next/server';
import { getDealerFromRequest } from '@/lib/dealer-auth';
import { createAdminClient } from '@/lib/supabase';
import { dayKey, fromLocalInput } from '@/lib/harare';

export const dynamic = 'force-dynamic';

/**
 * Everything on the dealer's overview. Uses the service role, so every query
 * is filtered by this dealer's id. The buyer's phone number is never selected.
 */
export async function GET(request: NextRequest) {
  const dealer = await getDealerFromRequest(request);
  if (!dealer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createAdminClient();

  const [listingsRes, viewingsRes, contactRes] = await Promise.all([
    db.from('listings').select('id, make, model, year, price_usd, status').eq('dealer_id', dealer.id).neq('status', 'deleted'),
    db.from('buyer_enquiries')
      .select('id, ref_no, listing_id, car_label, buyer_name, status, viewing_at, dealer_response, dealer_suggested_at, outcome, forwarded_at')
      .eq('dealer_id', dealer.id).not('forwarded_at', 'is', null)
      .order('viewing_at', { ascending: true }).limit(1000),
    db.from('dealers').select('whatsapp').eq('id', dealer.id).maybeSingle(),
  ]);
  if (listingsRes.error || viewingsRes.error) {
    return NextResponse.json({ error: 'Could not load your overview' }, { status: 500 });
  }
  const listings = listingsRes.data ?? [];
  const viewings = viewingsRes.data ?? [];

  // Last 8 calendar months, oldest first
  const [y, m] = dayKey(new Date()).split('-').map(Number);
  const months = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(y, m - 8 + i, 1)).toISOString().slice(0, 7));

  const ids = listings.map(l => l.id);
  const rows: { listing_id: string; day: string; views: number }[] = [];
  for (let from = 0; ids.length > 0; from += 1000) {
    const { data, error } = await db.from('listing_views').select('listing_id, day, views')
      .in('listing_id', ids).gte('day', `${months[0]}-01`)
      .order('day').order('listing_id').range(from, from + 999);
    if (error || !data) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }

  const since = Date.now() - 30 * 86400e3;
  const recent = rows.filter(r => new Date(r.day).getTime() >= since);
  const live = listings.filter(l => l.status === 'active');
  const count = (...s: string[]) => listings.filter(l => s.includes(l.status)).length;

  const top = listings
    .filter(l => l.status === 'active')
    .map(l => ({
      id: l.id,
      label: `${l.year} ${l.make} ${l.model}`,
      views: recent.filter(r => r.listing_id === l.id).reduce((n, r) => n + r.views, 0),
      requests: viewings.filter(v => v.listing_id === l.id).length,
    }))
    .sort((a, b) => b.views - a.views || b.requests - a.requests)
    .slice(0, 4);

  return NextResponse.json({
    dealer: {
      name: dealer.name,
      contact_name: dealer.contact_name,
      city: dealer.city,
      phone: dealer.phone,
      whatsapp: contactRes.data?.whatsapp ?? null,
      plan: dealer.subscription_tier,
      listing_limit: dealer.listing_limit,
      status: dealer.status,
    },
    counts: { live: live.length, review: count('pending_review', 'pending'), sold: count('sold') },
    listings_used: live.length,
    stock_value: live.reduce((n, l) => n + Number(l.price_usd || 0), 0),
    views_30d: recent.reduce((n, r) => n + r.views, 0),
    requests_30d: viewings.filter(v => v.forwarded_at && new Date(v.forwarded_at).getTime() >= since).length,
    months: months.map(key => ({
      key,
      views: rows.filter(r => r.day.startsWith(key)).reduce((n, r) => n + r.views, 0),
      requests: viewings.filter(v => v.forwarded_at && dayKey(v.forwarded_at).startsWith(key)).length,
    })),
    top,
    today: dayKey(new Date()),
    viewings: viewings.filter(v => !v.outcome && v.status !== 'lost'),
  });
}

/** Body: { id, action: 'confirm' | 'new_time' | 'unavailable' | 'came' | 'no_show' | 'sold', time? } */
export async function PATCH(request: NextRequest) {
  const dealer = await getDealerFromRequest(request);
  if (!dealer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (typeof body.id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const db = createAdminClient();
  const { data: viewing } = await db.from('buyer_enquiries')
    .select('id, dealer_response, outcome, status')
    .eq('id', body.id).eq('dealer_id', dealer.id).not('forwarded_at', 'is', null).maybeSingle();
  if (!viewing || viewing.outcome || viewing.status === 'lost') {
    return NextResponse.json({ error: 'This viewing can no longer be changed' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const row: Record<string, string | null> = { updated_at: now };
  const action = body.action;
  if (action === 'confirm' || action === 'unavailable') {
    row.dealer_response = action === 'confirm' ? 'confirmed' : 'unavailable';
    row.dealer_suggested_at = null;
    row.dealer_response_at = now;
  } else if (action === 'new_time') {
    const time = typeof body.time === 'string' ? fromLocalInput(body.time) : null;
    if (!time || new Date(time).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Pick a time in the future' }, { status: 400 });
    }
    row.dealer_response = 'new_time';
    row.dealer_suggested_at = time;
    row.dealer_response_at = now;
  } else if (action === 'came' || action === 'no_show' || action === 'sold') {
    if (viewing.dealer_response !== 'confirmed') {
      return NextResponse.json({ error: 'Only a confirmed viewing can be closed' }, { status: 400 });
    }
    row.outcome = action;
    if (action === 'sold') row.status = 'sold';
  } else {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }

  const { error } = await db.from('buyer_enquiries').update(row).eq('id', viewing.id).eq('dealer_id', dealer.id);
  if (error) return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  return NextResponse.json({ saved: true });
}
