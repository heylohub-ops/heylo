import { SubmitButton } from "@/components/ui/submit-button";
import { decideTalent } from "../actions";
import type { TalentStatus } from "../queries";

type Decision = "approve" | "reject" | "suspend";

const AVAILABLE: Record<TalentStatus, Decision[]> = {
  pending_review: ["approve", "reject"],
  draft: ["approve", "reject"],
  approved: ["suspend"],
  rejected: ["approve"],
  suspended: ["approve"],
};

const LABEL: Record<Decision, { text: string; pending: string }> = {
  approve: { text: "Approve", pending: "Approving…" },
  reject: { text: "Reject", pending: "Rejecting…" },
  suspend: { text: "Suspend", pending: "Suspending…" },
};

/** One tiny form per button, each posting to a server action, so they work without JS. */
export function TalentDecisionButtons({ talentId, status }: { talentId: string; status: TalentStatus }) {
  return (
    <div className="flex flex-wrap gap-2">
      {AVAILABLE[status].map((decision) => (
        <form key={decision} action={decideTalent}>
          <input type="hidden" name="talentId" value={talentId} />
          <input type="hidden" name="decision" value={decision} />
          <SubmitButton
            variant={decision === "approve" ? "primary" : "outline"}
            pendingLabel={LABEL[decision].pending}
            className="h-8 px-3 text-xs"
          >
            {decision === "approve" && status !== "pending_review" && status !== "draft" ? "Re-approve" : LABEL[decision].text}
          </SubmitButton>
        </form>
      ))}
    </div>
  );
}
