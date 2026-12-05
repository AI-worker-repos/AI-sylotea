"use client";

import { useCallback, useEffect, useState } from "react";

type CommissionRow = {
  id: number;
  store_id: number;
  channel: "online" | "offline";
  rate_bps: number;
  status: "offered" | "accepted" | "rejected" | "superseded";
  offered_at: string;
  effective_from: string | null;
  note: string | null;
};

function formatRate(bps: number) {
  return `${(bps / 100).toFixed(2)}%`;
}

export default function CommissionPanel({
  storeId,
  storeType,
  mode,
}: {
  storeId: number;
  storeType: "online" | "offline" | "both";
  mode: "admin" | "manager";
}) {
  const channels =
    storeType === "online"
      ? (["online"] as const)
      : storeType === "offline"
        ? (["offline"] as const)
        : (["online", "offline"] as const);

  const [rows, setRows] = useState<CommissionRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rateBps, setRateBps] = useState(1000);
  const [channel, setChannel] = useState<(typeof channels)[number]>(channels[0]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/commissions?storeId=${storeId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load");
      setRows(data.commissions ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, [storeId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitOffer(propose: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/commissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          channel,
          rateBps,
          mode: propose ? "propose" : "offer",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function respond(id: number, action: "accept" | "reject") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/commissions/${id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  const openOffers = rows.filter((r) => r.status === "offered");
  const accepted = rows.filter((r) => r.status === "accepted");

  return (
    <section className="rounded-2xl border border-[#e8eee4] bg-white p-4 sm:p-6">
      <h2 className="mb-1 font-bold text-[var(--color-dark)]">Commission agreements</h2>
      <p className="mb-4 text-sm text-gray-500">
        Rates are versioned. Accepting a new offer supersedes the previous accepted rate for that
        channel. The app records the agreement; it does not move money.
      </p>

      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        {accepted.length === 0 && (
          <span className="text-gray-500">No accepted rates yet.</span>
        )}
        {accepted.map((r) => (
          <span
            key={r.id}
            className="rounded-lg bg-[var(--color-light)] px-3 py-1.5 font-medium text-[var(--color-dark)]"
          >
            {r.channel}: {formatRate(r.rate_bps)} accepted
          </span>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-gray-500">Channel</span>
          <select
            className="rounded-lg border border-[#d5e0d0] px-3 py-2"
            value={channel}
            onChange={(e) => setChannel(e.target.value as (typeof channels)[number])}
          >
            {channels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-gray-500">Rate (basis points)</span>
          <input
            type="number"
            min={0}
            max={10000}
            className="w-32 rounded-lg border border-[#d5e0d0] px-3 py-2"
            value={rateBps}
            onChange={(e) => setRateBps(Number(e.target.value))}
          />
          <span className="ml-2 text-gray-500">{formatRate(rateBps)}</span>
        </label>
        {mode === "admin" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitOffer(false)}
            className="btn-pill-primary"
          >
            Offer rate
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitOffer(true)}
            className="btn-pill-primary"
          >
            Propose change
          </button>
        )}
      </div>

      {openOffers.length > 0 && (
        <div className="mb-4 space-y-2">
          <h3 className="text-sm font-semibold text-[var(--color-dark)]">Open offers</h3>
          {openOffers.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e8eee4] px-3 py-2 text-sm"
            >
              <span>
                {r.channel} · {formatRate(r.rate_bps)}
              </span>
              {mode === "manager" && (
                <span className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-lg bg-green-600 px-3 py-1 text-white"
                    onClick={() => void respond(r.id, "accept")}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="rounded-lg border border-gray-300 px-3 py-1"
                    onClick={() => void respond(r.id, "reject")}
                  >
                    Reject
                  </button>
                </span>
              )}
              {mode === "admin" && (
                <span className="text-gray-400">Waiting for manager</span>
              )}
            </div>
          ))}
        </div>
      )}

      <details className="text-sm text-gray-600">
        <summary className="cursor-pointer font-medium text-[var(--color-dark)]">
          Full history ({rows.length})
        </summary>
        <ul className="mt-2 space-y-1">
          {rows.map((r) => (
            <li key={r.id}>
              #{r.id} {r.channel} {formatRate(r.rate_bps)} — {r.status}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
