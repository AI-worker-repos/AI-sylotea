"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminReturnActions({
  returnId,
  status,
  isAdmin,
}: {
  returnId: number;
  status: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(action: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      const path =
        action === "resolve"
          ? `/api/admin/returns/${returnId}/resolve`
          : `/api/admin/returns/${returnId}`;
      const body =
        action === "resolve"
          ? {
              resolutionNote: note || "Resolved by admin",
              recordRefund: Boolean(extra.recordRefund),
              refundAmountBdt: typeof amount === "number" ? amount : 0,
            }
          : { action, decisionNote: note, ...extra };
      const res = await fetch(path, {
        method: action === "resolve" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Action failed.");
        return;
      }
      setMsg("Updated.");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#e8eee4] bg-white p-4">
      <label className="block text-xs font-semibold text-gray-500">
        Note
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block text-xs font-semibold text-gray-500">
        Amount (optional)
        <input
          type="number"
          min={0}
          value={amount}
          onChange={(e) =>
            setAmount(e.target.value === "" ? "" : Math.floor(Number(e.target.value) || 0))
          }
          className="mt-1 w-32 rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {status === "requested" && (
          <>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white"
              onClick={() =>
                call("decide", {
                  decision: "approve",
                  approvedAmountBdt: typeof amount === "number" ? amount : undefined,
                })
              }
            >
              Approve
            </button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
              onClick={() => call("decide", { decision: "reject" })}
            >
              Reject
            </button>
          </>
        )}
        {status === "manager_approved" && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white"
            onClick={() =>
              call("refund", {
                approvedAmountBdt: typeof amount === "number" ? amount : undefined,
              })
            }
          >
            Record refund
          </button>
        )}
        {(status === "manager_rejected" || status === "manager_approved") && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border border-[#e8eee4] px-3 py-1.5 text-xs font-semibold text-[var(--color-dark)]"
            onClick={() =>
              call("dispute", {
                disputeNote: note || "Escalated for admin review",
              })
            }
          >
            Escalate dispute
          </button>
        )}
        {isAdmin && status === "disputed" && (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
            onClick={() => call("resolve", { recordRefund: typeof amount === "number" && amount > 0 })}
          >
            Resolve dispute
          </button>
        )}
      </div>
      {msg && <p className="text-xs text-green-700">{msg}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
