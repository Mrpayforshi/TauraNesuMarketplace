import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';
import { normalizeZimPhone } from '@/lib/phone-auth';
import { SETTING_KEYS } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, error } = await createAdminClient()
    .from('site_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 });
  return NextResponse.json({ settings: data });
}

export async function PUT(request: NextRequest) {
  if (!(await getAdminFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const row: Record<string, string | number | null> = { id: 1, updated_at: new Date().toISOString() };
  for (const key of SETTING_KEYS) {
    if (!(key in body)) continue;
    const value = typeof body[key] === 'string' ? (body[key] as string).trim().slice(0, 300) : '';
    if (value && (key === 'facebook_url' || key === 'instagram_url') && !/^https:\/\//i.test(value)) {
      return NextResponse.json({ error: 'Social links must start with https://' }, { status: 400 });
    }
    if (value && key === 'whatsapp' && !normalizeZimPhone(value)) {
      return NextResponse.json({ error: 'Enter a valid WhatsApp number, e.g. 0771234567' }, { status: 400 });
    }
    row[key] = value ? (key === 'whatsapp' ? normalizeZimPhone(value) : value) : null;
  }

  const { data, error } = await createAdminClient()
    .from('site_settings').upsert(row).select().single();
  if (error) return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  return NextResponse.json({ settings: data });
}
