"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { PREVIEW_COOKIE } from "@/features/studio/preview";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./redirect";
import {
  emailOtpSendSchema,
  emailOtpVerifySchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  talentApplicationSchema,
  toFieldErrors,
  type FormState,
} from "./schemas";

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

async function redirectAfterAuth(
  supabase: Awaited<ReturnType<typeof createClient>>,
  next: string,
  knownUserId?: string,
): Promise<never> {
  if (next !== "/") redirect(next); // they were headed somewhere specific

  // Default landing: creators and admins go straight to their dashboard.
  const userId = knownUserId ?? (await supabase.auth.getClaims()).data?.claims?.sub;
  const { data: profile } = userId
    ? await supabase.from("profiles").select("role").eq("id", userId).maybeSingle()
    : { data: null };
  redirect(profile?.role === "talent" ? "/studio" : profile?.role === "admin" ? "/admin" : "/");
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Verify your email with the code we sent, then log in.", values };
    }
    if (error.status === 429) return { error: "Too many attempts. Please wait a minute and try again.", values };
    // Same message whether the email exists or not, so the form can't be used to find accounts.
    return { error: "Invalid email or password.", values };
  }

  await redirectAfterAuth(supabase, safeNext(formData.get("next")), data.user?.id);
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
  if (data.session) await redirectAfterAuth(supabase, next, data.user?.id);

  // Supabase returns empty identities when an already-confirmed email tries to sign up again.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      error: "An account with this email already exists. Try logging in or resetting your password.",
      values,
    };
  }

  // Supabase sent a signup confirmation email containing the OTP code.
  return {
    otpSent: true,
    sentAt: Date.now(),
    values: { fullName: parsed.data.fullName, email: parsed.data.email },
    message: `We sent a verification code to ${parsed.data.email}. Enter it to finish creating your account.`,
  };
}

export async function verifySignupOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email"), token: text(formData, "token") };
  const parsed = emailOtpVerifySchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });

  if (error) {
    if (error.status === 429) {
      return { error: "Too many attempts. Please wait a minute and try again.", values };
    }
    if (error.code === "otp_expired") {
      return { error: "That code has expired or was already used. Request a new one.", values };
    }
    return { error: "Invalid verification code. Check the digits and try again.", values };
  }

  await redirectAfterAuth(supabase, safeNext(formData.get("next")), data.user?.id);
}

export async function resendSignupOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = emailOtpSendSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: callbackUrl(await getOrigin(), next) },
  });

  if (error) {
    console.error("resendSignupOtp failed", error.code, error.message);
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { error: "Please wait a minute before requesting another code.", values };
    }
    return { error: "We couldn't send a new code. Please try again.", values };
  }

  return {
    otpSent: true,
    sentAt: Date.now(),
    values: { email: parsed.data.email },
    message: `We sent a new code to ${parsed.data.email}.`,
  };
}

export async function sendPasswordResetOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = emailOtpSendSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const next = safeNext(formData.get("next"));
  const resetLanding = next !== "/" ? `/forgot-password?step=reset&next=${encodeURIComponent(next)}` : "/forgot-password?step=reset";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl(await getOrigin(), resetLanding),
  });

  if (error) {
    console.error("sendPasswordResetOtp failed", error.code, error.message);
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { error: "Please wait a minute before requesting another code.", values };
    }
    return { error: "We couldn't send a reset code. Please try again.", values };
  }

  return {
    otpSent: true,
    sentAt: Date.now(),
    values: { email: parsed.data.email },
    message: `If an account exists for ${parsed.data.email}, we sent a password reset code.`,
  };
}

export async function verifyPasswordResetOtp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email"), token: text(formData, "token") };
  const parsed = emailOtpVerifySchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "recovery",
  });

  if (error) {
    if (error.status === 429) {
      return { error: "Too many attempts. Please wait a minute and try again.", values };
    }
    if (error.code === "otp_expired") {
      return { error: "That code has expired or was already used. Request a new one.", values };
    }
    return { error: "Invalid verification code. Check the digits and try again.", values };
  }

  return {
    otpVerified: true,
    values: { email: parsed.data.email },
    message: "Code verified. Choose a new password below.",
  };
}

export async function completePasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { error: "Your reset session expired. Please request a new code." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { fieldErrors: { password: "Choose a different password from your current one." } };
    }
    if (error.code === "weak_password") {
      return { fieldErrors: { password: "That password is too easy to guess. Try a longer one." } };
    }
    return { error: error.message || "Could not update your password. Please try again." };
  }

  revalidatePath("/", "layout");
  await redirectAfterAuth(supabase, safeNext(formData.get("next")), userData.user.id);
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
