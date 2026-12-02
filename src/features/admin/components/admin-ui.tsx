import { cn } from "@/lib/utils";
import { DashboardSkeleton } from "@/components/shared/dashboard-ui";
import type { TalentStatus } from "../queries";

export const STATUS_LABEL: Record<TalentStatus, string> = {
  pending_review: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
  draft: "Draft",
};

// Status always shows as a word, never colour alone.
const STATUS_STYLE: Record<TalentStatus, string> = {
  pending_review: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rejected: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  suspended: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  draft: "border-border bg-surface-2 text-muted",
};

export function StatusBadge({ status }: { status: TalentStatus }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium", STATUS_STYLE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export { PageTitle, Panel, formatDate } from "@/components/shared/dashboard-ui";
export const AdminSkeleton = DashboardSkeleton;
