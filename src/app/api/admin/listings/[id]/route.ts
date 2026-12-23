import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase';

/**
 * GET /api/admin/listings/[id]
 * Fetch a single listing, with dealer info and full image gallery.
 * Admin can view any listing regardless of status or owning dealer.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdminFromRequest(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const supabase = createAdminClient();

    const { data: listing, error } = await supabase
      .from('listings')
      .select(
        `
        *,
        dealers ( id, name, city ),
        listing_images (
          id,
          image_url,
          display_order
        )
        `
      )
      .eq('id', id)
      .single();

    if (error || !listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json({ listing }, { status: 200 });
  } catch (err) {
    console.error('GET /admin/listings/[id] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/listings/[id]
 * Turn "Car specials" on or off. Body: { is_special: boolean }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.is_special !== 'boolean') {
    return NextResponse.json({ error: 'is_special must be true or false' }, { status: 400 });
  }
  const { data, error } = await createAdminClient()
    .from('listings')
    .update({ is_special: body.is_special })
    .eq('id', params.id)
    .select('id, is_special')
    .single();
  if (error || !data) {
    return NextResponse.json({ error: 'Update failed' }, { status: 404 });
  }
  return NextResponse.json({ listing: data });
}
