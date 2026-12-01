import { FormAlert } from "@/components/ui/field";
import { OrDivider } from "./auth-card";
import { EmailAuthForm } from "./email-auth-form";
import { GoogleButton } from "./google-button";

const ERRORS: Record<string, string> = {
  google: "We couldn't start Google sign-in. Please try again.",
  callback: "That sign-in link didn't work or has expired. Please try again.",
};

/** Google button + "or" + email form. Used by /login, /signup and /join. */
export function SignInOptions({ mode, next, error }: { mode: "login" | "signup"; next: string; error?: string }) {
  return (
    <>
      {error && (
        <div className="mb-4">
          <FormAlert>{ERRORS[error] ?? ERRORS.callback}</FormAlert>
        </div>
      )}
      <GoogleButton next={next} />
      <OrDivider />
      <EmailAuthForm mode={mode} next={next} />
    </>
  );
}
