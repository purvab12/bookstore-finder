# Bookloop directory and profiles implementation plan

## Decision and scope

Use Supabase for Postgres, editor authentication, and photo storage. Use Vercel to host the application. First connect the existing HTML, CSS, JavaScript, and Leaflet map to database records on a preview. Then build public profiles and the editor workspace in Next.js with TypeScript, reusing the existing styling, filter logic, and bookshop pins. Keep GitHub Pages live until the new site passes acceptance checks.

Postgres fits because branches, cities, tags, spotlights, and events have relationships the database can enforce. Supabase bundles the database API, Auth, and Storage. Neon is a reasonable Postgres alternative if we want to assemble those pieces separately. Firestore is document-oriented and would move more relationship management into application code. React is not required for the database migration. Next.js earns its place later through server-rendered profile routes and reusable editor forms.

The feature branch keeps the original GitHub Pages site intact and integrates database reads into the new Next.js directory for local verification. The legacy directory remains a rollback target, not a second interface to the live database. See the [README](README.md) for the local test sequence.

## How the components connect

```text
GitHub repository ──> Vercel build ──> preview or production site
                         │
Visitor ──> Directory and profile routes ──> Supabase Data API ──> Postgres
                 │                                public reads of published rows
                 └──> Leaflet map in browser      same results as directory list

Editor ──> /admin ──> Supabase Auth ──> individual email/password session
              │
              ├──> server actions ──> Data API with editor session ──> Postgres
              │                       admin role checked by database policies
              └──> Supabase Storage ──> private draft photos / public approved photos
```

On the first preview, the static directory can read the Data API directly with a publishable key and no editor session. In Next.js, public routes fetch with an anonymous scoped client so an editor's cookie cannot reveal drafts on a public route. Admin routes and mutations use a separate session-aware client. Use the editor's session for writes so database row-level security (RLS) still applies. Never ship a service-role key or database password to the browser. Leaflet stays client-side, and the text list works even when the map does not load.

## Proposed database schema

Use UUID primary keys unless otherwise stated, `timestamptz` for actual instants, and foreign keys for relationships. Commit numbered SQL migrations and development seed data separately. Unknown facts stay null rather than being invented.

| Table | Fields and constraints |
|---|---|
| `cities` | `id`, unique `slug`, `name`, `country_code`, `default_timezone`. Seed Singapore (`Asia/Singapore`), New York City (`America/New_York`), and Chicago (`America/Chicago`). |
| `bookstores` | `id`, `city_id` → cities, `slug`, `name`, `address`, `neighborhood`, `latitude`, `longitude`, `description`, `website_url`, `social_links` and `opening_hours` (validated JSON), `operating_status`, `publication_status`, `public_source_url`, `last_verified_at`, `published_at`, `created_at`, `updated_at`. Unique `(city_id, slug)`. One record per physical branch. Require a name, city, address, and valid coordinate pair before publishing. |
| `tags` | `id`, `category`, `slug`, `label`. Unique `(category, slug)`. |
| `bookstore_tags` | `bookstore_id` → bookstores and `tag_id` → tags. Composite primary key prevents duplicate assignments. |
| `bookstore_photos` | `id`, `bookstore_id` → bookstores, `draft_path`, optional `public_path`, `alt_text`, `credit`, `sort_order`, `publication_status`. Keep draft paths on editor-only records or in a separate private table, not in the public projection. |
| `owner_spotlights` | `id`, unique `bookstore_id` → bookstores, `headline`, `summary`, `story`, `subjects` and `book_picks` (validated arrays), optional `portrait_photo_id` → bookstore_photos, `interview_date`, `byline`, `publication_status`, `published_at`. Enforce that the portrait belongs to the same shop. Keep owner contact details and approval notes outside public records. |
| `public.users` | `id` → Supabase `auth.users.id` (primary key), `display_name`, `role`, `created_at`. Initially seed only Purva, Suzy, and Wen, all with `role = 'admin'`. Supabase Auth owns credentials. Browser clients cannot change roles. |
| `events` (next phase) | `id`, `bookstore_id` → organizing bookstore, `city_id` → venue city, `title`, `event_type`, `venue_name`, `venue_address`, `starts_at`, optional `ends_at`, `venue_timezone`, `source_url`, `rsvp_url`, `event_status`, `publication_status`. Validate the IANA timezone and end-after-start when both times are known. No invented start time. |

A city has many shops. Shops and tags are many-to-many. A shop has many photos and events and at most one spotlight for the first release. The event venue is independent of its organizing bookstore.

Use `draft`, `published`, and `archived` for publication, separately from real-world states such as `open`, `temporarily_closed`, and `permanently_closed`. Index published shops by city, assignments by tag, and published events by bookstore and start time. Once a slug is public, keep it stable or add a redirect for a deliberate change.

### Access and publishing

- Anonymous visitors can read published stores and their public assignments, photos, spotlights, and events only. A published child of an unpublished store must not be visible through direct queries. Private notes and draft paths are never part of public data.
- Signed-in users without a matching `public.users` row with `role = 'admin'` have the same content access as visitors. Disable open signup for the editor workspace and enforce the admin check on every content write in both the server and database.
- Keep draft photos in a private bucket and issue short-lived preview links to authorized editors. Copy only approved photos to public storage on publication. Remove public copies when withdrawing a photo if the goal is to stop serving it at its old URL. Test object access independently from database policies.
- For the first release, edits to an already published shop can go live on save. Initial drafts support private preview before publishing. Add separate revisions later if editors need to stage changes to a live profile without affecting it.

## Implementation order

1. **Schema and fixture import.** Add migrations, access policies, and a repeatable development seed for the nine fictional entries in `prototype-data.js`. Assign stable IDs and slugs, map the existing vibe categories, and verify repeated seeding does not duplicate records. Never seed the fictional listings into production.
2. **Static directory preview.** Put a small asynchronous data loader between the Data API and `app.js`. Normalize database rows to the existing rendering shape so filters and custom map pins keep working. Add loading, empty, and error states. Preserve the list if Leaflet fails and distinguish an unavailable database from no matching shops. Keep `events.js` unchanged at this step.
3. **One end-to-end profile and editor workflow.** Add Next.js routes at `/bookstores`, `/bookstores/[city]/[slug]`, and `/admin`. An editor can create a draft, adjust its map location, preview, publish, and archive. Profiles show hours, address, directions, website, social links, tags, and approved photos, with space for an optional spotlight. Unpublished profiles return a public 404. Start with uncached public database reads so publication shows without a deploy. Add caching only when needed, with invalidation after editor changes.
4. **Populate and launch.** Enter verified shops in all three launch cities with source links and verification dates. Run the checks below on Vercel Preview, then deploy production and switch the domain or public link. Preserve existing public URLs with redirects where paths change.
5. **Follow-on features.** Add owner spotlight editing and events with timezone labels, source/RSVP links, and a fix for the existing past-event filter. Keep “This month” as a calendar-month filter. Add URL-backed filters and an opt-in Near Me button that ranks shops in the browser without storing visitor location. Add Bookloop social links in the shared footer once handles are confirmed. Contact, newsletter, and scheduled discovery follow as separate work.

## Hosting and release sequence

| Environment | Site | Backend |
|---|---|---|
| Development | Local checkout | Local Supabase or a development project with fixtures |
| Preview | Vercel deployment from a feature branch or PR | Separate non-production Supabase project with test accounts and fixtures |
| Production | Vercel deployment from the production branch, normally `main` | Dedicated Supabase project with verified data and the three named admin accounts |

1. Create the non-production and production Supabase projects. Commit schema, policies, and seed scripts to Git. Apply migrations to non-production first, run permission tests, then apply the tested migrations to production. Don't run database migrations automatically on every preview build.
2. Import the GitHub repo into Vercel. Start with the static site settings for the first preview. When Next.js lands, point the project at the Next.js app and use the Next.js preset. Scope the Supabase URL and publishable key separately for Preview and Production. Static HTML needs its own public config or build-time injection. Next.js can use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Keep privileged credentials out of public variables and Git.
3. Configure Supabase Auth site and allowed redirect URLs for each environment. Use an approved preview site URL and the production domain for live accounts. Add password reset or invite callback routes before enabling those flows. Keep preview credentials and editor accounts separate from production. In production, provision only Purva, Suzy, and Wen as confirmed email-and-password users in Supabase Auth, then upsert one admin row per Auth UUID through a trusted provisioning step. Keep credentials out of Git.
4. Deploy a PR preview and run Playwright plus database authorization tests. Before routing traffic, confirm backups and keep production migrations backward-compatible with the previous deploy. If the app release fails, roll back the Vercel deployment or leave traffic on GitHub Pages. A Vercel rollback does not reverse a database migration.
5. After cutover, verify the live directory, profiles, editor login, and publishing. Retire the old GitHub Pages deployment only after the new site is stable.

## Acceptance checks

- An editor publishes one verified shop and a visitor finds it in the list and on the map, then opens its profile without a code deploy.
- A visitor and a signed-in non-editor cannot fetch drafts, associated unpublished content, or private photos, or change records. Archiving a shop removes it from the directory and returns a public 404.
- The seed is repeatable, Preview cannot write to production, and production does not contain fictional shops.
- The mobile list and profile work, existing vibe filter behavior is preserved, and the list remains usable with map requests blocked.
- For the events phase, verify timezone display in all three cities, including US daylight-saving transitions, and confirm that past events do not appear in upcoming results.

## References

- [Vercel deployment environments](https://vercel.com/docs/deployments/environments)
- [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase Auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
