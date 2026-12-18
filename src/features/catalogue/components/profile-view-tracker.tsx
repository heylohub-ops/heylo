"use client";

import { useEffect, useRef } from "react";

/** Sends one lightweight view ping when a real creator's public profile is opened. */
export function ProfileViewTracker({ slug }: { slug: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    fetch("/api/profile-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => {
      // Analytics failures must never affect the visitor.
    });
  }, [slug]);

  return null;
}
