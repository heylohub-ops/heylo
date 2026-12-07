# HEYLO Admin & Customer Feature Prompts

Use these prompts individually if you want to extend or revisit any module later.

---

## 1. Bookings & Orders Management (`/admin/bookings`)
> Build the `/admin/bookings` admin page connected to Supabase `bookings`, `deliveries`, `booking_events`, `profiles`, `talents`, and `occasions`.
> - Filter tabs for booking status: All, New (`paid`), Accepted/In Progress (`accepted`, `in_progress`), Delivered (`delivered`), Completed (`completed`), Rejected (`declined`), Overdue (`due_at < now()` on open orders), and Closed (`cancelled`, `expired`, `refunded`, `disputed`).
> - Show booking reference (`ref_code`), customer name/email, creator name, service title, amounts (`total_pkr`, `platform_fee_pkr`, `talent_earnings_pkr`), delivery deadline (`due_at`), delivery video status (with admin signed preview link when delivered), instructions, and `booking_events` timeline.
> - Provide real server actions respecting `booking_transitions` triggers: mark delivered booking completed, move disputed booking to completed or refunded, cancel open booking, mark closed/cancelled booking refunded (logging a manual refund record in `payments`), and add internal admin notes to `booking_events`.

## 2. Payments & Payouts Management (`/admin/payouts`)
> Build the `/admin/payouts` admin page connected to Supabase `payments`, `payouts`, `payout_accounts`, `ledger_entries`, and `bookings`.
> - Top KPI tiles separating **Total GMV** (customer charges), **HEYLO Commission** (platform fees earned on completed bookings), **Creator Earnings**, **Pending Payouts**, **Paid Out**, and **Refunds**.
> - **Creator Payout Queue:** List `payouts` with creator name, requested amount, status (`pending`, `processing`, `paid`, `failed`, `cancelled`), and full unmasked `payout_accounts` details (`Bank transfer`, `JazzCash`, `easypaisa`, `NayaPay`, `Raast` — account title, bank name, IBAN/mobile). Include working server actions to mark `processing`, approve & mark `paid` (with transaction reference, posting the negative `payout` row in `ledger_entries`), or mark `failed`/`cancelled` with notes.
> - **Transactions & Refunds:** List `payments` rows with booking `ref_code`, kind (`charge`/`refund`), provider, method, `provider_ref`, amount, and status.

## 3. Expanded Creator Management (`/admin/creators`)
> Expand `/admin/creators` (`CreatorApplicationCard` and server actions) so admins can manage live and pending creators directly in Supabase (`talents`):
> - Keep Approve / Reject / Suspend actions.
> - Add real controls on approved/existing creators to toggle `is_verified`, `is_featured` (Spotlight), and `accepting_requests` (Active/Offline), and set a custom `platform_fee_pct_override` (commission %, or empty to use global default).
> - Display each creator's live booking count and lifetime earnings summary from `bookings` / `ledger_entries`.

## 4. Support & Disputes + Categories (`/admin/support`, `/admin/categories`)
> - **`/admin/support`:** List `support_tickets` filterable by status (`open`, `pending`, `resolved`, `closed`) with user info, booking reference if linked, priority, and server actions to update status and priority. Also surface any `disputed` bookings directly with quick links/actions to resolve (`completed` or `refunded`).
> - **`/admin/categories`:** Connect to Supabase `categories` so admins can create new categories (name, slug, description, icon, sort order), edit existing categories, reorder `sort_order`, and toggle `active`.

## 5. Admin Settings (`/admin/settings`)
> Build `/admin/settings` connected to the singleton `public.platform_settings` row in Supabase:
> - Allow admins to view and update `platform_fee_pct` (default HEYLO commission %), `auto_complete_hours` (hours after delivery before auto-completing), and `dispute_window_hours`.
> - Validate inputs with Zod, enforce `requireAdmin()`, and revalidate `/admin` and `/studio/services` so commission previews update immediately.

## 6. Customer Orders & Video Delivery (`/orders`, Phase 2 Follow-up)
> Build the Cameo-style customer `/orders` list and `/orders/[id]` video delivery page:
> - List orders with creator avatar, recipient, status badge, date, and `View` / `Rebook` actions.
> - On delivered/completed orders, show signed playback from the `deliveries` bucket, Copy link / Share / Download controls, and a **Leave a review** form writing to `reviews` (and triggering `refresh_talent_rating`).
