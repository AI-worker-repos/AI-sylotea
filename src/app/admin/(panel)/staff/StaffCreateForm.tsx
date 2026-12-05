"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StaffCreateForm({ storeId }: { storeId: number }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password, storeId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not create the staff account.");
        return;
      }
      setName("");
      setUsername("");
      setPassword("");
      router.refresh();
    } catch {
      setError("Request failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm">
        <span className="mb-1 block font-semibold text-[var(--color-dark)]">Name</span>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-semibold text-[var(--color-dark)]">Username</span>
        <input
          required
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          autoComplete="off"
          className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <label className="block text-sm sm:col-span-2">
        <span className="mb-1 block font-semibold text-[var(--color-dark)]">Password</span>
        <input
          required
          type="password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      {error && (
        <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={saving} className="btn-pill-primary">
          {saving ? "Creating…" : "Create staff"}
        </button>
      </div>
    </form>
  );
}
