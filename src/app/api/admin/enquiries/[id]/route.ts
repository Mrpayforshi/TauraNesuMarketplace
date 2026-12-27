import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';
import { fmtWhen } from '@/lib/harare';

const STATUSES = ['new', 'talking', 'ready_to_view', 'sent_to_dealer', 'sold', 'lost'];

/** Body: { status?, viewing_time?, notes?, forwarded?: true } */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const now = new Date().toISOString();
  const row: Record<string, string | null> = { updated_at: now };
  if (typeof body.status === 'string') {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Unknown status' }, { status: 400 });
    }
    row.status = body.status;
  }
  if (typeof body.viewing_time === 'string') row.viewing_time = body.viewing_time.trim().slice(0, 120) || null;
  if (typeof body.notes === 'string') row.notes = body.notes.trim().slice(0, 2000) || null;
  if (typeof body.viewing_at === 'string') {
    row.viewing_at = body.viewing_at && !Number.isNaN(Date.parse(body.viewing_at)) ? new Date(body.viewing_at).toISOString() : null;
  }
  if (body.forwarded === true) {
    // A newly sent (or changed) time needs the dealer to confirm again.
    row.forwarded_at = now;
    row.status = 'sent_to_dealer';
    row.dealer_response = 'pending';
    row.dealer_response_at = null;
    row.dealer_suggested_at = null;
    row.outcome = null;
  }
  // The buyer agreed to the time the dealer suggested: it is now confirmed by both.
  if (body.accept_suggestion === true) {
    const { data: current } = await createAdminClient()
      .from('buyer_enquiries').select('dealer_suggested_at').eq('id', params.id).maybeSingle();
    if (!current?.dealer_suggested_at) {
      return NextResponse.json({ error: 'No suggested time to accept' }, { status: 400 });
    }
    row.viewing_at = current.dealer_suggested_at;
    row.viewing_time = fmtWhen(current.dealer_suggested_at);
    row.dealer_response = 'confirmed';
    row.dealer_suggested_at = null;
  }

  const { error } = await createAdminClient().from('buyer_enquiries').update(row).eq('id', params.id);
  if (error) return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  return NextResponse.json({ saved: row });
}
