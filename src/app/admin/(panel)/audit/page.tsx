import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listAuditLogs, listAuditActions } from "@/modules/admin/audit-query";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import Link from "next/link";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function one(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

export default async function AuditPage({ searchParams }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin) || !can(admin.role, "audit.read")) {
    redirect("/admin");
  }

  const sp = await searchParams;
  const action = one(sp.action) || undefined;
  const entityType = one(sp.entityType) || undefined;
  const statusRaw = one(sp.status);
  const status =
    statusRaw === "success" || statusRaw === "failed" || statusRaw === "denied"
      ? statusRaw
      : undefined;
  const q = one(sp.q) || undefined;
  const page = Math.max(1, Number(one(sp.page) || 1) || 1);

  const [result, actions] = await Promise.all([
    listAuditLogs({ action, entityType, status, q, page, pageSize: 50 }),
    listAuditActions(),
  ]);

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Audit log</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Append-only · {result.total} entries · read only
        </p>
      </div>

      <form className="flex flex-wrap gap-2 rounded-2xl border border-[#e8eee4] bg-white p-4">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search action, entity, user…"
          className="min-w-[12rem] flex-1 rounded-lg border border-[#e8eee4] px-3 py-2 text-sm"
        />
        <select
          name="action"
          defaultValue={action ?? ""}
          className="rounded-lg border border-[#e8eee4] px-3 py-2 text-sm"
        >
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="rounded-lg border border-[#e8eee4] px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="success">success</option>
          <option value="failed">failed</option>
          <option value="denied">denied</option>
        </select>
        <input
          name="entityType"
          defaultValue={entityType ?? ""}
          placeholder="entity type"
          className="w-36 rounded-lg border border-[#e8eee4] px-3 py-2 text-sm"
        />
        <button type="submit" className="btn-pill-primary px-4 py-2 text-sm">
          Filter
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3 text-left">When</th>
              <th className="px-4 py-3 text-left">Actor</th>
              <th className="px-4 py-3 text-left">Action</th>
              <th className="hidden px-4 py-3 text-left sm:table-cell">Entity</th>
              <th className="px-4 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8eee4]">
            {result.rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                  No audit rows match.
                </td>
              </tr>
            ) : (
              result.rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {formatDateTimeBd(r.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--color-dark)]">
                      {r.actor_username}
                    </p>
                    <p className="text-xs text-gray-400">{r.actor_role}</p>
                  </td>
                  <td className="max-w-[10rem] truncate px-4 py-3 font-mono text-xs sm:max-w-none">
                    {r.action}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-gray-600 sm:table-cell">
                    {r.entity_type}
                    {r.entity_id ? ` · ${r.entity_id}` : ""}
                  </td>
                  <td className="px-4 py-3 capitalize text-xs">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-gray-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/admin/audit?page=${page - 1}${action ? `&action=${action}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="font-semibold text-[var(--color-primary)]"
              >
                ← Prev
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/admin/audit?page=${page + 1}${action ? `&action=${action}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className="font-semibold text-[var(--color-primary)]"
              >
                Next →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
