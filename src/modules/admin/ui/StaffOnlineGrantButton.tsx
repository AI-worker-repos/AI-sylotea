"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StaffOnlineGrantButton({
  userId,
  canManageOnlineOrders,
}: {
  userId: number;
  canManageOnlineOrders: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(canManageOnlineOrders);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    const next = !value;
    try {
      const res = await fetch(`/api/admin/staff/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ can_manage_online_orders: next }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Update failed.");
        return;
      }
      setValue(next);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
          value
            ? "bg-[var(--color-light)] text-[var(--color-primary)]"
            : "bg-gray-100 text-gray-600"
        }`}
      >
        {busy ? "…" : value ? "Online orders: on" : "Online orders: off"}
      </button>
      {error && <span className="text-[11px] text-red-600">{error}</span>}
    </div>
  );
}
