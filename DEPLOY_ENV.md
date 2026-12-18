# Deployment environment

## Required by the app

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL used by the public anon client.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key; browser-visible and protected by RLS.
- `NEXT_PUBLIC_SITE_URL` — Canonical HTTP(S) origin used for metadata, robots, and the sitemap.

## Platform-provided

- `NODE_ENV` — Set by Next.js during build and runtime.
- `VERCEL_URL` — Optional Vercel-provided hostname fallback. Set `NEXT_PUBLIC_SITE_URL` on Netlify instead.

## Local thumbnail tooling only

- `SUPABASE_SERVICE_ROLE_KEY` — Secret used only by `scripts/generate-thumbnails.mjs`; do not configure it in the deployed app.
- `SUPABASE_URL` — Optional Supabase URL override for the local thumbnail script.
