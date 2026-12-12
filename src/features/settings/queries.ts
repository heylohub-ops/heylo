import "server-only";
import { connection } from "next/server";
import { requireUser, type UserRole } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

export type AccountProfile = {
  id: string;
  role: UserRole;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
};

export type AccountTalentSummary = {
  slug: string;
  displayName: string;
  status: string;
  acceptingRequests: boolean;
  isVerified: boolean;
};

export type AccountTicket = {
  id: string;
  subject: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
};

export type AccountBookingOption = {
  id: string;
  refCode: string;
  serviceTitle: string;
};

export async function getAccountSettings() {
  await connection();
  const user = await requireUser("/account/profile");
  const supabase = await createClient();

  const [profileRes, talentRes, ticketsRes, bookingsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, role, full_name, email, phone, avatar_url, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    user.role === "talent"
      ? supabase
          .from("talents")
          .select("slug, display_name, status, accepting_requests, is_verified")
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("support_tickets")
      .select("id, subject, status, priority, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("bookings")
      .select("id, ref_code, service_title")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (profileRes.error) console.error("getAccountSettings: profile failed", profileRes.error);
  if (ticketsRes.error) console.error("getAccountSettings: tickets failed", ticketsRes.error);

  const p = profileRes.data as {
    id: string;
    role: UserRole;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    avatar_url: string | null;
    created_at: string;
  } | null;

  const profile: AccountProfile = {
    id: user.id,
    role: p?.role ?? user.role,
    fullName: p?.full_name ?? user.fullName,
    email: p?.email ?? user.email,
    phone: p?.phone ?? null,
    avatarUrl: p?.avatar_url ?? user.avatarUrl,
    createdAt: p?.created_at ?? null,
  };

  const t = talentRes.data as {
    slug: string;
    display_name: string;
    status: string;
    accepting_requests: boolean;
    is_verified: boolean;
  } | null;

  const talent: AccountTalentSummary | null = t
    ? {
        slug: t.slug,
        displayName: t.display_name,
        status: t.status,
        acceptingRequests: t.accepting_requests,
        isVerified: t.is_verified,
      }
    : null;

  const tickets: AccountTicket[] = ((ticketsRes.data ?? []) as {
    id: string;
    subject: string;
    status: AccountTicket["status"];
    priority: AccountTicket["priority"];
    created_at: string;
  }[]).map((row) => ({
    id: row.id,
    subject: row.subject,
    status: row.status,
    priority: row.priority,
    createdAt: row.created_at,
  }));

  const bookingOptions: AccountBookingOption[] = ((bookingsRes.data ?? []) as {
    id: string;
    ref_code: string;
    service_title: string;
  }[]).map((b) => ({
    id: b.id,
    refCode: b.ref_code,
    serviceTitle: b.service_title,
  }));

  return { profile, talent, tickets, bookingOptions };
}
