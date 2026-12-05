"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublishState } from "@/shared/db/schema";
import { publishStateLabel } from "@/modules/catalog/sellability";

export default function ProductLifecycleActions({
  productId,
  publishState,
  rejectionReason,
  role,
}: {
  productId: number;
  publishState: PublishState;
  rejectionReason?: string | null;
  role: "admin" | "manager";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [requestId, setRequestId] = useState<number | null>(null);

  useEffect(() => {
    if (publishState !== "pending_publish" && publishState !== "edit_pending") {
      setRequestId(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/admin/change-requests?entity=product&status=pending`,
        );
        const data = await res.json();
        const match = (data.requests ?? []).find(
          (r: { id: number; target_id: number | null; kind?: string }) =>
            r.target_id === productId &&
            (r.kind === "product_publish" || r.kind === "product_edit"),
        );
        if (!cancelled) setRequestId(match?.id ?? null);
      } catch {
        if (!cancelled) setRequestId(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [productId, publishState]);

  async function lifecycle(action: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function review(action: string, reason?: string) {
    if (!requestId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/product-requests/${requestId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8eee4] bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-[var(--color-dark)]">Status</span>
        <span className="rounded-lg bg-[var(--color-light)] px-2 py-1 text-sm">
          {publishStateLabel(publishState)}
        </span>
      </div>
      {rejectionReason && (
        <p className="mb-2 text-sm text-red-700">Rejection: {rejectionReason}</p>
      )}
      {error && <p className="mb-2 text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {role === "manager" &&
          (publishState === "draft" || publishState === "rejected_publish") && (
            <button
              type="button"
              disabled={busy}
              className="btn-pill-primary"
              onClick={() => void lifecycle("submit_publish")}
            >
              Submit for publish
            </button>
          )}
        {role === "manager" && publishState === "edit_pending" && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            onClick={() => void lifecycle("withdraw_edit")}
          >
            Withdraw pending edit
          </button>
        )}
        {role === "admin" && publishState !== "live" && (
          <button
            type="button"
            disabled={busy}
            className="btn-pill-primary"
            onClick={() => void lifecycle("set_live")}
          >
            Set live (admin)
          </button>
        )}
      </div>

      {role === "admin" &&
        (publishState === "pending_publish" || publishState === "edit_pending") &&
        requestId != null && (
          <div className="mt-4 space-y-2 border-t border-[#e8eee4] pt-3">
            <p className="text-sm text-gray-600">Pending request #{requestId}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                className="rounded-lg bg-green-600 px-3 py-1.5 text-sm text-white"
                onClick={() => void review("approve")}
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busy || !rejectReason.trim()}
                className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700"
                onClick={() => void review("reject", rejectReason)}
              >
                Reject
              </button>
            </div>
            <input
              className="w-full rounded-lg border border-[#d5e0d0] px-3 py-2 text-sm"
              placeholder="Rejection reason (required to reject)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
        )}
    </div>
  );
}
