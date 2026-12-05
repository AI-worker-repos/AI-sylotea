import type { PublishState } from "@/shared/db/schema";

/** Customer-facing and POS sellable = Live only. */
export function isProductSellable(
  row: { publish_state?: PublishState | null; is_active?: boolean | null },
): boolean {
  if (row.publish_state != null) {
    return row.publish_state === "live";
  }
  // Legacy fallback while migrating callers
  return row.is_active === true;
}

export function isActiveForPublishState(state: PublishState): boolean {
  return state === "live";
}

export function publishStateLabel(state: PublishState): string {
  switch (state) {
    case "draft":
      return "Draft";
    case "pending_publish":
      return "Pending publish";
    case "rejected_publish":
      return "Rejected";
    case "live":
      return "Live";
    case "edit_pending":
      return "Edit pending";
    case "suspended":
      return "Suspended";
    default:
      return state;
  }
}
