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
   - Redirect URLs: `http://localhost:3000/auth/callback**` plus the production Railway URL
5. **Google:**
   - In Google Cloud Console → APIs & Services → Credentials, create an *OAuth client ID* (type: Web application).
   - Authorised redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Paste the client ID and secret into Supabase → Authentication → Providers → Google, and enable it.
   - Fill in the OAuth consent screen (app name HEYLO, logo, support email).
6. **Email OTP:** in Authentication → Providers → Email, turn **Confirm email** on so signup sends a code. Add `{{ .Token }}` to both email templates in Authentication → Email Templates:
   - **Confirm signup** (also keep the link so it works when opened on another device):
     ```html
     <h2>Confirm your HEYLO email</h2>
     <p>Your verification code is <strong>{{ .Token }}</strong>.</p>
     <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirm email address</a></p>
     ```
   - **Magic Link** (used by passwordless login):
     ```html
     <h2>Your HEYLO sign-in code</h2>
     <p>Use this code to log in: <strong>{{ .Token }}</strong>.</p>
     <p><a href="{{ .ConfirmationURL }}">Sign in</a></p>
     ```
   Supabase's built-in email sender is rate-limited and meant for testing. Before launch, set up custom SMTP (for example Resend) in Authentication → SMTP Settings.

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: production build (also checks Cache Components rules)
- `npm run lint`: run ESLint
