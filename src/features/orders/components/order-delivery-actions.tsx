"use client";

import { useState } from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export function OrderDeliveryActions({
  videoUrl,
  refCode,
  talentName,
}: {
  videoUrl: string;
  refCode: string;
  talentName: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyOrderLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some embedded webviews.
    }
  }

  async function shareVideo() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `HEYLO video from ${talentName}`,
          text: `Watch this personalised video from ${talentName} (${refCode})`,
          url: window.location.href,
        });
        return;
      } catch {
        // User cancelled or share unsupported for URL.
      }
    }
    await copyOrderLink();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copyOrderLink} className={buttonClass("outline", "gap-2")}>
        {copied ? <Check className="size-4 text-emerald-500" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? "Link copied" : "Copy link"}
      </button>

      <a href={videoUrl} download={`${refCode}.mp4`} className={buttonClass("primary", "gap-2")}>
        <Download className="size-4" aria-hidden />
        Download video
      </a>

      <button type="button" onClick={shareVideo} className={buttonClass("outline", "gap-2")}>
        <Share2 className="size-4" aria-hidden />
        Share
      </button>
    </div>
  );
}
