# mt5_web

Next.js dashboard for monitoring multiple MetaTrader 5 accounts. Reads
account snapshots, positions, trade history, alerts, EA performance, and
exposure data from Supabase, with live updates over Realtime.

## Setup

1. Install deps: `npm install`
2. Create your env file: `cp .env.local.example .env.local`, then fill in
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Apply database migrations against your Supabase project:
   ```bash
   psql "$DATABASE_URL" -f migrations/001_rls.sql
   ```
   (Or paste `migrations/001_rls.sql` into the Supabase SQL editor.)
4. Run the dev server: `npm run dev` and open <http://localhost:3000>.

## Auth

All routes are gated by Supabase Auth via `middleware.ts`. Before you can
log in you must create a user in your Supabase project — easiest path is
the Supabase dashboard (`Authentication → Users → Add user`). Email +
password are then accepted at `/login`. Sign out via the sidebar / mobile
drawer link.

## Build

```bash
npm run build
npm start
```

The MT5 logger writes to Supabase using a service-role key from its own
server-side environment; the dashboard only ever uses the public anon key,
and RLS keeps unauthenticated callers out.
