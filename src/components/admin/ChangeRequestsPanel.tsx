"use client";

import { useCallback, useEffect, useState } from "react";
import LocalDateTime from "@/shared/ui/LocalDateTime";

type RequestRow = {
  id: number;
  entity: "product" | "category" | "stock";
  action: "create" | "update" | "delete";
  target_id: number | null;
  payload: string;
  status: string;
  requested_by: number;
  requester_name: string;
  requester_username: string;
  created_at: string | Date;
  review_note: string | null;
};

function summarizePayload(entity: string, action: string, payloadRaw: string): string {
  try {
    const p = JSON.parse(payloadRaw) as Record<string, unknown>;
    if (entity === "stock") {
      const rows = (p.rows as unknown[]) ?? [];
      return `${rows.length} stock row(s)`;
    }
    if (action === "delete") {
      return String(p.name ?? p.label ?? p.slug ?? `id ${p.target_id ?? ""}`);
    }
    const name = String(p.name ?? p.label ?? p.slug ?? "Change");
    if (entity === "product" && Array.isArray(p.variants)) {
      return `${name} · ${p.variants.length} variant(s)`;
    }
    return name;
  } catch {
    return "Invalid payload";
  }
}


export default function ChangeRequestsPanel({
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
    } catch {
      setError("Failed to load requests.");
    } finally {
      setLoading(false);
    }
  }, [entity, mode]);

  useEffect(() => {
    void load();
  }, [load]);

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
          return (
            <li key={row.id} className="px-4 py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-dark)]">
                    <span className="capitalize">{row.action}</span>
                    {" · "}
                    {summarizePayload(row.entity, row.action, row.payload)}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {row.requester_name} (@{row.requester_username}) ·{" "}
                    <LocalDateTime value={row.created_at} />
                    {row.target_id != null ? ` · #${row.target_id}` : ""}
                  </p>
                  {sameTargetCount > 0 && mode === "review" && (
                    <p className="mt-1 text-xs text-amber-700">
                      Warning: {sameTargetCount} other pending request(s) for the
                      same item. Approving later requests may overwrite earlier ones.
                    </p>
                  )}
                  {mode === "review" && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-medium text-gray-500">
                        View payload
                      </summary>
                      <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-[var(--color-light)] p-2 text-[11px] text-gray-700">
                        {(() => {
                          try {
                            return JSON.stringify(JSON.parse(row.payload), null, 2);
                          } catch {
                            return row.payload;
                          }
                        })()}
                      </pre>
                    </details>
                  )}
                </div>
                <div className="flex flex-shrink-0 flex-col gap-2 sm:items-end">
                  {mode === "review" ? (
                    <>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => decide(row.id, "approve")}
                          className="btn-pill-primary px-3 py-1.5 text-xs disabled:opacity-60"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => decide(row.id, "reject")}
                          className="btn-pill-outline px-3 py-1.5 text-xs disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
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
                        className="w-full rounded-lg border border-[#e8eee4] px-2 py-1 text-xs sm:w-48"
                      />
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
            </li>
          );
        })}
      </ul>
    </div>
  );
}
