# HEYLO

Marketplace for personalised video messages from Pakistani stars. Architecture and decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values (see below)
npm run dev
```

Open http://localhost:3000. The landing page works without Supabase. Login and signup need the setup below.

## Supabase and Google sign-in setup (one-time)

1. **Create the project** at supabase.com, in the region closest to Pakistan (Mumbai, `ap-south-1`).
2. **Load the database:**
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   `db push` doesn't run `supabase/seed.sql`, so paste that file into the Supabase SQL editor once to add the categories.
3. **Env vars:** in Project Settings → API Keys, copy the project URL and the publishable key into `.env.local`.
4. **Auth URLs:** in Authentication → URL Configuration:
   - Site URL: `http://localhost:3000` (the real domain in production)
   - Redirect URLs: `http://localhost:3000/auth/callback**` plus the production and Vercel preview equivalents
5. **Google:**
   - In Google Cloud Console → APIs & Services → Credentials, create an *OAuth client ID* (type: Web application).
   - Authorised redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Paste the client ID and secret into Supabase → Authentication → Providers → Google, and enable it.
   - Fill in the OAuth consent screen (app name HEYLO, logo, support email).
6. **Confirmation email** (recommended, so links work when opened on another device). In Authentication → Email Templates → Confirm signup, change the link to:
   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirm your email</a>
   ```
   Supabase's built-in email sender is rate-limited and meant for testing. Before launch, set up custom SMTP (for example Resend) in Authentication → SMTP Settings.

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: production build (also checks Cache Components rules)
- `npm run lint`: run ESLint
