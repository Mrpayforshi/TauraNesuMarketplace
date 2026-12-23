-- Applied to Supabase before the admin-controls branch is merged. Safe for the current live code.

alter table public.dealers add column if not exists whatsapp text;

-- Dealers may edit their own contact details only. Admin routes use the service role.
revoke update on public.dealers from anon, authenticated;
grant update (contact_name, phone, city) on public.dealers to authenticated;

-- Signed-in dealers cannot publish a listing or move it to another dealer.
create or replace function public.guard_dealer_listing_write()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending_review') then
      raise exception 'Listings need admin review before they can be published';
    end if;
    new.published_at := null;
  else
    if new.dealer_id is distinct from old.dealer_id then
      raise exception 'A listing cannot be moved to another dealer';
    end if;
    if new.status is distinct from old.status
       and new.status not in ('draft', 'pending_review', 'sold', 'archived', 'deleted') then
      raise exception 'Only an admin can publish a listing';
    end if;
    new.published_at := old.published_at;
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_dealer_listing_write on public.listings;
create trigger trg_guard_dealer_listing_write
  before insert or update on public.listings
  for each row execute function public.guard_dealer_listing_write();

-- One row of site-wide details, edited from the admin panel.
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  contact_phone text,
  whatsapp text,
  contact_email text,
  facebook_url text,
  instagram_url text,
  footer_tagline text,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings" on public.site_settings for select using (true);
revoke insert, update, delete on public.site_settings from anon, authenticated;
insert into public.site_settings (id, whatsapp, footer_tagline)
values (1, '+263771982479', 'Zimbabwe''s trusted car marketplace.')
on conflict (id) do nothing;

-- Daily view counts. No policies: only the server (service role) reads or writes.
create table if not exists public.listing_views (
  listing_id uuid not null references public.listings(id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (listing_id, day)
);
alter table public.listing_views enable row level security;

create or replace function public.record_listing_view(p_listing uuid)
returns void language sql set search_path = public as $$
  insert into public.listing_views (listing_id, day, views)
  values (p_listing, current_date, 1)
  on conflict (listing_id, day) do update set views = public.listing_views.views + 1;
$$;
revoke execute on function public.record_listing_view(uuid) from public, anon, authenticated;
grant execute on function public.record_listing_view(uuid) to service_role;
