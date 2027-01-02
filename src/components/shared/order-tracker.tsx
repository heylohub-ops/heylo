import {
  Ban,
  Check,
  Clapperboard,
  Gift,
  Hourglass,
  PartyPopper,
  RotateCcw,
  Send,
  ShieldAlert,
  StickyNote,
  ThumbsUp,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { BookingStatus } from "@/features/studio/queries";
import { cn } from "@/lib/utils";

// The one way HEYLO draws an order's journey, shared by the fan, creator and admin views.
// Pure (no clock, no data fetching), so it works in server and client components.

export type Audience = "fan" | "creator" | "admin";

export type TrackerEvent = {
  id: number;
  type: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus | null;
  note: string | null;
  createdAt: string;
  isInternal?: boolean;
};

export type TrackedOrder = {
  status: BookingStatus;
  isUrgent?: boolean;
  createdAt: string;
  paidAt?: string | null;
  deliveredAt?: string | null;
  completedAt?: string | null;
  closedAt?: string | null;
};

/** Pass the result of dueLabel() from a server component. */
export type Countdown = { text: string; overdue: boolean; soon: boolean } | null;

const STAGES: { label: string; icon: LucideIcon }[] = [
  { label: "Requested", icon: Send },
  { label: "Accepted", icon: ThumbsUp },
  { label: "Paid", icon: Wallet },
  { label: "Delivered", icon: Gift },
  { label: "Completed", icon: PartyPopper },
];

/** How many stages are behind an order in each open status. */
const DONE: Partial<Record<BookingStatus, number>> = {
  requested: 1,
  pending_payment: 2,
  payment_under_review: 2,
  paid: 3,
  accepted: 3,
  in_progress: 3,
  delivered: 4,
  completed: 5,
  disputed: 4,
};

/** Statuses where the journey broke off before the end. */
const STOPPED: Partial<Record<BookingStatus, { label: string; icon: LucideIcon }>> = {
  declined: { label: "Rejected", icon: X },
  expired: { label: "Expired", icon: Hourglass },
  cancelled: { label: "Cancelled", icon: Ban },
  refunded: { label: "Refunded", icon: RotateCcw },
  disputed: { label: "Reported", icon: ShieldAlert },
};

type Copy = [headline: string, detail: string];

const COPY: Record<Audience, (name: string) => Record<BookingStatus, Copy>> = {
  fan: (name) => ({
    requested: [`Request sent to ${name}`, "Waiting for them to accept or reject your request."],
    pending_payment: [`${name} accepted your request!`, "Pay via JazzCash, Easypaisa, or Bank Card and upload your payment screenshot."],
    payment_under_review: ["Payment under review", "Admin is verifying your Transaction ID and payment screenshot."],
    paid: [`Payment approved · ${name} is recording`, "Your video is queued with the creator now."],
    accepted: [`${name} is in!`, "Recording comes next."],
    in_progress: [`Lights, camera… ${name} is recording`, "Your video is being made right now."],
    delivered: ["Your video has arrived", "Watch it, then accept to complete or report a problem."],
    completed: ["Order completed", "This one is wrapped. Rewatch it any time."],
    declined: [`${name} rejected this request`, "No payment was charged. Try another creator any time."],
    expired: ["This request ran out of time", "It expired before moving to the next step."],
    cancelled: ["Order cancelled", "Nothing more will happen on this order."],
    refunded: ["Order refunded", "The money for this order was marked refunded."],
    disputed: ["Reported to HEYLO", "Our admin team is reviewing your report and the delivered video."],
  }),
  creator: () => ({
    requested: ["New request, your move", "Review the details and accept or reject before payment."],
    pending_payment: ["Accepted · awaiting payment", "The fan is depositing payment and uploading their proof."],
    payment_under_review: ["Payment under admin review", "Admin is verifying the fan's payment screenshot."],
    paid: ["Payment confirmed — record now", "Upload the finished video in Deliveries."],
    accepted: ["You're on!", "Record the video and upload it."],
    in_progress: ["Recording in progress", "Upload the video when it's ready."],
    delivered: ["Video sent", "Waiting for the fan to accept or report."],
    completed: ["That's a wrap", "The fan accepted the video."],
    declined: ["You rejected this request", "Nothing more to do."],
    expired: ["Deadline missed", "This request expired."],
    cancelled: ["Cancelled", "Nothing to record."],
    refunded: ["Refunded", "Admin decided to refund the customer."],
    disputed: ["Reported by customer", "HEYLO admin is reviewing the dispute."],
  }),
  admin: (name) => ({
    requested: [`Waiting on ${name}`, "Creator hasn't accepted or rejected the request yet."],
    pending_payment: ["Waiting for customer payment", `${name} accepted. Customer needs to submit screenshot & Tx ID.`],
    payment_under_review: ["Verify payment screenshot", "Review Transaction ID & screenshot, then approve or reject."],
    paid: [`Paid · ${name} to record`, "Payment approved; waiting for video upload."],
    accepted: [`${name} accepted`, "Not recorded yet."],
    in_progress: [`${name} is recording`, "Video not uploaded yet."],
    delivered: ["Delivered to customer", "Waiting for customer acceptance or report."],
    completed: ["Completed", "Closed successfully."],
    declined: [`${name} rejected it`, "Creator declined before payment."],
    expired: ["Expired", "Timed out before completion."],
    cancelled: ["Cancelled", "Closed before delivery."],
    refunded: ["Refunded", "Resolved in customer's favour / refunded."],
    disputed: ["Dispute open", "Compare the brief & delivered video and decide who is in the right."],
  }),
};

function dateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Karachi" });
}

/** When the order first reached a status, from its history. */
function reachedAt(events: TrackerEvent[], status: BookingStatus) {
  return events.find((e) => e.toStatus === status)?.createdAt ?? null;
}

function stagesDone(order: TrackedOrder, events: TrackerEvent[]) {
  const open = DONE[order.status];
  if (open !== undefined) return open;
  if (order.deliveredAt) return 4;
  if (order.paidAt) return 3;
  if (reachedAt(events, "pending_payment") || reachedAt(events, "payment_under_review") || reachedAt(events, "accepted")) return 2;
  return 1;
}

type Palette = { banner: string; fill: string; ring: string; text: string };

function paletteFor(order: TrackedOrder): Palette {
  if (order.status === "delivered" || order.status === "completed") {
    return { banner: "from-emerald-500 via-teal-500 to-sky-500", fill: "from-emerald-500 to-teal-500", ring: "border-emerald-500 text-emerald-600 dark:text-emerald-300", text: "text-emerald-700 dark:text-emerald-300" };
  }
  if (STOPPED[order.status]) {
    return { banner: "from-slate-600 via-slate-600 to-rose-600", fill: "from-slate-500 to-slate-600", ring: "border-rose-500 text-rose-600 dark:text-rose-300", text: "text-rose-700 dark:text-rose-300" };
  }
  if (order.isUrgent) {
    return { banner: "from-amber-500 via-orange-500 to-rose-500", fill: "from-amber-500 to-orange-500", ring: "border-orange-500 text-orange-600 dark:text-orange-300", text: "text-orange-700 dark:text-orange-300" };
  }
  return { banner: "from-blue-600 via-indigo-500 to-fuchsia-500", fill: "from-blue-600 to-indigo-500", ring: "border-indigo-500 text-indigo-600 dark:text-indigo-300", text: "text-indigo-700 dark:text-indigo-300" };
}

export function OrderTracker({
  order,
  events = [],
  creatorName,
  audience = "fan",
  variant = "full",
  countdown = null,
  note,
  className,
}: {
  order: TrackedOrder;
  events?: TrackerEvent[];
  creatorName: string;
  audience?: Audience;
  variant?: "full" | "compact" | "mini";
  countdown?: Countdown;
  /** Extra line under the headline, such as why a request was rejected. */
  note?: string | null;
  className?: string;
}) {
  const done = stagesDone(order, events);
  const stopped = STOPPED[order.status];
  const [headline, detail] = COPY[audience](creatorName)[order.status];
  const palette = paletteFor(order);
  const open = !stopped && done < 4;
  const due =
    open && !["requested", "pending_payment", "payment_under_review"].includes(order.status)
      ? countdown
      : null;
  const dueText = due && audience === "fan" ? (due.overdue ? due.text.replace("Overdue", "Running late") : due.text.replace("Due", "Expected")) : due?.text;

  const times = [
    order.createdAt,
    reachedAt(events, "pending_payment") ?? reachedAt(events, "accepted"),
    order.paidAt,
    order.deliveredAt,
    order.completedAt,
  ];

  if (variant === "mini") {
    return (
      <span className={cn("flex items-center gap-1", className)} role="img" aria-label={`Order progress: ${headline}`}>
        {STAGES.map((stage, i) => (
          <span
            key={stage.label}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i < done ? cn("bg-gradient-to-r", palette.fill) : i === done && stopped ? "bg-rose-500" : i === done ? "bg-fg/25 motion-safe:animate-pulse" : "bg-border",
            )}
          />
        ))}
      </span>
    );
  }

  const full = variant === "full";
  const HeroIcon = stopped?.icon ?? STAGES[Math.min(order.status === "in_progress" || order.status === "accepted" ? 2 : Math.max(done - 1, 0), 4)].icon;

  const track = (
    <ol
      className={cn(full ? "flex flex-col gap-4 sm:grid sm:grid-cols-5 sm:gap-0" : "grid grid-cols-5")}
      aria-label="Order progress"
    >
      {STAGES.map((stage, i) => {
        const complete = i < done;
        const current = i === done;
        const broken = current && Boolean(stopped);
        const Icon = broken ? stopped!.icon : stage.icon;
        const label = broken ? stopped!.label : stage.label;
        const time = complete ? times[i] : broken ? order.closedAt : null;
        return (
          <li
            key={stage.label}
            aria-current={current ? "step" : undefined}
            className={cn("relative flex items-center", full ? "gap-3 sm:flex-col sm:gap-2 sm:text-center" : "flex-col gap-1.5 text-center")}
          >
            {i > 0 && (
              <span
                aria-hidden
                className={cn(
                  "absolute rounded-full",
                  full
                    ? "bottom-full left-[18px] h-4 w-1 sm:bottom-auto sm:left-auto sm:right-1/2 sm:top-[18px] sm:h-1 sm:w-full"
                    : "right-1/2 top-3 h-1 w-full",
                  complete ? cn("bg-gradient-to-r", palette.fill) : current && !stopped ? cn("track-flow", palette.text) : "bg-border",
                )}
              />
            )}
            <span className="relative z-10 shrink-0">
              {current && !stopped && <span aria-hidden className={cn("ping-soft absolute inset-0 rounded-full border-2", palette.ring)} />}
              <span
                className={cn(
                  "relative grid place-items-center rounded-full",
                  full ? "size-10" : "size-7",
                  complete && cn("bg-gradient-to-br text-white shadow-md", palette.fill),
                  current && !stopped && cn("border-2 bg-surface shadow-md", palette.ring),
                  broken && "bg-rose-500 text-white shadow-md",
                  !complete && !current && "border-2 border-dashed border-border bg-surface text-muted",
                )}
              >
                <Icon className={full ? "size-[18px]" : "size-3.5"} aria-hidden />
              </span>
              {complete && full && (
                <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full border-2 border-surface bg-emerald-500 text-white">
                  <Check className="size-2.5" strokeWidth={4} />
                </span>
              )}
            </span>
            <span className={cn("min-w-0", full ? "sm:px-1" : "")}>
              <span className={cn("block", full ? "text-xs" : "text-[10px] sm:text-[11px]", complete || current ? "font-semibold text-fg" : "text-muted")}>
                {label}
                <span className="sr-only">{complete ? " (done)" : current ? " (current step)" : " (not yet)"}</span>
              </span>
              {full && time && <span className="mt-0.5 block text-[11px] text-muted tabular-nums">{dateTime(time)}</span>}
              {full && current && !stopped && <span className={cn("mt-0.5 block text-[11px] font-semibold", palette.text)}>{order.status === "in_progress" ? "Happening now" : "Up next"}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );

  if (!full) {
    return (
      <div className={cn("rounded-xl border border-border bg-surface-2/50 px-2 py-3", className)}>
        <p className={cn("mb-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-center text-xs font-bold", palette.text)}>
          {order.isUrgent && <Zap className="size-3.5 fill-current" aria-label="Instant order" />}
          {headline}
          {dueText && <span className={cn("font-semibold tabular-nums", due?.overdue ? "text-red-600 dark:text-red-400" : "text-muted")}>· {dueText}</span>}
        </p>
        {track}
      </div>
    );
  }

  return (
    <section aria-label="Order tracking" className={cn("overflow-hidden rounded-2xl border border-border bg-surface shadow-sm", className)}>
      <div className={cn("relative overflow-hidden bg-gradient-to-r text-white", palette.banner)}>
        <div aria-hidden className="film-holes h-2 opacity-50" />
        <HeroIcon className="pointer-events-none absolute -right-4 top-1/2 size-36 -translate-y-1/2 -rotate-12 text-white/15" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-4 px-5 py-5 sm:px-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20 shadow-inner backdrop-blur">
            <HeroIcon className="size-7" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 basis-52">
            <div className="flex flex-wrap items-center gap-2">
              {order.status === "in_progress" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  <span className="relative grid size-2 place-items-center">
                    <span className="ping-soft absolute inset-0 rounded-full bg-red-400" />
                    <span className="size-2 rounded-full bg-red-500" />
                  </span>
                  Rec
                </span>
              )}
              {order.isUrgent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-orange-600">
                  <Zap className="size-3 fill-current" aria-hidden /> Instant
                </span>
              )}
            </div>
            <h2 className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">{headline}</h2>
            <p className="mt-0.5 text-sm text-white/85">{detail}</p>
            {note && <p className="mt-2 rounded-lg bg-black/25 px-3 py-1.5 text-xs">{note}</p>}
          </div>
          <div className="shrink-0 rounded-xl bg-black/25 px-4 py-2 text-center backdrop-blur">
            <p className="text-2xl font-extrabold leading-none tabular-nums">
              {Math.min(done, 5)}
              <span className="text-sm font-semibold text-white/70">/5</span>
            </p>
            <p className="mt-1 text-[11px] font-semibold tabular-nums text-white/85">{dueText ?? "steps done"}</p>
          </div>
        </div>
        <div aria-hidden className="film-holes h-2 opacity-50" />
      </div>
      <div className="px-5 py-5 sm:px-3">{track}</div>
    </section>
  );
}

type ActivityLine = { title: string; icon: LucideIcon; tone: string };

const TONE = {
  brand: "bg-brand-soft text-brand",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  green: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  muted: "bg-surface-2 text-muted",
};

function describe(event: TrackerEvent, audience: Audience, name: string): ActivityLine {
  if (event.type === "created") return { title: "Order request sent", icon: Send, tone: TONE.brand };
  if (event.type !== "status_changed" || !event.toStatus) return { title: event.note || event.type, icon: StickyNote, tone: TONE.muted };

  const who = audience === "creator" ? "You" : name;
  const lines: Record<BookingStatus, ActivityLine> = {
    requested: { title: `Request sent${audience === "creator" ? " to you" : ` to ${name}`}`, icon: Send, tone: TONE.brand },
    pending_payment: { title: `${who} accepted — waiting for payment`, icon: ThumbsUp, tone: TONE.brand },
    payment_under_review: { title: "Payment screenshot submitted — under review", icon: Hourglass, tone: TONE.amber },
    paid: { title: `Payment approved, ready${audience === "creator" ? " for you to record" : ` for ${name}`}`, icon: Wallet, tone: TONE.green },
    accepted: { title: `${who} accepted the request`, icon: ThumbsUp, tone: TONE.brand },
    in_progress: { title: "Recording started", icon: Clapperboard, tone: TONE.amber },
    delivered: { title: "Video delivered", icon: Gift, tone: TONE.green },
    completed: { title: "Order completed", icon: PartyPopper, tone: TONE.green },
    declined: { title: `${who} rejected the request`, icon: X, tone: TONE.rose },
    expired: { title: "Order expired", icon: Hourglass, tone: TONE.rose },
    cancelled: { title: "Order cancelled", icon: Ban, tone: TONE.rose },
    refunded: { title: "Order refunded", icon: RotateCcw, tone: TONE.muted },
    disputed: { title: "Problem reported, under review", icon: ShieldAlert, tone: TONE.rose },
  };
  return lines[event.toStatus];
}

/** The order's history as a timeline, newest first. */
export function OrderActivity({ events, audience = "fan", creatorName }: { events: TrackerEvent[]; audience?: Audience; creatorName: string }) {
  return (
    <ol>
      {[...events].reverse().map((event, i) => {
        const { title, icon: Icon, tone } = describe(event, audience, creatorName);
        return (
          <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < events.length - 1 && <span aria-hidden className="absolute bottom-0 left-4 top-8 w-px bg-border" />}
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone, i === 0 && "ring-4 ring-brand/10")}>
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 pt-0.5">
              <span className={cn("block text-sm text-fg", i === 0 && "font-semibold")}>{title}</span>
              <span className="block text-xs text-muted tabular-nums">
                {dateTime(event.createdAt)}
                {event.isInternal && <span className="ml-2 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">Internal</span>}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
