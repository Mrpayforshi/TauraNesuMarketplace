import { createAdminClient } from './supabase';

/**
 * What a buyer may see about a dealer: the city, nothing else. No name and no
 * numbers, because buyers enquire through TauraNesu. Server-side only (uses the
 * service role because the dealers table has no public read policy).
 */
export interface PublicContact {
  city: string | null;
}

export async function getPublicContacts(
  dealerIds: (string | null | undefined)[]
): Promise<Record<string, PublicContact>> {
  const ids = Array.from(new Set(dealerIds.filter((id): id is string => !!id)));
  if (ids.length === 0) return {};

  const { data, error } = await createAdminClient()
    .from('dealers')
    .select('id, city')
    .in('id', ids)
    .eq('status', 'active');

  if (error) {
    console.error('getPublicContacts error:', error.message);
    return {};
  }

  const out: Record<string, PublicContact> = {};
  for (const d of data ?? []) out[d.id] = { city: d.city };
  return out;
}
