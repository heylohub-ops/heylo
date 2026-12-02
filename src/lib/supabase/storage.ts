import { supabaseUrl } from "./config";

/** Public URL for a file in a public bucket (`avatars`, `samples`). Null when there's no file. */
export function publicFileUrl(bucket: "avatars" | "samples", path: string | null | undefined) {
  if (!path || !supabaseUrl) return null;
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}
