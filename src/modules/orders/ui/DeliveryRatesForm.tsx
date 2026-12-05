"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DELIVERY_ZONES } from "@/shared/db/schema";
import { deliveryZones } from "@/shared/config/delivery";

export type RateDraft = {
  zone: (typeof DELIVERY_ZONES)[number];
  chargeBdt: number;
  freeDeliveryThresholdBdt: number;
};

interface Props {
  storeId: number;
  initialRates: RateDraft[];
}

function defaults(): RateDraft[] {
  return DELIVERY_ZONES.map((zone) => ({
    zone,
    chargeBdt: deliveryZones[zone].charge,
    freeDeliveryThresholdBdt: 0,
  }));
}

export default function DeliveryRatesForm({ storeId, initialRates }: Props) {
  const router = useRouter();
  const [rates, setRates] = useState<RateDraft[]>(() => {
    if (initialRates.length === 5) return initialRates;
    const map = new Map(initialRates.map((r) => [r.zone, r]));
    return defaults().map((d) => map.get(d.zone) ?? d);
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateZone(
    zone: RateDraft["zone"],
    patch: Partial<Pick<RateDraft, "chargeBdt" | "freeDeliveryThresholdBdt">>,
  ) {
    setRates((prev) =>
      prev.map((r) => (r.zone === zone ? { ...r, ...patch } : r)),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/delivery-rates`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rates }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save rates.");
        return;
      }
      setMsg("Delivery rates saved.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {msg && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {msg}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3 text-left">Zone</th>
              <th className="px-4 py-3 text-left">Charge (৳)</th>
              <th className="px-4 py-3 text-left">Free over (৳)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8eee4]">
            {rates.map((r) => (
              <tr key={r.zone}>
                <td className="px-4 py-3 font-medium text-[var(--color-dark)]">
                  {deliveryZones[r.zone].label}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={r.chargeBdt}
                    onChange={(e) =>
                      updateZone(r.zone, {
                        chargeBdt: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-28 rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={r.freeDeliveryThresholdBdt}
                    onChange={(e) =>
                      updateZone(r.zone, {
                        freeDeliveryThresholdBdt: Math.max(
                          0,
                          Math.floor(Number(e.target.value) || 0),
                        ),
                      })
                    }
                    className="w-32 rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm outline-none focus:border-[var(--color-primary)]"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">0 = never free</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500">
        Free threshold applies only to your merchandise subtotal for that zone — not the
        whole cart when other sellers ship separately.
      </p>

      <button type="submit" disabled={saving} className="btn-pill-primary">
        {saving ? "Saving…" : "Save delivery rates"}
      </button>
    </form>
  );
}
