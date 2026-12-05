"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OrderJumpForm() {
  const router = useRouter();
  const [ref, setRef] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = ref.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/admin/orders/${cleaned}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
      <input
        type="text"
        value={ref}
        onChange={(e) => setRef(e.target.value)}
        placeholder="Open order by ref (e.g. SYL-…)"
        className="min-w-[200px] flex-1 rounded-xl border border-[#e8eee4] bg-white px-4 py-2.5 text-sm font-mono outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
        aria-label="Order reference"
      />
      <button type="submit" className="btn-pill-primary px-5 py-2.5 text-sm">
        Open
      </button>
    </form>
  );
}
