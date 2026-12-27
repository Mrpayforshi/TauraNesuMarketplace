import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';
import { dayKey } from '@/lib/harare';

export const dynamic = 'force-dynamic';

/** GET /api/admin/stats - everything on the admin dashboard. */
export async function GET(request: NextRequest) {
  try {
    if (!(await getAdminFromRequest(request))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const db = createAdminClient();
    const head = { count: 'exact', head: true } as const;

    const [listingsRes, dealersRes, subsRes, subsCount, newEnquiries, waiting, viewingsRes, helpRes, txRes] = await Promise.all([
      db.from('listings').select('status, body_type, price_usd, created_at').neq('status', 'deleted').limit(1000),
      db.from('dealers').select('status').limit(1000),
      db.from('submissions').select('id, make, model, year, intent, status, created_at').order('created_at', { ascending: false }).limit(4),
      db.from('submissions').select('*', head),
      db.from('buyer_enquiries').select('*', head).eq('status', 'new'),
      db.from('buyer_enquiries').select('*', head).in('dealer_response', ['new_time', 'unavailable']).is('outcome', null).neq('status', 'lost'),
      db.from('buyer_enquiries').select('viewing_at').eq('dealer_response', 'confirmed').neq('status', 'lost').not('viewing_at', 'is', null).limit(1000),
      db.from('support_requests').select('*', head).eq('status', 'open'),
      db.from('transactions').select('*', head),
    ]);
    const failed = [listingsRes, dealersRes, subsRes, viewingsRes].find(r => r.error);
    if (failed) throw failed.error;

    const listings = listingsRes.data ?? [];
    const dealers = dealersRes.data ?? [];
    const live = listings.filter(l => l.status === 'active');
    const year = dayKey(new Date()).slice(0, 4);

    const months = Array.from({ length: 12 }, (_, i) => {
      const key = `${year}-${String(i + 1).padStart(2, '0')}`;
      return listings.filter(l => dayKey(l.created_at).startsWith(key)).length;
    });
    const types = new Map<string, number>();
    for (const l of listings) types.set(l.body_type || 'other', (types.get(l.body_type || 'other') || 0) + 1);
    const sorted = Array.from(types.entries()).sort((a, b) => b[1] - a[1]);
    const body = sorted.slice(0, 5).map(([label, value]) => ({ label, value }));
    const rest = sorted.slice(5).reduce((n, [, v]) => n + v, 0);
    if (rest) body.push({ label: 'more', value: rest });

    return NextResponse.json({
      listings: {
        total: listings.length,
        live: live.length,
        review: listings.filter(l => l.status === 'pending_review' || l.status === 'pending').length,
        value: live.reduce((n, l) => n + Number(l.price_usd || 0), 0),
      },
      dealers: {
        total: dealers.length,
        active: dealers.filter(d => d.status === 'active').length,
        pending: dealers.filter(d => d.status === 'pending').length,
      },
      year,
      months,
      body,
      today: dayKey(new Date()),
      booked: (viewingsRes.data ?? []).map(v => dayKey(v.viewing_at as string)),
      new_enquiries: newEnquiries.count ?? 0,
      viewings_to_sort: waiting.count ?? 0,
      open_help: helpRes.count ?? 0,
      submissions: { total: subsCount.count ?? 0, recent: subsRes.data ?? [] },
      transactions: txRes.count ?? 0,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
