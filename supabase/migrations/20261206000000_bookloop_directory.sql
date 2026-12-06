create type public.publication_status as enum ('draft', 'published', 'archived');
create type public.operating_status as enum ('unknown', 'open', 'temporarily_closed', 'permanently_closed');
create type public.event_status as enum ('scheduled', 'postponed', 'cancelled');
create type public.user_role as enum ('admin');

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  default_timezone text not null
);

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (btrim(display_name) <> ''),
  role public.user_role not null,
  created_at timestamptz not null default now()
);

-- A SECURITY DEFINER prevents the role check from recursively invoking the
-- users-table policy. The empty search path and fully qualified names constrain it.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create function public.valid_timezone(zone text) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = zone);
$$;
alter table public.cities add constraint cities_timezone_valid
  check (public.valid_timezone(default_timezone));

create table public.bookstores (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  address text,
  neighborhood text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  description text,
  website_url text check (website_url ~* '^https?://[^[:space:]]+$'),
  social_links jsonb not null default '{}' check (jsonb_typeof(social_links) = 'object'),
  opening_hours jsonb not null default '{}' check (jsonb_typeof(opening_hours) = 'object'),
  operating_status public.operating_status not null default 'unknown',
  publication_status public.publication_status not null default 'draft',
  public_source_url text check (public_source_url ~* '^https?://[^[:space:]]+$'),
  last_verified_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_id, slug),
  check ((latitude is null) = (longitude is null)),
  check (publication_status <> 'published' or
    (nullif(btrim(address), '') is not null and latitude is not null and longitude is not null))
);

create function public.track_publication() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.published_at := case when new.publication_status = 'published' then now() end;
  elsif new.publication_status = 'published' and old.publication_status <> 'published' then
    new.published_at := now();
  else
    new.published_at := old.published_at;
  end if;
  return new;
end;
$$;
create trigger bookstores_track_publication before insert or update on public.bookstores
  for each row execute function public.track_publication();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger bookstores_update_timestamp before update on public.bookstores
  for each row execute function public.touch_updated_at();

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('selection', 'atmosphere', 'experience', 'practical')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null check (btrim(label) <> ''),
  emoji text,
  unique (category, slug)
);

create table public.bookstore_tags (
  bookstore_id uuid not null references public.bookstores(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (bookstore_id, tag_id)
);

-- Drafts are addressed by UUID in the private bucket. No draft path or private
-- notes are exposed on the public table. public_path points to an approved copy.
create table public.bookstore_photos (
  id uuid primary key default gen_random_uuid(),
  bookstore_id uuid not null references public.bookstores(id) on delete cascade,
  alt_text text not null check (btrim(alt_text) <> ''),
  credit text,
  sort_order integer not null default 0 check (sort_order >= 0),
  publication_status public.publication_status not null default 'draft',
  public_path text generated always as (
    case when publication_status = 'published' then id::text end
  ) stored,
  unique (bookstore_id, id)
);

create table public.owner_spotlights (
  id uuid primary key default gen_random_uuid(),
  bookstore_id uuid not null unique references public.bookstores(id) on delete cascade,
  headline text not null check (btrim(headline) <> ''),
  summary text,
  story text,
  subjects jsonb not null default '[]' check (jsonb_typeof(subjects) = 'array'),
  book_picks jsonb not null default '[]' check (jsonb_typeof(book_picks) = 'array'),
  portrait_photo_id uuid,
  interview_date date,
  byline text,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  foreign key (bookstore_id, portrait_photo_id) references public.bookstore_photos(bookstore_id, id)
    on delete set null (portrait_photo_id)
);
create trigger owner_spotlights_track_publication before insert or update on public.owner_spotlights
  for each row execute function public.track_publication();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  bookstore_id uuid not null references public.bookstores(id) on delete cascade,
  city_id uuid not null references public.cities(id),
  title text not null check (btrim(title) <> ''),
  event_type text not null check (btrim(event_type) <> ''),
  venue_name text,
  venue_address text,
  starts_at timestamptz,
  ends_at timestamptz,
  venue_timezone text not null check (public.valid_timezone(venue_timezone)),
  source_url text check (source_url ~* '^https?://[^[:space:]]+$'),
  rsvp_url text check (rsvp_url ~* '^https?://[^[:space:]]+$'),
  event_status public.event_status not null default 'scheduled',
  publication_status public.publication_status not null default 'draft',
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create index bookstores_published_city_idx on public.bookstores (city_id, name) where publication_status = 'published';
create index bookstore_tags_tag_idx on public.bookstore_tags (tag_id, bookstore_id);
create index bookstore_photos_shop_order_idx on public.bookstore_photos (bookstore_id, sort_order);
create index events_published_bookstore_start_idx on public.events (bookstore_id, starts_at) where publication_status = 'published';

alter table public.cities enable row level security;
alter table public.users enable row level security;
alter table public.bookstores enable row level security;
alter table public.tags enable row level security;
alter table public.bookstore_tags enable row level security;
alter table public.bookstore_photos enable row level security;
alter table public.owner_spotlights enable row level security;
alter table public.events enable row level security;

revoke all on public.cities, public.users, public.bookstores, public.tags, public.bookstore_tags,
  public.bookstore_photos, public.owner_spotlights, public.events from public, anon, authenticated;
grant select on public.cities, public.bookstores, public.tags, public.bookstore_tags,
  public.bookstore_photos, public.owner_spotlights, public.events to anon, authenticated;
grant select on public.users to authenticated;
grant insert, update, delete on public.bookstores, public.tags, public.bookstore_tags,
  public.bookstore_photos, public.owner_spotlights, public.events to authenticated;
grant all on public.cities, public.users, public.bookstores, public.tags, public.bookstore_tags,
  public.bookstore_photos, public.owner_spotlights, public.events to service_role;

create policy cities_read on public.cities for select to anon, authenticated using (true);
create policy tags_read on public.tags for select to anon, authenticated using (true);
create policy users_read_self on public.users for select to authenticated
  using (id = (select auth.uid()));
create policy bookstores_published on public.bookstores for select to anon, authenticated
  using (publication_status = 'published');
create policy bookstore_tags_published on public.bookstore_tags for select to anon, authenticated
  using (exists (select from public.bookstores s where s.id = bookstore_id and s.publication_status = 'published'));
create policy bookstore_photos_published on public.bookstore_photos for select to anon, authenticated
  using (publication_status = 'published' and exists (
    select from public.bookstores s where s.id = bookstore_id and s.publication_status = 'published'
  ));
create policy spotlights_published on public.owner_spotlights for select to anon, authenticated
  using (publication_status = 'published' and exists (
    select from public.bookstores s where s.id = bookstore_id and s.publication_status = 'published'
  ));
create policy events_published on public.events for select to anon, authenticated
  using (publication_status = 'published' and exists (
    select from public.bookstores s where s.id = bookstore_id and s.publication_status = 'published'
  ));

create policy bookstores_admin on public.bookstores for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy tags_admin on public.tags for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy bookstore_tags_admin on public.bookstore_tags for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy bookstore_photos_admin on public.bookstore_photos for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy spotlights_admin on public.owner_spotlights for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy events_admin on public.events for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('bookloop-drafts', 'bookloop-drafts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('bookloop-public', 'bookloop-public', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy bookloop_storage_admin on storage.objects for all to authenticated
  using (bucket_id in ('bookloop-drafts', 'bookloop-public') and (select public.is_admin()))
  with check (bucket_id in ('bookloop-drafts', 'bookloop-public') and (select public.is_admin()));

-- Lookup data is safe for every environment. Sample shops are seeded separately.
insert into public.cities (id, slug, name, country_code, default_timezone) values
  ('c1700000-0000-4000-8000-000000000001', 'singapore', 'Singapore', 'SG', 'Asia/Singapore'),
  ('c1700000-0000-4000-8000-000000000002', 'new-york', 'New York City', 'US', 'America/New_York'),
  ('c1700000-0000-4000-8000-000000000003', 'chicago', 'Chicago', 'US', 'America/Chicago');

insert into public.tags (category, slug, label, emoji) values
  ('selection', 'used-books', 'Used books', '♻️'),
  ('selection', 'sci-fi', 'Sci-fi & fantasy', '🚀'),
  ('selection', 'romance', 'Romance', '💌'),
  ('selection', 'local-authors', 'Local authors', '✍️'),
  ('selection', 'art-design', 'Art & design', '🎨'),
  ('selection', 'kids-books', 'Kids’ books', '🧸'),
  ('selection', 'zines', 'Zines & small press', '📰'),
  ('atmosphere', 'cozy', 'Cozy', '🧣'),
  ('atmosphere', 'quiet', 'Quiet', '🤫'),
  ('atmosphere', 'bright', 'Bright', '☀️'),
  ('atmosphere', 'browse', 'Browse for hours', '🌀'),
  ('atmosphere', 'spacious', 'Room to roam', '🌿'),
  ('experience', 'staff-picks', 'Great staff picks', '💬'),
  ('experience', 'events', 'Author events', '🎤'),
  ('experience', 'book-club', 'Book clubs', '👯'),
  ('experience', 'cafe', 'Café', '☕'),
  ('practical', 'budget', 'Budget-friendly', '🪙'),
  ('practical', 'accessible', 'Access info', '♿'),
  ('practical', 'open-late', 'Open late', '🌙');
