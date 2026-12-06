<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Bookloop codebase

Bookloop is an independent bookstore finder for Singapore, New York City, and Chicago. The database-backed app uses Next.js App Router, TypeScript, Supabase, and Leaflet. The original static site is maintained separately during the transition.

| Where | What to change there |
| --- | --- |
| `app/bookstores/` | Public directory at `/bookstores` and profiles at `/bookstores/[city]/[slug]`. |
| `app/admin/` | Team sign-in, bookstore editor, private preview, and server actions for saves, publication, and photo uploads. |
| `app/components/` | Shared profile and directory UI, including browser-only Leaflet maps, custom pins, and opt-in location sorting. |
| `app/layout.tsx`, `app/bookloop.css`, `styles.css` | Shared Next.js layout, app-specific styles, and styles inherited from the static site. |
| `lib/` | Supabase client setup (`supabase.ts`), catalog queries (`catalog.ts`), profile extras (`profile.ts`), shared models (`models.ts`), and editor input validation (`admin-fields.ts`). `proxy.ts` refreshes admin session cookies. |
| `supabase/` | Local config, versioned SQL migrations, development fixtures, and database tests. See `supabase/README.md` for provisioning. |
| `e2e/`, `playwright.config.ts` | Chromium tests for public browsing, permissions, and the admin publishing workflow. Playwright starts Next.js, not Supabase. |
| Root `index.html`, `about.html`, `events.html`, `app.js`, `events.js`, `prototype-data.js` | Legacy GitHub Pages site. `scripts/stage-legacy.mjs` copies the legacy About and Events pages and their assets into `public/` before Next.js dev or build. Edit the source files, not the generated copies. |

### Data and access boundaries

- Public routes query Supabase anonymously so an editor session cannot expose drafts on a public page. Admin actions use the signed-in user's session. PostgreSQL row-level security checks the `admin` role in `public.users`, which links to `auth.users`.
- Postgres is the source of truth for the new directory. `prototype-data.js` is legacy sample data, and `supabase/seed.sql` is local-only. If sample listings change, check seed parity with `node scripts/check-seed.mjs`.
- Keep draft photos private and publish only approved copies. Use the local API URL and publishable key in `.env.local`. Never commit environment files, privileged keys, or secrets from generated Supabase state such as `supabase/.temp/`.

### Local checks

Use Node.js 22 and follow `README.md` for setup. If the CLI is not installed globally, use `npx supabase` in place of `supabase`. Run `npm run typecheck` and `npm run build` for app changes. With local Supabase running, use `npx supabase test db` for database policies and `npm run test:e2e` for browser flows. Stop any dev server on port 3000 before Playwright starts its own. See `DATABASE_IMPLEMENTATION_PLAN.md` for the schema and hosting design.
