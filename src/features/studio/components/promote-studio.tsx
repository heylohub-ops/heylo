"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Megaphone, Share2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldShell, FormAlert, inputClass } from "@/components/ui/field";
import { Panel } from "@/components/shared/dashboard-ui";
import { cn } from "@/lib/utils";
import { recordPostShare } from "../actions";
import {
  buildCaption,
  buildProfilePath,
  CAPTION_TONE_LABELS,
  CAPTION_TONES,
  firstName,
  POST_STYLES,
  POST_STYLE_KEYS,
  type CaptionTone,
  type PostStyle,
  type PromoteTalent,
} from "../social-post";

export function PromoteStudio({ talent, origin }: { talent: PromoteTalent; origin: string }) {
  const [style, setStyle] = useState<PostStyle>("cobalt");
  const [tone, setTone] = useState<CaptionTone>("warm");
  const [message, setMessage] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  // Typing doesn't re-render the PNG on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setImageMessage(message), 450);
    return () => clearTimeout(timer);
  }, [message]);

  const caption = useMemo(() => buildCaption(talent, tone, origin), [talent, tone, origin]);
  const imageSrc = useMemo(
    () => `/studio/promote/image?style=${style}&message=${encodeURIComponent(imageMessage)}`,
    [style, imageMessage],
  );

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareNote("Clipboard is blocked here. Select the caption and copy it manually.");
    }
  }

  function downloadImage() {
    const link = document.createElement("a");
    link.href = imageSrc;
    link.download = `heylo-${talent.slug}-post.png`;
    link.click();
  }

  async function sharePost() {
    setShareNote(null);
    try {
      const response = await fetch(imageSrc);
      if (!response.ok) throw new Error("Image unavailable");
      const file = new File([await response.blob()], `heylo-${talent.slug}-post.png`, { type: "image/png" });
      const files = [file];

      if (navigator.share && navigator.canShare?.({ files })) {
        await navigator.share({ files, title: `${talent.displayName} on HEYLO`, text: caption });
        void recordPostShare().catch(() => {});
        return;
      }
      await navigator.clipboard.writeText(caption);
      void recordPostShare().catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      setShareNote("Sharing isn't available in this browser, so the caption was copied. Download the image to post it.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareNote("Sharing didn't go through. You can copy the caption and download the image instead.");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="grid gap-6">
        <Panel title="Make it yours">
          <div className="grid gap-5">
            <div>
              <p className="mb-2 text-sm font-medium text-fg">Post style</p>
              <div className="grid grid-cols-3 gap-2">
                {POST_STYLE_KEYS.map((key) => {
                  const option = POST_STYLES[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStyle(key)}
                      aria-pressed={style === key}
                      className={cn(
                        "rounded-xl border p-2 text-left transition",
                        style === key ? "border-brand bg-brand-soft" : "border-border bg-surface hover:border-brand/50",
                      )}
                    >
                      <span className="mb-2 block h-10 rounded-lg border border-white/20" style={{ background: option.swatch }} aria-hidden />
                      <span className="block text-xs font-semibold text-fg">{option.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-tight text-muted">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-fg">Caption tone</p>
              <div className="flex flex-wrap gap-2">
                {CAPTION_TONES.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTone(key)}
                    aria-pressed={tone === key}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      tone === key ? "border-brand bg-brand text-white dark:text-slate-950" : "border-border bg-surface text-muted hover:border-brand hover:text-brand",
                    )}
                  >
                    {CAPTION_TONE_LABELS[key]}
                  </button>
                ))}
              </div>
            </div>

            <FieldShell
              id="promo-message"
              label="One-line message (optional)"
              hint={`Shows on the image. Leave blank for a suggested line for ${firstName(talent.displayName)}.`}
            >
              <input
                id="promo-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={80}
                placeholder="A personal video made just for you."
                className={inputClass}
              />
            </FieldShell>
          </div>
        </Panel>

        <Panel title="Your caption" action={<span className="text-xs text-muted">{caption.length} characters</span>}>
          <p className="whitespace-pre-line rounded-xl border border-border bg-surface-2/60 p-4 text-sm leading-relaxed text-fg">{caption}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyCaption} className="h-9 px-3 text-xs">
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? "Copied" : "Copy caption"}
            </Button>
            <a
              href={`${origin}${buildProfilePath(talent.slug)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-fg transition hover:border-brand hover:text-brand"
            >
              View your page
            </a>
          </div>
        </Panel>
      </div>

      <Panel
        title="Ready-to-post image"
        action={<span className="text-xs text-muted">1080 × 1350 PNG</span>}
        className="h-fit"
      >
        <div className="grid gap-4">
          <div className="overflow-hidden rounded-xl border border-border bg-surface-2">
            <Image
              src={imageSrc}
              alt={`Social media promo for ${talent.displayName} on HEYLO`}
              width={1080}
              height={1350}
              unoptimized
              className="h-auto w-full"
              priority
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadImage} className="h-9 px-3 text-xs">
              <Download className="size-4" aria-hidden />
              Download image
            </Button>
            <Button variant="outline" onClick={sharePost} className="h-9 px-3 text-xs">
              <Share2 className="size-4" aria-hidden />
              Share post
            </Button>
          </div>
          {shareNote ? <FormAlert tone="success">{shareNote}</FormAlert> : null}
          <p className="flex items-start gap-2 text-xs text-muted">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
            Your profile photo is baked into the image. Change it from your profile page, then come back to regenerate your post.
          </p>
          <p className="flex items-start gap-2 text-xs text-muted">
            <Megaphone className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
            Tip: post this to your stories with the caption, then add the link sticker pointing to your HEYLO page.
          </p>
        </div>
      </Panel>
    </div>
  );
}
