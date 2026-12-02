"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

/** Refreshes the page's server data when one of this creator's bookings changes (new request, etc.). */
export function LiveUpdates({ talentId }: { talentId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createBrowserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel(`studio-bookings-${talentId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `talent_id=eq.${talentId}` }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => router.refresh(), 400); // bursts of changes become one refresh
      })
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [talentId, router]);
  return null;
}
