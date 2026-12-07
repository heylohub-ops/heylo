"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function SignOutButton({
  className,
  iconClassName = "size-4",
  label = "Log out",
  pendingLabel = "Logging out...",
  onStart,
}: {
  className?: string;
  iconClassName?: string;
  label?: string;
  pendingLabel?: string;
  onStart?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    if (pending) return;
    setPending(true);
    onStart?.();

    try {
      if (isSupabaseConfigured) {
        const supabase = createBrowserSupabase();
        await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      }
      await fetch("/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => null);
    } finally {
      router.push("/");
      router.refresh();
      setPending(false);
    }
  }

  return (
    <button type="button" disabled={pending} onClick={handleSignOut} className={className}>
      <LogOut className={iconClassName} aria-hidden />
      {pending ? pendingLabel : label}
    </button>
  );
}
