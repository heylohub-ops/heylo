# HEYLO Architecture

HEYLO is a marketplace where fans in Pakistan book personalised video messages from talent (actors, creators, singers, cricketers, comedians, sports stars, hosts). This doc is the shared map for the dev team. When a decision changes, update this file in the same PR.

Schema source of truth: [`supabase/migrations/20261128000000_initial_schema.sql`](../supabase/migrations/20261128000000_initial_schema.sql).

---

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript, `cacheComponents: true`) | Server Components and Server Actions keep secrets and pricing on the server. Cache Components give us a static shell for marketing pages, with dynamic parts streamed in. |
| Styling | Tailwind CSS v4 | Fast to build with, and the design tokens live in CSS. |
| Database | Supabase Postgres | Relational data (bookings, money, ledger) with RLS for row-level authorisation. |
| Auth | Supabase Auth: email, Google, phone OTP | Phone OTP matters in Pakistan. Users map 1:1 to `profiles`. |
| File storage | Supabase Storage | Private bucket plus signed URLs for delivered videos, public buckets for avatars and samples. |
| Realtime | Supabase Realtime | Live booking-status updates in `/orders/[id]` and `/studio/requests`. |
| Background jobs | Supabase Edge Functions plus scheduled triggers (pg_cron) | Expiring overdue bookings, auto-completing deliveries, sending email. |
| Validation and forms | Zod + React 19 `useActionState` (React Hook Form only for large multi-step forms) | One schema per form, used on both the client and the server action. Forms post to server actions, so they work before JS loads. |
| Email | Resend (React Email templates) | Simple API with good deliverability. |
| Payments | `PaymentProvider` interface (gateway TBD: Safepay, JazzCash or easypaisa; Stripe later) | Lets us choose or switch gateways without touching booking logic. |
| Hosting | Railway | Managed container hosting for the Next.js server. |

---

## 2. Route map

```
src/app/
  (marketing)/                 public, mostly static shell + cached data
    page.tsx                   /                  landing
    browse/                    /browse            search + filters
    c/[category]/              /c/actors ...      category listing
    t/[slug]/                  /t/<talent-slug>   talent profile, services, samples, reviews
    book/[slug]/               /book/<slug>       booking form + checkout (auth required at submit)
  (auth)/
    login/  signup/            email code or password sign-in, Google; signup verifies email with OTP
    join/                      /join              creator signup (static; signed-in users go to /join/apply)
    join/apply/                /join/apply        creator application -> talents row (pending_review)
    auth/callback/             Google (?code) and email-confirmation (?token_hash) callback route handler
  (account)/                   role: any signed-in user
    orders/                    /orders            order history + statuses
    orders/[id]/               /orders/<id>       timeline, watch/download video, review, support
    settings/                  /settings
  studio/                      role: talent
    requests/                  incoming bookings (accept / decline)
    deliveries/                upload + manage delivered videos
    services/                  prices, delivery windows, urgent tier, availability
    earnings/                  ledger balance + payouts
    profile/                   bio, avatar, samples, categories
    promote/                   social post generator (image route renders the PNG with the creator's photo)
  admin/                       role: admin
    talents/  users/  bookings/  payments/  payouts/  support/  settings/
  api/
    webhooks/payments/[provider]/route.ts   gateway callbacks (POST)
```

Access control happens in layers:
1. `src/proxy.ts` (Next 16's renamed middleware) refreshes the Supabase session and does a cheap redirect of signed-out users away from `/orders`, `/studio` and `/admin`.
2. The layouts of `(account)`, `studio` and `admin` check the role on the server through `getCurrentUser()`. Under Cache Components this sits inside `<Suspense>` (see `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`).
3. RLS is the final gate. Never depend on the UI or the proxy alone.

---

## 3. Folder structure

```
src/
  app/                     routes only: thin pages that compose features
  components/
    ui/                    primitives (button, input, dialog, badge): no data access
    landing/               landing-page sections
    shared/                cross-feature pieces (logo, container, talent-card)
  features/<module>/
    components/            module UI
    actions/               server actions ('use server'): validate (Zod) -> authorise -> write
    queries/               server-only reads (Supabase server client), cached where possible
    schemas/               Zod schemas + inferred types, shared by client and server
  lib/
    supabase/              server.ts (cookie session), client.ts (browser), admin.ts (service role, server-only)
    payments/              PaymentProvider interface, providers/<name>.ts, registry
    email/                 Resend client + templates
  config/                  site config, feature flags, constants
  data/                    static/mock data (landing page until real data exists)
supabase/
  migrations/              timestamped SQL, never edit an applied migration
  seed.sql                 local seed (categories, settings)
docs/
```

Rules:
- A feature may import from `lib`, `components` and `config`, and from another feature's `schemas` or `queries` only. Do not import another feature's actions or components; lift shared pieces into `components/shared`.
- `lib/supabase/admin.ts` imports `server-only`, and only server actions, route handlers and Edge Functions use it.
- Prices, fees and status changes are always computed on the server. The client sends IDs and form text, never amounts.

---

## 4. Modules (`src/features/*`)

| Module | Owns |
|---|---|
| `auth` | Sign-in/up flows, session helpers, `getCurrentUser()`, role guards |
| `talents` | Public profiles, browse/search, categories, samples, talent onboarding/application |
| `services` | Talent offerings, pricing, delivery windows, availability |
| `bookings` | Booking form, pricing calc, state transitions, order timeline |
| `payments` | Checkout, webhook handling, refunds (uses `lib/payments`) |
| `deliveries` | Upload, playback, download of videos |
| `reviews` | Ratings, review moderation |
| `payouts` | Ledger, balances, payout batches |
| `support` | Tickets |
| `notifications` | Email (and later SMS/WhatsApp) dispatch on booking events |
| `admin` | Admin-only tables, filters, bulk actions (composes other modules' queries) |

---

## 5. Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending_payment
    pending_payment --> paid: gateway webhook OK
    pending_payment --> cancelled
    pending_payment --> expired: unpaid timeout

    paid --> accepted: talent accepts
    paid --> declined: talent declines
    paid --> expired: past due_at
    paid --> cancelled

    accepted --> in_progress
    accepted --> delivered
    in_progress --> delivered: video uploaded
    accepted --> expired
    in_progress --> expired
    accepted --> cancelled
    in_progress --> cancelled

    delivered --> completed: customer confirms / auto after N h
    delivered --> disputed: customer reports issue
    disputed --> completed: admin resolves for talent
    disputed --> refunded: admin resolves for customer

    declined --> refunded
    expired --> refunded
    cancelled --> refunded

    completed --> [*]
    refunded --> [*]
```

How the transitions are driven today:

| Step | Who | How |
|---|---|---|
| Create order | Customer at `/book/<slug>` | `placeOrderAction` (`src/features/booking/actions.ts`) → `customer_create_booking()` RPC. Price, coupon, commission and delivery window are computed in SQL from the `services` row. |
| `pending_payment → paid` | System | Until a gateway exists, `platform_settings.test_payments_enabled` (admin toggle in `/admin/settings`) makes the RPC record a `provider = 'test'` payment and mark the order paid right away. **Turn it off before launch.** With it off, orders stay `pending_payment` until a gateway webhook or an admin marks them paid. |
| Accept / decline, deliver | Creator in `/studio/requests`, `/studio/deliveries` | `talent_respond_to_booking()`, `talent_deliver_booking()` |
| Complete, dispute, cancel, review | Customer in `/orders/<id>` | `customer_complete_booking()`, `customer_dispute_booking()`, `customer_cancel_booking()`, `reviews` insert |
| Expire / auto-complete | System | `run_booking_housekeeping()` every 15 min via pg_cron: unpaid > 1 h and overdue orders expire, delivered orders complete after `auto_complete_hours`. |
| Refunds, dispute resolution | Admin in `/admin/bookings` | `updateBookingStatus` |

The public site lists approved creators from Supabase (`src/features/catalogue/queries.ts`, cache tag `talents`) ahead of the demo catalogue in `src/data/mock.ts`. Demo stars are marked `demo: true` and can't be booked.

- The allowed transitions are stored as **data** in `booking_transitions` and enforced by the `bookings_before_update` trigger. Changing the state machine means inserting or deleting rows in a migration, with no code change.
- The trigger sets `paid_at`, `due_at = paid_at + delivery_minutes`, `accepted_at`, `delivered_at`, `completed_at` and `closed_at`.
- Every status change writes a `booking_events` row (audit trail).
- `completed` posts the talent's earning to `ledger_entries`. **Commission is earned only on completed bookings.**
- Scheduled jobs: expire bookings that are overdue (`status in (paid, accepted, in_progress) and due_at < now()`) or unpaid, refund them, and auto-complete `delivered` bookings after `platform_settings.auto_complete_hours`.
- Urgent tier: a service row with `is_urgent = true` and `delivery_minutes` between 1 and 60. It has its own price, so no multiplier is hard-coded.

---

## 6. Payments

Customers pay for orders from a **HEYLO wallet**, which they fund through **Safepay**'s hosted checkout. Migration: `supabase/migrations/20261212000000_wallet_safepay.sql`.

### Money model

| Item | Who pays | Where it's set | Notes |
|---|---|---|---|
| Creator commission (`bookings.platform_fee_pkr`) | Comes out of the creator's share | `platform_settings.platform_fee_pct`, or a per-talent override | Posted on completion, as before |
| Service fee (`bookings.customer_fee_pkr`) | Customer, on top of the order | `platform_settings.service_fee_pct` | % of the subtotal after any discount. **Kept on refunds** |
| Top-up processing fee (`wallet_topups.fee_pkr`) | Customer, on top of the top-up | `topup_fee_pct` + `topup_fee_fixed_pkr` | Grossed up so the wallet gets exactly what the customer asked for |

- Wallet balance is **non-withdrawable platform credit**: no cash-out and no transfers.
- Refunds go to the wallet. When a wallet-paid booking moves to `declined`, `expired`, `cancelled` or `refunded`, the `bookings_after_write` trigger credits back `subtotal_pkr`.

### Tables

- `wallets`: one row per customer. `balance_pkr` must be ≥ 0.
- `wallet_transactions`: append-only ledger (`topup | order_charge | order_refund | adjustment`). Unique indexes allow one charge and one refund per booking and one credit per top-up, so every money movement is idempotent.
- `wallet_topups`: one row per Safepay checkout, holding the tracker, status and amounts.
- `payment_webhook_events`: raw webhooks, deduped on `(provider, event_token)`, with any processing error.

Only security-definer functions write to these tables. Every balance change goes through `wallet_post()`, which locks the wallet row.

### Flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant App as Next.js
    participant DB as Supabase
    participant SP as Safepay
    participant WH as /api/webhooks/safepay

    C->>App: Place order (wallet short by X)
    App->>DB: customer_start_topup(X) -> charged = X + fee
    App->>SP: POST /order/payments/v3 -> tracker; POST /client/passport/v1/token -> tbt
    App->>DB: topup_attach_tracker (service role)
    App-->>C: redirect to Safepay hosted checkout
    C->>SP: pay (card / Raast / wallet)
    SP->>WH: payment.succeeded (X-SFPY-SIGNATURE, HMAC-SHA512)
    WH->>DB: log event, then wallet_credit_topup(tracker, amount)
    SP-->>C: redirect to /wallet/topup/return?topup=..&next=/book/..?resume=1
    App->>SP: GET /reporter/api/v1/payments/{tracker} (backs up a slow webhook)
    App->>DB: wallet_credit_topup (no-op if already credited)
    C->>App: back on checkout, order auto-placed
    App->>DB: customer_create_booking -> debit wallet, booking paid
```

- **Safepay is the source of truth.** The webhook and the return page both call `wallet_credit_topup`, which is idempotent and checks the amount against `charged_pkr` when the gateway reports one.
- The return page never trusts `?tracker=` from the URL. It reads the tracker from the customer's own `wallet_topups` row (under RLS) and asks Safepay directly.
- `customer_create_booking` raises `insufficient_funds` (with JSON `detail`: `balance`, `total`, `shortfall`) and creates nothing. The wizard then offers "Add Rs X & place order".
- **Test mode** (`platform_settings.test_payments_enabled`): top-ups are credited instantly with `provider = 'test'` and Safepay isn't called. Turn it off at launch.
- Housekeeping marks top-ups still `initiated` after 1 hour as `expired`. A late `payment.succeeded` still credits them.

### Code

- `src/lib/payments/`: the `PaymentProvider` interface (`createCheckout`, `verifyWebhook`, `fetchStatus`) and `providers/safepay.ts`. It uses plain `fetch` against the endpoints the official `@sfpy/node-core` SDK calls.
- `src/lib/supabase/admin.ts`: the service-role client. Only the webhook and top-up confirmation use it.
- `src/features/wallet/`: actions (`startTopupAction`, `refreshTopupAction`), `confirm.ts`, queries, fee maths and UI.
- Pages: `/wallet`, `/wallet/topup/return` and `/admin/wallets` (balances, top-ups, webhook errors, manual adjustments).

### Configuration

Environment variables: `SAFEPAY_ENV` (`sandbox|production`), `SAFEPAY_API_KEY`, `SAFEPAY_SECRET_KEY`, `SAFEPAY_WEBHOOK_SECRET`, optional `SAFEPAY_INTENT` (`CYBERSOURCE|MPGS`), `SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL`.

In the Safepay dashboard, add the endpoint `https://<domain>/api/webhooks/safepay` under **Developers → Endpoints** with v2.0.0 events, then copy its shared secret.

### Still to confirm with Safepay

- The actual MDR. The pricing page says 2.9% + Rs 30 for cards; a help article says a flat 2.5%. The defaults use the former, and admins can change them in Settings.
- Whether the webhook's `data.amount` is in paisa. If it isn't, amounts won't match: the webhook logs an error and the return page still credits the top-up.
- Whether JazzCash is supported.
- Legal: SBP's EMI rules on stored value. The wallet is designed as closed-loop, non-withdrawable credit.

---

## 7. Video upload and delivery

```mermaid
sequenceDiagram
    actor T as Talent
    participant App as Server action
    participant S as Storage (deliveries, private)
    actor C as Customer

    T->>App: request upload for booking X
    App->>App: assert talent owns X and status in (accepted, in_progress)
    App->>S: createSignedUploadUrl(deliveries/X/<uuid>.mp4)
    App-->>T: signed URL + token
    T->>S: upload directly (bypasses Next.js server body limit)
    T->>App: confirm upload
    App->>App: insert deliveries row (is_current), booking -> delivered
    App-->>C: email + Realtime "your video is ready"
    C->>App: open /orders/X
    App->>S: createSignedUrl(path, ~1h)
    App-->>C: <video src=signed URL> + download
```

- Videos never pass through Next.js. The browser uploads straight to Storage using the signed URL; use TUS resumable upload for large files.
- The `deliveries` bucket has **no client storage policies**. Only the service role reads or writes it, and every access goes through a server check plus a short-lived signed URL.
- A re-delivery inserts a new `deliveries` row and flips `is_current`, so history is kept.
- `samples` and `avatars` are public buckets, and uploads are scoped to `<talent_id>/` and `<user_id>/` respectively.
- Later: transcoding or thumbnails through an Edge Function or a third-party service (Mux/Cloudflare Stream) if raw MP4 playback turns out to be too heavy.

---

## 8. Roles and RLS

Roles are stored in `profiles.role`: `customer` (the default), `talent`, `admin`.

- **Talent onboarding:** a user inserts a `talents` row (`draft` → `pending_review`). An admin approves it (`approved`), sets `is_verified`, and sets `profiles.role = 'talent'`.
- RLS is **enabled on every table**. A table with no policy is closed to `anon` and `authenticated`.
- Helper functions (`security definer`, `search_path = ''`):
  - `is_admin()` reads `profiles` while bypassing RLS. This avoids recursive policies on `profiles`.
  - `current_talent_id()` returns the caller's talent row id.
  - `is_privileged()` (security invoker on purpose) returns true for the service role or an admin. Guard triggers use it.
- Write model:

| Kind | Tables | Who writes |
|---|---|---|
| Self-service | profiles, talents, services, talent_categories, reviews, favorites, support_tickets | Owner via RLS. Guard triggers block privileged columns (role, talent status/verification/featured, ratings, review moderation). |
| Money and state | bookings, booking_events, payments, deliveries, ledger_entries, payouts, platform_settings | **Server only** (service-role client after an explicit auth check in the action) or an admin. Users get `select` only. |
| Reference | categories, occasions, booking_transitions | Public read, admin write. |

- Read policies in summary: the public sees approved talents, their active services and categories, and published reviews. Customers see their own bookings, payments and deliveries. Talent sees bookings, ledger and payouts for their own talent row. Admins see everything.
- Every server action using `admin.ts` must re-check ownership and role itself, because the service role bypasses RLS.

---

## 9. Commission and payouts

- `platform_settings` is a singleton row holding `platform_fee_pct` (default 20), `currency` (PKR), `auto_complete_hours` and `dispute_window_hours`.
- `talents.platform_fee_pct_override` allows per-talent deals.
- At booking creation the server **snapshots** the fee: `bookings.platform_fee_pct`, `platform_fee_pkr = round(subtotal * pct / 100)`, and `talent_earnings_pkr = subtotal - platform_fee` (a generated column). Later changes to the settings don't affect existing bookings.
- `customer_fee_pkr` (0 at launch) is available if we ever pass gateway fees on to the customer. `total_pkr = subtotal + customer_fee`.
- **Ledger** (`ledger_entries`, append-only, signed integer PKR):
  - `earning` (+) is posted automatically when a booking becomes `completed`;
  - `reversal` (−) covers a refund after completion (manual or admin);
  - `payout` (−) is recorded when an admin pays the talent;
  - `adjustment` (±) is for manual corrections.
  - Balance is `sum(amount_pkr)` per talent.
- **Payouts** are manual at launch: an admin creates a `payouts` row, pays through bank or wallet, records the `reference`, and inserts the matching `payout` ledger entry in the same transaction.

---

## 10. Notifications

The `features/notifications` module exposes `notify(event, booking)`. It is called from server actions and webhooks after a state change; a later option is a database webhook on `booking_events` into an Edge Function.

| Event | Customer | Talent | Admin |
|---|---|---|---|
| paid | receipt | new request | |
| accepted / declined | email | | |
| delivered | "video ready" + link | | |
| due soon (−24h / −1h for urgent) | | reminder | |
| expired / refunded | email | email | alert |
| disputed / ticket opened | ack | | alert |
| payout paid | | email | |

- Email goes through Resend with React Email templates in `src/lib/email/templates`.
- In-app updates use Supabase Realtime on `bookings` (filtered by RLS).
- Later: SMS or WhatsApp (Pakistani users often prefer WhatsApp), using the same `notify` entry point with a channel adapter.

---

## 11. Extension points

- **Voice messages:** `service_kind = 'voice'` already exists. The `deliveries` bucket accepts audio MIME types. The flow is the same as video, with a different player.
- **Live video calls:** `service_kind = 'live'`. Add a `live_sessions` table (booking_id, scheduled_at, duration, room provider/id, join tokens) and `talent_availability_slots`. The booking flow gains a slot-picker step and the state machine gains `scheduled` and `live` states (new `booking_transitions` rows). The video provider sits behind an interface such as `PaymentProvider` (Daily, LiveKit, Agora).
- **International payments:** a Stripe provider. This needs a charge currency on `payments` (amount in minor units plus currency), while booking prices stay in PKR.
- **New occasions or categories** are rows, not code.
- **Promo codes:** add a `discount_pkr` column to bookings plus a `promo_codes` table, and extend the total check.

---

## 12. Build order and milestones

1. **Landing page** with mock data (`src/data`), in progress.
2. **Auth and profiles:** Supabase project, migrations, email/Google/phone OTP, `proxy.ts`, `getCurrentUser()`, settings page.
3. **Talent pages and browse:** `/browse`, `/c/[category]`, `/t/[slug]` from real data, plus talent onboarding and the admin approval step.
4. **Booking and payments:** booking form, pricing, `PaymentProvider` with the `manual` provider first and then the chosen gateway, webhook, `/orders`.
5. **Studio:** requests, accept/decline, upload and delivery, services editor, availability.
6. **Admin:** talents, users, bookings, payments, refunds, support, settings.
7. **Payouts:** ledger views, payout batches, talent earnings page.

Scheduled jobs (expiry, auto-complete) and notifications ship alongside milestones 4 and 5.

---

## Open questions (product)

- Refund policy: full or partial, how long the window is after delivery, who pays gateway fees on a refund.
- The commission % (20% is a placeholder), and whether it is the same for urgent and standard bookings.
- Urgent pricing: does talent set it freely (current model), or is it a platform multiplier or minimum?
- How long talent has to accept a paid booking before it expires, separate from the delivery due time.
- The auto-complete window after delivery, and whether customers can request one re-do.
- Payout schedule, minimum payout, and whether withholding tax or invoices are needed.
- Whether bank transfer at launch needs a proof-of-payment upload (which would mean a private `payment-proofs` bucket).
- Video length and size limits (currently 500 MB per file).
