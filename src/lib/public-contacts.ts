import { createAdminClient } from './supabase';
import { normalizeZimPhone } from './phone-auth';

/**
 * What a buyer may see about a dealer: numbers and city. Never the dealer's
 * name, login details or notes. Server-side only (uses the service role
 * because the dealers table has no public read policy).
 */
export interface PublicContact {
  phone: string | null;    // for tel: links
  whatsapp: string | null; // digits only, for wa.me links
  city: string | null;
}

export async function getPublicContacts(
  dealerIds: (string | null | undefined)[]
): Promise<Record<string, PublicContact>> {
  const ids = Array.from(new Set(dealerIds.filter((id): id is string => !!id)));
  if (ids.length === 0) return {};

  const { data, error } = await createAdminClient()
    .from('dealers')
    .select('id, phone, whatsapp, city')
    .in('id', ids)
    .eq('status', 'active');

  if (error) {
    console.error('getPublicContacts error:', error.message);
    return {};
  }

  const out: Record<string, PublicContact> = {};
  for (const d of data ?? []) {
    const phone = d.phone ? normalizeZimPhone(d.phone) ?? d.phone.trim() : null;
    const wa = d.whatsapp || d.phone;
    const whatsapp = wa ? (normalizeZimPhone(wa) ?? wa).replace(/\D/g, '') : null;
    out[d.id] = { phone, whatsapp: whatsapp || null, city: d.city };
  }
  return out;
}
