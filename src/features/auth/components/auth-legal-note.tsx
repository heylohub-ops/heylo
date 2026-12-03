import Link from "next/link";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Consent line shown under the auth forms. Keep the wording aligned with the legal pages. */
export function AuthLegalNote({ mode }: { mode: "login" | "signup" }) {
  const linkClass = cn("font-semibold text-brand hover:underline", focusRing);

  return (
    <p className="text-xs leading-relaxed text-muted">
      By {mode === "login" ? "logging in" : "creating an account"}, you agree to our{" "}
      <Link href="/terms" className={linkClass}>
        Terms &amp; Conditions
      </Link>{" "}
      and acknowledge our{" "}
      <Link href="/privacy" className={linkClass}>
        Privacy Policy
      </Link>
      .
    </p>
  );
}
