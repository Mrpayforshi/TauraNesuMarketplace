import { NextRequest } from 'next/server';
import { getAuthUser, unauthorizedResponse } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase';
import { normalizeBuyerPhone } from '@/lib/buyer-phone';
import { normalizeZimPhone } from '@/lib/phone-auth';
import { getSiteSettings, waDigits } from '@/lib/site-settings';
import { checkRateLimit, tooManyRequests } from '@/lib/rateLimit';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

/**
 * A signed-in buyer enquires about a car. The enquiry is saved first, then the
 * buyer gets a WhatsApp link to TauraNesu (never the dealer) with the message
 * already written.
 */
export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return unauthorizedResponse();

  let body: { listing_id?: unknown; phone?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  if (typeof body.listing_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.listing_id)) {
    return Response.json({ error: 'Car not found' }, { status: 400 });
  }

  const limit = await checkRateLimit(user.id, { prefix: 'enquiry:user', limit: 20, windowSec: 3600 });
  if (!limit.ok) return tooManyRequests(limit.retryAfterSec);

  const db = createAdminClient();
  const [{ data: listing }, { data: profile }, settings] = await Promise.all([
    db.from('listings')
      .select('id, dealer_id, make, model, year, price_usd, slug')
      .eq('id', body.listing_id).eq('status', 'active').maybeSingle(),
    db.from('users').select('full_name, phone').eq('id', user.id).maybeSingle(),
    getSiteSettings(),
  ]);

  if (!listing) return Response.json({ error: 'This car is no longer available' }, { status: 404 });

  const site = settings.whatsapp ? normalizeZimPhone(settings.whatsapp) ?? settings.whatsapp : null;
  if (!site) {
    return Response.json({ error: 'WhatsApp enquiries are not set up yet. Please try again later.' }, { status: 503 });
  }

  // Older accounts have no phone number: ask once, then keep it.
  const typed = typeof body.phone === 'string' ? normalizeBuyerPhone(body.phone) : null;
  const phone = typed ?? (profile?.phone ? normalizeBuyerPhone(profile.phone) : null);
  if (!phone) {
    return Response.json(
      { error: body.phone ? 'Enter a valid phone number, e.g. 0771234567' : 'Add your phone number to enquire', needPhone: true },
      { status: 422 }
    );
  }
  if (typed && typed !== profile?.phone) {
    await db.from('users').update({ phone: typed }).eq('id', user.id);
  }

  const carLabel = `${listing.make} ${listing.model} ${listing.year}`;

  // Tapping twice on the same car re-uses the open enquiry.
  const { data: open } = await db.from('buyer_enquiries')
    .select('id, ref_no')
    .eq('user_id', user.id).eq('listing_id', listing.id)
    .not('status', 'in', '(sold,lost)')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();

  let refNo: number | undefined = open?.ref_no;
  if (!open) {
    const { data: created, error } = await db.from('buyer_enquiries')
      .insert({
        user_id: user.id,
        listing_id: listing.id,
        dealer_id: listing.dealer_id,
        car_label: carLabel,
        car_price_usd: listing.price_usd,
        buyer_name: profile?.full_name?.trim() || user.email.split('@')[0],
        buyer_phone: phone,
      })
      .select('ref_no').single();
    if (error || !created) {
      console.error('enquiry insert failed:', error?.message);
      return Response.json({ error: 'Could not send your enquiry. Please try again.' }, { status: 500 });
    }
    refNo = created.ref_no;
  }

  const price = listing.price_usd ? `, $${Number(listing.price_usd).toLocaleString('en-US')}` : '';
  const message = [
    `Hi TauraNesu, I'm interested in the ${carLabel}${price}.`,
    `Ref: TN-${refNo}`,
    `${siteUrl()}/listings/${listing.slug}`,
  ].join('\n');

  return Response.json({ url: `https://wa.me/${waDigits(site)}?text=${encodeURIComponent(message)}` });
}
