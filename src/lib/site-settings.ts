import { createServerClient } from './supabase';

export interface SiteSettings {
  contact_phone: string | null;
  whatsapp: string | null;
  contact_email: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  footer_tagline: string | null;
}

export const SETTING_KEYS = [
  'contact_phone', 'whatsapp', 'contact_email', 'facebook_url', 'instagram_url', 'footer_tagline',
] as const;

export async function getSiteSettings(): Promise<SiteSettings> {
  const { data, error } = await createServerClient()
    .from('site_settings')
    .select(SETTING_KEYS.join(', '))
    .eq('id', 1)
    .maybeSingle();
  if (error) console.error('getSiteSettings error:', error.message);
  return (data as unknown as SiteSettings) ?? {
    contact_phone: null, whatsapp: null, contact_email: null,
    facebook_url: null, instagram_url: null, footer_tagline: null,
  };
}

export const waDigits = (value: string | null) => (value ? value.replace(/\D/g, '') : '');
