"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type StoreType = "online" | "offline" | "both";

export interface UnassignedStore {
  id: number;
  name: string;
  store_type: StoreType;
}

export default function ManagersClient({ unassigned }: { unassigned: UnassignedStore[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"existing" | "new">(unassigned.length > 0 ? "existing" : "new");
  const [existingStoreId, setExistingStoreId] = useState(unassigned[0]?.id ?? 0);
  const [storeName, setStoreName] = useState("");
  const [storeType, setStoreType] = useState<StoreType>("both");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/managers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "existing"
            ? { name, username, password, existingStoreId }
            : { name, username, password, storeName, storeType },
        ),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not create the manager.");
        return;
      }
      setName("");
      setUsername("");
      setPassword("");
      setStoreName("");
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

      {unassigned.length > 0 && (
        <div className="flex gap-4 text-sm sm:col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={mode === "existing"}
              onChange={() => setMode("existing")}
            />
            Give an existing store
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={mode === "new"} onChange={() => setMode("new")} />
            Create a new store
          </label>
        </div>
      )}

      {mode === "existing" && unassigned.length > 0 ? (
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-semibold text-[var(--color-dark)]">Store</span>
          <select
            value={existingStoreId}
            onChange={(e) => setExistingStoreId(Number(e.target.value))}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
          >
            {unassigned.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.store_type})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-[var(--color-dark)]">Store name</span>
            <input
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold text-[var(--color-dark)]">Store type</span>
            <select
              value={storeType}
              onChange={(e) => setStoreType(e.target.value as StoreType)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            >
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="both">Online + Offline</option>
            </select>
          </label>
        </>
      )}

      {error && (
        <p className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={saving} className="btn-pill-primary">
          {saving ? "Creating…" : "Create manager"}
        </button>
      </div>
    </form>
  );
}
