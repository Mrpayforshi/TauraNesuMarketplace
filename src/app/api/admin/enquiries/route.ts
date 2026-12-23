import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, error } = await createAdminClient()
    .from('buyer_enquiries')
    .select('*, dealer:dealers ( name, phone, whatsapp ), listing:listings ( slug, status )')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    console.error('admin enquiries error:', error.message);
    return NextResponse.json({ error: 'Failed to load enquiries' }, { status: 500 });
  }
  return NextResponse.json({ enquiries: data });
}
