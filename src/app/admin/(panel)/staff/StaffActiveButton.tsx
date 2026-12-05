"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StaffActiveButton({
  userId,
  isActive,
}: {
  userId: number;
  isActive: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !isActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update this account.");
        return;
      }
      router.refresh();
    } catch {
      setError("Request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className="text-xs font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline disabled:opacity-50"
      >
        {busy ? "Saving…" : isActive ? "Deactivate" : "Activate"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
