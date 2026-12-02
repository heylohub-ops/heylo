"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/field";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { completeDelivery, prepareDelivery } from "../actions";

/** Uploads the video straight from the browser to storage (it's too big for a server action). */
export function DeliverForm({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "saving" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose your video first.");
    setError(null);
    setStatus("uploading");

    const prepared = await prepareDelivery(bookingId, file.type, file.size);
    if ("error" in prepared) {
      setStatus("idle");
      return setError(prepared.error);
    }

    const { error: uploadError } = await createBrowserSupabase()
      .storage.from("deliveries")
      .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
    if (uploadError) {
      console.error("video upload failed", uploadError);
      setStatus("idle");
      return setError("The upload failed. Check your connection and try again.");
    }

    setStatus("saving");
    const result = await completeDelivery(bookingId, prepared.path, file.type, file.size);
    if (result?.error) {
      setStatus("idle");
      return setError(result.error);
    }
    setStatus("done");
    router.refresh();
  }

  const busy = status === "uploading" || status === "saving";
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <label className="grid gap-1.5 text-sm font-medium text-fg">
        Your video (MP4, MOV or WebM, up to 500 MB)
        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          disabled={busy}
          className="text-sm text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg"
        />
      </label>
      {error && <FormAlert>{error}</FormAlert>}
      {status === "done" && <FormAlert tone="success">Delivered! The fan can now watch it.</FormAlert>}
      <Button type="submit" disabled={busy || status === "done"} className="h-9 w-fit px-4">
        {status === "uploading" ? "Uploading… keep this page open" : status === "saving" ? "Finishing…" : "Upload & deliver"}
      </Button>
    </form>
  );
}
