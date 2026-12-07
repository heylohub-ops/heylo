"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { PREVIEW_COOKIE } from "@/features/studio/preview";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./redirect";
import { loginSchema, signupSchema, talentApplicationSchema, toFieldErrors, type FormState } from "./schemas";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

/** The site's own origin, for links Supabase sends people back to (must be in Supabase's redirect allow-list). */
async function getOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
}

const callbackUrl = (origin: string, next: string) => `${origin}/auth/callback?next=${encodeURIComponent(next)}`;

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Please confirm your email first. Check your inbox for the link we sent.", values };
    }
    if (error.status === 429) return { error: "Too many attempts. Please wait a minute and try again.", values };
    // Same message whether the email exists or not, so the form can't be used to find accounts.
    return { error: "Invalid email or password.", values };
  }

  const next = safeNext(formData.get("next"));
  if (next !== "/") redirect(next); // they were headed somewhere specific

  // Default landing: creators and admins go straight to their dashboard.
  const { data: auth } = await supabase.auth.getClaims();
  const { data: profile } = auth?.claims?.sub
    ? await supabase.from("profiles").select("role").eq("id", auth.claims.sub).maybeSingle()
    : { data: null };
  redirect(profile?.role === "talent" ? "/studio" : profile?.role === "admin" ? "/admin" : "/");
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: text(formData, "fullName"), email: text(formData, "email") };
  const parsed = signupSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // handle_new_user() copies full_name into public.profiles.
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: callbackUrl(await getOrigin(), next),
    },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "That password is too easy to guess. Try a longer one." }, values };
    }
    if (error.status === 429) return { error: "Too many attempts. Please wait a minute and try again.", values };
    return { error: "We couldn't create your account. Please try again.", values };
  }

  // Email confirmation turned off in Supabase: already signed in.
  if (data.session) redirect(next);

  return { message: `We sent a confirmation link to ${parsed.data.email}. Open it to finish signing up.` };
}

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(await getOrigin(), next) },
  });

  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOut() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Still wipe cookies below.
  }

  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith("sb-") || name === PREVIEW_COOKIE) {
      cookieStore.delete(name);
    }
  }

  revalidatePath("/", "layout");
  redirect("/");
}

function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

const UNIQUE_VIOLATION = "23505";

export async function submitTalentApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login?next=/join/apply");

  const values = {
    displayName: text(formData, "displayName"),
    categoryId: text(formData, "categoryId"),
    headline: text(formData, "headline"),
    socialUrl: text(formData, "socialUrl"),
  };
  const parsed = talentApplicationSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };
  const { displayName, categoryId, headline, socialUrl } = parsed.data;

  const { data: category } = await supabase.from("categories").select("id").eq("id", categoryId).eq("active", true).maybeSingle();
  if (!category) return { fieldErrors: { categoryId: "Pick a category" }, values };

  // Pending applications aren't publicly visible, so we can't pre-check slugs. Insert and retry on a clash.
  const base = slugify(displayName) || "star";
  let talentId: string | null = null;
  for (let attempt = 0; attempt < 4 && !talentId; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase
      .from("talents")
      // status/verification fields are also enforced by the talents_guard trigger.
      .insert({
        user_id: userId,
        slug,
        display_name: displayName,
        headline: headline || null,
        social_links: { primary: socialUrl },
        status: "pending_review",
      })
      .select("id")
      .single();

    if (!error) talentId = data.id as string;
    else if (error.code === UNIQUE_VIOLATION && error.message.includes("user_id")) redirect("/join/apply"); // already applied
    else if (error.code !== UNIQUE_VIOLATION) return { error: "We couldn't save your application. Please try again.", values };
  }
  if (!talentId) return { error: "We couldn't save your application. Please try again.", values };

  const { error: categoryError } = await supabase
    .from("talent_categories")
    .insert({ talent_id: talentId, category_id: categoryId, is_primary: true });
  if (categoryError) console.error("talent_categories insert failed", categoryError);

  redirect("/join/apply");
}
