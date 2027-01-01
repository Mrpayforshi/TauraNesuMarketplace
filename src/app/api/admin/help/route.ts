import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, error } = await createAdminClient()
    .from('support_requests')
    .select('*, dealer:dealers ( name, phone, whatsapp ), messages:support_messages ( id, sender, body, created_at )')
    .order('status', { ascending: true }) // 'open' before 'solved'
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: 'Failed to load requests' }, { status: 500 });
  return NextResponse.json({ requests: data });
}

/** Body: { id, reply?, status?: 'open' | 'solved' } */
export async function PATCH(request: NextRequest) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (typeof body.id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const db = createAdminClient();
  const failed = () => NextResponse.json({ error: 'Failed to save' }, { status: 500 });

  const reply = typeof body.reply === 'string' ? body.reply.trim().slice(0, 2000) : '';
  if (reply) {
    const { error } = await db.from('support_messages')
      .insert({ request_id: body.id, sender: 'admin', body: reply });
    if (error) return failed();
  }

  const row: Record<string, string> = { updated_at: new Date().toISOString() };
  if (body.status === 'open' || body.status === 'solved') row.status = body.status;

  const { error } = await db.from('support_requests').update(row).eq('id', body.id);
  if (error) return failed();
  return NextResponse.json({ saved: true });
}
