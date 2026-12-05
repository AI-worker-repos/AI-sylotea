"use client";

import { useState } from "react";

type PublicUser = {
  id: number;
  name: string;
  username: string;
  role: "admin" | "manager" | "staff";
  is_active: boolean;
  created_at: Date | string;
};

export default function TeamClient({
  currentUserId,
  initialUsers,
}: {
  currentUserId: number;
  initialUsers: PublicUser[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  async function refresh() {
    const res = await fetch("/api/admin/team");
    if (!res.ok) return;
    const data = (await res.json()) as { users: PublicUser[] };
    setUsers(data.users);
  }

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not create staff.");
        return;
      }
      setName("");
      setUsername("");
      setPassword("");
      await refresh();
    } catch {
      setError("Could not create staff.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: PublicUser) {
    if (user.id === currentUserId) return;
    const res = await fetch(`/api/admin/team/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !user.is_active }),
    });
    if (res.ok) await refresh();
  }

  async function submitReset(userId: number) {
    if (resetPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setError(null);
    const res = await fetch(`/api/admin/team/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: resetPassword }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Could not reset password.");
      return;
    }
    setResetId(null);
    setResetPassword("");
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={createStaff}
        className="rounded-2xl border border-[#e8eee4] bg-white p-5"
      >
        <h2 className="text-sm font-bold text-[var(--color-dark)]">
          Add Staff
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            required
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
          <input
            required
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoCapitalize="none"
            className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
          <input
            required
            type="password"
            placeholder="Initial password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
        </div>
        {error && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="btn-pill-primary mt-4 disabled:opacity-60"
        >
          {saving ? "Creating…" : "Create Staff"}
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[#e8eee4] bg-[var(--color-light)] text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Username</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-[#e8eee4] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--color-dark)]">
                  {user.name}
                </td>
                <td className="px-4 py-3 text-gray-600">{user.username}</td>
                <td className="px-4 py-3 text-gray-600">
                  {user.role === "admin" ? "Admin" : user.role === "manager" ? "Manager" : "Staff"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      user.is_active
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {user.id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => toggleActive(user)}
                        className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        {user.is_active ? "Deactivate" : "Reactivate"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResetId(user.id);
                        setResetPassword("");
                        setError(null);
                      }}
                      className="text-xs font-semibold text-gray-600 hover:underline"
                    >
                      Reset password
                    </button>
                  </div>
                  {resetId === user.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input
                        type="password"
                        minLength={8}
                        placeholder="New password"
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        className="rounded-lg border border-[#e8eee4] px-2 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => submitReset(user.id)}
                        className="text-xs font-semibold text-[var(--color-primary)]"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetId(null)}
                        className="text-xs text-gray-400"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
