This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Production deployment and security

Before deploying:

1. Provision the Supabase `products` and `settings` tables and their baseline
   columns. Their original schema is not included in this repository, so a new
   Supabase project cannot be provisioned from the checked-in migrations alone.
2. Apply the SQL files in filename order. Apply
   `supabase/migrations/20261210_admin_access.sql` before migrations that use
   `public.is_admin()`, and apply
   `supabase/migrations/20261218_security_hardening.sql` after the orders,
   product pricing, and stock-status migrations.
3. Assign administrator accounts trusted Supabase Auth `app_metadata` with
   `{"role":"admin"}` using the Supabase Dashboard or a server-side
   service-role process. Never set this claim from the browser or
   `user_metadata`. Sign out and back in after changing the claim so the JWT
   refreshes.
4. Configure `NEXT_PUBLIC_SITE_URL` as the full canonical HTTPS origin, for
   example `https://www.example.com`. Production builds require this unless
   the host provides `VERCEL_URL`.
5. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in
   the deployment platform. These are public client credentials; never expose
   a Supabase service-role key through a `NEXT_PUBLIC_` variable.
6. Before release, run `npm ci`, `npm run lint`, `npx tsc --noEmit`,
   `npm run build`, and `npm audit --omit=dev`. Confirm the deployed database
   rejects anonymous writes to `products` and `settings`, and accepts order
   creation only through the validated `create_order` RPC.
7. After the domain is live, verify it in Google Search Console, submit
   `/sitemap.xml`, and keep the business address, phone, and opening hours
   consistent with the Google Business Profile.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
