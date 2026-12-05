"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function LoginForm({ next = "/account/orders" }: { next?: string }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Sign-in failed.");
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-md space-y-4">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <label className="block text-sm font-semibold">
        Mobile number
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
          placeholder="017XXXXXXXX"
        />
      </label>
      <label className="block text-sm font-semibold">
        Password
        <input
          required
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <button type="submit" disabled={busy} className="btn-pill-primary w-full">
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-gray-500">
        New here?{" "}
        <Link href="/account/register" className="font-semibold text-[var(--color-primary)]">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not create account.");
        return;
      }
      router.push("/account/orders");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-md space-y-4">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <label className="block text-sm font-semibold">
        Full name
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <label className="block text-sm font-semibold">
        Mobile number
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
          placeholder="017XXXXXXXX"
        />
      </label>
      <label className="block text-sm font-semibold">
        Email
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <label className="block text-sm font-semibold">
        Password (min 8)
        <input
          required
          type="password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#e8eee4] px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)]"
        />
      </label>
      <button type="submit" disabled={busy} className="btn-pill-primary w-full">
        {busy ? "Creating…" : "Create account"}
      </button>
      <p className="text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/account/login" className="font-semibold text-[var(--color-primary)]">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-sm font-semibold text-gray-500 hover:text-[var(--color-primary)]"
      onClick={async () => {
        await fetch("/api/customer/logout", { method: "POST" });
        router.push("/account/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
