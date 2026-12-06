-- Local development only. Never use --include-seed with a production db push.
insert into public.bookstores (id, city_id, slug, name, neighborhood, address, latitude, longitude, publication_status) values
  ('b0000000-0000-4000-8000-000000000001', 'c1700000-0000-4000-8000-000000000001', 'sg-paper-garden', 'The Paper Garden (sample)', 'Tiong Bahru', 'Sample listing · Tiong Bahru', 1.2847, 103.8318, 'published'),
  ('b0000000-0000-4000-8000-000000000002', 'c1700000-0000-4000-8000-000000000001', 'sg-moonlit-pages', 'Moonlit Pages (sample)', 'Kampong Glam', 'Sample listing · Kampong Glam', 1.3021, 103.8594, 'published'),
  ('b0000000-0000-4000-8000-000000000003', 'c1700000-0000-4000-8000-000000000001', 'sg-little-comet', 'Little Comet Books (sample)', 'Bras Basah', 'Sample listing · Bras Basah', 1.2973, 103.8519, 'published'),
  ('b0000000-0000-4000-8000-000000000004', 'c1700000-0000-4000-8000-000000000002', 'ny-paper-moon', 'Paper Moon Books (sample)', 'East Village', 'Sample listing · East Village', 40.7265, -73.9815, 'published'),
  ('b0000000-0000-4000-8000-000000000005', 'c1700000-0000-4000-8000-000000000002', 'ny-orbit-books', 'Orbit & Oak (sample)', 'Brooklyn', 'Sample listing · Brooklyn', 40.6892, -73.9798, 'published'),
  ('b0000000-0000-4000-8000-000000000006', 'c1700000-0000-4000-8000-000000000002', 'ny-story-nook', 'The Story Nook (sample)', 'Upper West Side', 'Sample listing · Upper West Side', 40.787, -73.9754, 'published'),
  ('b0000000-0000-4000-8000-000000000007', 'c1700000-0000-4000-8000-000000000003', 'chi-softcover', 'Softcover Social (sample)', 'Wicker Park', 'Sample listing · Wicker Park', 41.9088, -87.6796, 'published'),
  ('b0000000-0000-4000-8000-000000000008', 'c1700000-0000-4000-8000-000000000003', 'chi-north-star', 'North Star Books (sample)', 'Andersonville', 'Sample listing · Andersonville', 41.9795, -87.6684, 'published'),
  ('b0000000-0000-4000-8000-000000000009', 'c1700000-0000-4000-8000-000000000003', 'chi-sunbeam', 'Sunbeam Storyshop (sample)', 'Logan Square', 'Sample listing · Logan Square', 41.9231, -87.7093, 'published')
on conflict (id) do nothing;

with fixture_tags (bookstore_id, category, slug) as (values
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'selection', 'used-books'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'selection', 'local-authors'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'selection', 'art-design'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'atmosphere', 'browse'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'experience', 'staff-picks'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'experience', 'cafe'),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'practical', 'budget'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'selection', 'sci-fi'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'selection', 'zines'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'selection', 'local-authors'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'atmosphere', 'quiet'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'experience', 'book-club'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'practical', 'open-late'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'selection', 'kids-books'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'selection', 'romance'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'selection', 'art-design'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'atmosphere', 'bright'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'atmosphere', 'spacious'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'experience', 'cafe'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'practical', 'accessible'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'selection', 'used-books'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'selection', 'zines'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'selection', 'local-authors'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'atmosphere', 'browse'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'experience', 'staff-picks'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'practical', 'budget'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'practical', 'open-late'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'selection', 'sci-fi'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'selection', 'art-design'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'selection', 'romance'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'atmosphere', 'bright'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'atmosphere', 'spacious'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'experience', 'book-club'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'experience', 'cafe'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'practical', 'accessible'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'selection', 'kids-books'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'selection', 'local-authors'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'atmosphere', 'quiet'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'experience', 'staff-picks'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'practical', 'accessible'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'selection', 'used-books'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'selection', 'romance'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'selection', 'zines'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'atmosphere', 'browse'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'experience', 'book-club'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'experience', 'cafe'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'practical', 'budget'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'practical', 'open-late'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'selection', 'sci-fi'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'selection', 'local-authors'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'selection', 'art-design'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'atmosphere', 'quiet'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'atmosphere', 'spacious'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'experience', 'staff-picks'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'practical', 'accessible'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'selection', 'kids-books'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'selection', 'romance'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'selection', 'used-books'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'atmosphere', 'bright'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'atmosphere', 'cozy'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'experience', 'events'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'experience', 'cafe'),
  ('b0000000-0000-4000-8000-000000000009'::uuid, 'practical', 'budget')
)
insert into public.bookstore_tags (bookstore_id, tag_id)
select f.bookstore_id, t.id from fixture_tags f join public.tags t using (category, slug)
on conflict (bookstore_id, tag_id) do nothing;

-- Synthetic accounts for local tests only. Production admins are provisioned by
-- invite and confirmed Auth UUID, not by inserting production accounts here.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token,
  recovery_token, email_change, email_change_token_new, email_change_token_current, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', f.id::uuid, 'authenticated', 'authenticated',
  f.email, extensions.crypt(f.password, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
  '', '', '', '', '', ''
from (values
  ('10000000-0000-4000-8000-000000000001', 'admin@bookloop.test', 'Bookloop-local-admin-123!'),
  ('10000000-0000-4000-8000-000000000002', 'reader@bookloop.test', 'Bookloop-local-reader-123!')
) f (id, email, password)
on conflict (id) do nothing;

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id, u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002')
on conflict (provider_id, provider) do nothing;

insert into public.users (id, display_name, role)
values ('10000000-0000-4000-8000-000000000001', 'Local Bookloop Admin', 'admin')
on conflict (id) do nothing;
