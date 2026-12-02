"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { completeSample, deleteSample, prepareSample } from "../actions";
import { MAX_SAMPLES } from "../schemas";
import type { StudioSample } from "../queries";

/** Intro/sample videos shown on the public page. Uploaded straight from the browser. */
export function SamplesManager({ samples }: { samples: StudioSample[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose a video first.");
    setError(null);
    setBusy(true);
    try {
      const prepared = await prepareSample(file.type, file.size);
      if ("error" in prepared) return setError(prepared.error);

      const { error: uploadError } = await createBrowserSupabase()
        .storage.from("samples")
        .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
      if (uploadError) {
        console.error("sample upload failed", uploadError);
        return setError("The upload failed. Check your connection and try again.");
      }

      const result = await completeSample(prepared.path, caption);
      if (result?.error) return setError(result.error);
      setCaption("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      {samples.length === 0 ? (
        <p className="text-sm text-muted">No sample videos yet. A short intro helps fans decide to book you.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {samples.map((s) => (
            <li key={s.id} className="grid gap-2">
              {s.url && <video src={s.url} controls preload="metadata" className="aspect-video w-full rounded-lg bg-black" />}
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm text-fg">{s.caption || "Untitled"}</p>
                <form action={deleteSample}>
                  <input type="hidden" name="sampleId" value={s.id} />
                  <button type="submit" aria-label={`Delete ${s.caption || "sample"}`} className="rounded-md p-1.5 text-muted transition hover:text-red-600">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {samples.length < MAX_SAMPLES && (
        <form onSubmit={onSubmit} className="grid gap-3 border-t border-border pt-4">
          <label className="grid gap-1.5 text-sm font-medium text-fg">
            Add a sample video (MP4, MOV or WebM, up to 100 MB)
            <input
              ref={fileRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              disabled={busy}
              className="text-sm text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-fg">
            Caption (optional)
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} disabled={busy} className={inputClass} />
          </label>
          {error && <FormAlert>{error}</FormAlert>}
          <Button type="submit" disabled={busy} className="w-fit">
            {busy ? "Uploading… keep this page open" : "Upload sample"}
          </Button>
        </form>
      )}
    </div>
  );
}
