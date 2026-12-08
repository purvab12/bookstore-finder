begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(27);

-- Use local fixture identities for realistic Auth IDs. All mutations below roll back.
select is((select count(*) from public.bookstores where name like '%(sample)'), 9::bigint, 'nine local fixture stores');
select is((select count(*) from public.cities), 3::bigint, 'all launch cities');

insert into public.bookstores (id, city_id, slug, name) values
  ('b0000000-0000-4000-8000-000000000099', 'c1700000-0000-4000-8000-000000000001', 'private-rls-test', 'Private RLS Test');
insert into public.bookstore_tags (bookstore_id, tag_id)
select 'b0000000-0000-4000-8000-000000000099', id from public.tags where category='selection' and slug='used-books';
insert into public.bookstore_photos (bookstore_id, alt_text, publication_status) values
  ('b0000000-0000-4000-8000-000000000099', 'Approved but attached to draft store', 'published'),
  ('b0000000-0000-4000-8000-000000000001', 'Draft attached to live store', 'draft');
insert into public.owner_spotlights (bookstore_id, headline, publication_status) values
  ('b0000000-0000-4000-8000-000000000099', 'Hidden attached spotlight', 'published'),
  ('b0000000-0000-4000-8000-000000000001', 'Hidden draft interview', 'draft');
insert into public.events (bookstore_id, city_id, title, event_type, venue_timezone, publication_status) values
  ('b0000000-0000-4000-8000-000000000099', 'c1700000-0000-4000-8000-000000000001', 'Hidden attached event', 'reading', 'Asia/Singapore', 'published');
insert into storage.objects (bucket_id, name) values ('bookloop-drafts', 'rls-test-private.png');

set local role anon;
select is((select count(*) from public.bookstores), 9::bigint, 'anon sees only published shops');
select is((select count(*) from public.bookstore_tags where bookstore_id='b0000000-0000-4000-8000-000000000099'), 0::bigint, 'anon cannot read draft shop tags');
select is((select count(*) from public.bookstore_photos), 0::bigint, 'anon cannot read draft photos or a draft shop photo');
select is((select count(*) from public.owner_spotlights), 0::bigint, 'anon cannot read draft spotlights or a draft shop spotlight');
select is((select count(*) from public.events), 0::bigint, 'anon cannot read events of a draft shop');
select is((select count(*) from storage.objects where bucket_id='bookloop-drafts' and name='rls-test-private.png'), 0::bigint, 'anon cannot read private storage objects');
select throws_ok(
  $$insert into public.bookstores(city_id, slug, name) values ('c1700000-0000-4000-8000-000000000001','unauthorized','Unauthorized')$$,
  '42501', null, 'anon cannot insert a shop'
);

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
select is(public.is_admin(), false, 'signing in does not grant admin');
select is((select count(*) from public.bookstores), 9::bigint, 'nonadmin cannot see drafts');
select is((select count(*) from storage.objects where bucket_id='bookloop-drafts' and name='rls-test-private.png'), 0::bigint, 'nonadmin cannot read private storage objects');
select throws_ok(
  $$insert into public.bookstores(city_id, slug, name) values ('c1700000-0000-4000-8000-000000000001','unauthorized','Unauthorized')$$,
  '42501', null, 'nonadmin cannot insert a shop'
);
select is_empty(
  $$update public.bookstores set name = 'bad edit' where slug='sg-paper-garden' returning id$$,
  'nonadmin update affects no rows'
);
select throws_ok(
  $$insert into public.users(id, display_name, role) values ('10000000-0000-4000-8000-000000000002', 'Self-promotion', 'admin')$$,
  '42501', null, 'nonadmin cannot grant own role'
);
select throws_ok(
  $$insert into storage.objects(bucket_id, name) values ('bookloop-drafts', 'nonadmin.png')$$,
  '42501', null, 'nonadmin cannot upload draft objects'
);

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select is(public.is_admin(), true, 'seeded admin is recognized');
select is((select count(*) from public.bookstores), 10::bigint, 'admin sees draft shop');
select is((select count(*) from storage.objects where bucket_id='bookloop-drafts' and name='rls-test-private.png'), 1::bigint, 'admin sees private storage objects');
select throws_ok(
  $$insert into public.users(id, display_name, role) values ('10000000-0000-4000-8000-000000000002', 'No role grant', 'admin')$$,
  '42501', null, 'admin cannot provision accounts through public API'
);
select throws_ok(
  $$update public.bookstores set publication_status='published' where slug='private-rls-test'$$,
  '23514', null, 'cannot publish without address and coordinates'
);
select lives_ok(
  $$update public.bookstores set publication_status='published', address='42 Test Lane', latitude=1.3, longitude=103.8 where slug='private-rls-test'$$,
  'admin can publish complete shop'
);

set local request.jwt.claim.sub = '';
set local role anon;
select is((select count(*) from public.bookstores where slug='private-rls-test' and published_at is not null), 1::bigint, 'new publication is immediately readable');
select is((select count(*) from public.bookstore_photos), 1::bigint, 'approved photo metadata becomes readable while draft stays hidden');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select lives_ok(
  $$update public.bookstores set publication_status='archived' where slug='private-rls-test'$$,
  'admin can archive a shop'
);
set local request.jwt.claim.sub = '';
set local role anon;
select is((select count(*) from public.bookstores where slug='private-rls-test'), 0::bigint, 'archived shop becomes private');
select is((select count(*) from public.bookstore_photos), 0::bigint, 'archiving parent hides photo metadata');

reset role;
select * from finish();
rollback;
