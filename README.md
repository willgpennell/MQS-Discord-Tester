# MQS Web Frontend

Vite + React + TypeScript frontend for MQS. Discord (via Supabase) is the only sign-up/sign-in method.

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — from the Supabase project's API settings.
- `VITE_API_BASE_URL` — the Django backend's API root (defaults to `http://localhost:8000/api/v1`).

Supabase project prerequisites (see `MQS-Web-Backend`'s auth plan): Discord enabled as the only auth provider, redirect URL set to this app's origin.

```bash
npm run dev
```

## How auth works

`src/lib/supabase.ts` creates the Supabase client. `App.tsx` calls `supabase.auth.signInWithOAuth({ provider: 'discord' })`, which redirects to Discord and back through Supabase — Supabase issues the session entirely client-side, no backend involvement in the OAuth exchange itself.

Once signed in, the app sends the Supabase access token as a `Bearer` header to the Django backend (`src/lib/api.ts`) to fetch/sync the user's profile (Discord guild membership + roles).
