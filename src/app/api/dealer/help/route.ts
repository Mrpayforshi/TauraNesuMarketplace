import { NextRequest, NextResponse } from 'next/server';
import { getDealerFromRequest } from '@/lib/dealer-auth';
import { createAdminClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

const TOPICS = ['Listing', 'Photos', 'Viewings', 'My account', 'Something else'];

/**
 * The dealer's side of "Help from admin". Uses the service role, so every query
 * is filtered by this dealer's id.
 */
export async function GET(request: NextRequest) {
  const dealer = await getDealerFromRequest(request);
  if (!dealer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createAdminClient();

  const [requestsRes, settingsRes] = await Promise.all([
    db.from('support_requests')
      .select('id, topic, message, status, created_at, messages:support_messages ( id, sender, body, created_at )')
      .eq('dealer_id', dealer.id)
      .order('created_at', { ascending: false })
      .limit(10),
    db.from('site_settings').select('whatsapp').eq('id', 1).maybeSingle(),
  ]);
  if (requestsRes.error) {
    return NextResponse.json({ error: 'Could not load your requests' }, { status: 500 });
  }

  const digits = String(settingsRes.data?.whatsapp ?? '').replace(/\D/g, '').replace(/^0/, '263');
  const text = encodeURIComponent(`Hi TauraNesu, this is ${dealer.name}. I need help with `);

  return NextResponse.json({
    requests: requestsRes.data ?? [],
    whatsapp: digits ? `https://wa.me/${digits}?text=${text}` : null,
  });
}

/** Body: { request_id, message } to reply in a chat, or { topic, car?, message } to start one. */
export async function POST(request: NextRequest) {
  const dealer = await getDealerFromRequest(request);
  if (!dealer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
  if (!message) return NextResponse.json({ error: 'Write a message first' }, { status: 400 });
  const db = createAdminClient();
  const failed = () => NextResponse.json({ error: 'Could not send. Please try again.' }, { status: 500 });

  if (typeof body.request_id === 'string') {
    const { data: own } = await db.from('support_requests')
      .select('id').eq('id', body.request_id).eq('dealer_id', dealer.id).maybeSingle();
    if (!own) return NextResponse.json({ error: 'Chat not found' }, { status: 404 });

    const { error } = await db.from('support_messages')
      .insert({ request_id: own.id, sender: 'dealer', body: message });
    if (error) return failed();
    // A new message from the dealer puts the chat back in the open pile
    await db.from('support_requests')
      .update({ status: 'open', updated_at: new Date().toISOString() }).eq('id', own.id);
    return NextResponse.json({ id: own.id }, { status: 201 });
  }

  const topic = typeof body.topic === 'string' && TOPICS.includes(body.topic) ? body.topic : 'Something else';
  const car = typeof body.car === 'string' ? body.car.trim().slice(0, 120) : '';
  const { data, error } = await db.from('support_requests')
    .insert({ dealer_id: dealer.id, topic, car: car || null, message })
    .select('id').single();
  if (error || !data) return failed();
  return NextResponse.json({ id: data.id }, { status: 201 });
}
