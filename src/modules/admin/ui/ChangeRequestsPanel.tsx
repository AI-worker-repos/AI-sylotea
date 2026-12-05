"use client";

import { useCallback, useEffect, useState } from "react";
import LocalDateTime from "@/shared/ui/LocalDateTime";
import ChangeRequestDetails, {
  changeRequestHeadline,
} from "@/modules/admin/ui/ChangeRequestDetails";
import PanelErrorBoundary from "@/modules/admin/ui/PanelErrorBoundary";

type RequestRow = {
  id: number;
  entity: "product" | "category" | "stock";
  action: "create" | "update" | "delete";
  target_id: number | null;
  payload: unknown;
  status: string;
  requested_by: number;
  requester_name: string;
  requester_username: string;
  created_at: string | Date;
  review_note: string | null;
};

function ChangeRequestsPanelInner({
  entity,
  mode,
}: {
  entity: "product" | "category" | "stock";
  /** Super Admin reviews all; Staff sees own pending */
  mode: "review" | "mine";
}) {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState<Record<number, string>>({});
  const [productNames, setProductNames] = useState<Record<number, string>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        entity,
        status: "pending",
      });
      if (mode === "mine") qs.set("mine", "1");
      const res = await fetch(`/api/admin/change-requests?${qs}`);
      const data = (await res.json()) as {
        requests?: RequestRow[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load requests.");
        return;
      }
      setRows(data.requests ?? []);
      setExpandedId(null);
    } catch {
      setError("Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [entity, mode]);

  useEffect(() => {
    void load();
  }, [load]);

  // Resolve product names for stock previews (Super Admin + staff).
  useEffect(() => {
    if (entity !== "stock") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/products");
        if (!res.ok) return;
        const data = (await res.json()) as {
          products?: Array<{ id: number; name: string }>;
        };
        if (cancelled) return;
        const names: Record<number, string> = {};
        for (const p of data.products ?? []) {
          if (typeof p.id === "number" && typeof p.name === "string") {
            names[p.id] = p.name;
          }
        }
        setProductNames(names);
      } catch {
        /* preview still works with Product #id */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entity]);

  async function decide(id: number, decision: "approve" | "reject" | "cancel") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/change-requests/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          review_note: rejectNote[id] ?? "",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      await load();
      if (decision === "approve") {
        window.location.reload();
      }
    } catch {
      setError("Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-gray-500">Loading pending changes…</p>
    );
  }

  if (rows.length === 0) {
    return mode === "review" ? null : (
      <p className="text-sm text-gray-500">No pending requests from you.</p>
    );
  }

  return (
    <div className="rounded-2xl border border-[#e8eee4] bg-white">
      <div className="border-b border-[#e8eee4] px-4 py-3">
        <h2 className="text-sm font-bold text-[var(--color-dark)]">
          {mode === "review" ? "Pending approvals" : "Your pending requests"}
          <span className="ml-2 rounded-full bg-[var(--color-light)] px-2 py-0.5 text-xs font-semibold text-[var(--color-primary)]">
            {rows.length}
          </span>
        </h2>
        {mode === "review" && (
          <p className="mt-1 text-xs text-gray-500">
            Review what staff asked to change, then approve or reject. Nothing is
            applied until you approve.
          </p>
        )}
      </div>
      {error && (
        <p className="mx-4 mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <ul className="divide-y divide-[#e8eee4]">
        {rows.map((row) => {
          const sameTargetCount =
            row.target_id == null
              ? 0
              : rows.filter(
                  (r) =>
                    r.id !== row.id &&
                    r.target_id === row.target_id &&
                    r.entity === row.entity,
                ).length;
          const open = expandedId === row.id;
          let headline = "Pending change request";
          try {
            headline = changeRequestHeadline(
              row.entity,
              row.action,
              row.payload,
            );
          } catch {
            /* keep fallback */
          }

          return (
            <li key={row.id} className="px-4 py-3">
              <button
                type="button"
                onClick={() =>
                  setExpandedId((prev) => (prev === row.id ? null : row.id))
                }
                className="flex w-full items-start justify-between gap-3 text-left"
                aria-expanded={open}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-dark)]">
                    {headline}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {row.requester_name || "Staff"} (@
                    {row.requester_username || "unknown"}) ·{" "}
                    <span className="inline">
                      <LocalDateTime value={row.created_at} />
                    </span>
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 text-xs font-semibold text-[var(--color-primary)]">
                  <span className="sm:hidden">{open ? "Hide ▲" : "Details ▼"}</span>
                  <span className="hidden sm:inline">
                    {open ? "Hide details ▲" : "View details ▼"}
                  </span>
                </span>
              </button>

              {sameTargetCount > 0 && mode === "review" && (
                <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Warning: {sameTargetCount} other pending request
                  {sameTargetCount === 1 ? "" : "s"} for the same item. Approving
                  later requests may overwrite earlier ones.
                </p>
              )}

              {open && (
                <div className="mt-3 space-y-3 rounded-xl border border-[#e8eee4] bg-[var(--color-light)]/60 p-3 sm:p-4">
                  <ChangeRequestDetails
                    entity={row.entity}
                    action={row.action}
                    payloadRaw={row.payload}
                    productNames={productNames}
                  />

                  <div className="flex flex-col gap-2 border-t border-[#e8eee4] pt-3 sm:flex-row sm:items-end sm:justify-between">
                    {mode === "review" ? (
                      <>
                        <input
                          type="text"
                          placeholder="Reject note (optional)"
                          value={rejectNote[row.id] ?? ""}
                          onChange={(e) =>
                            setRejectNote((prev) => ({
                              ...prev,
                              [row.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-[#e8eee4] bg-white px-3 py-2 text-xs sm:max-w-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => decide(row.id, "approve")}
                            className="btn-pill-primary px-4 py-2 text-xs disabled:opacity-60"
                          >
                            Approve & apply
                          </button>
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => decide(row.id, "reject")}
                            className="btn-pill-outline px-4 py-2 text-xs disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => decide(row.id, "cancel")}
                        className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-60"
                      >
                        Cancel request
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ChangeRequestsPanel(props: {
  entity: "product" | "category" | "stock";
  mode: "review" | "mine";
}) {
  return (
    <PanelErrorBoundary title="Pending change requests could not be displayed.">
      <ChangeRequestsPanelInner {...props} />
    </PanelErrorBoundary>
  );
}
