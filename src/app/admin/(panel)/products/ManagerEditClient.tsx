"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProductFormValues } from "./ProductForm";

/**
 * Manager edit submits a proposed snapshot (hides product until admin decides).
 * Direct catalog writes stay admin-only.
 */
export default function ManagerEditClient({
  productId,
  initialValues,
  publishState,
}: {
  productId: number;
  initialValues: ProductFormValues;
  publishState: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const canSubmit =
    publishState === "live" || publishState === "suspended";

  async function submitEdit() {
    setBusy(true);
    setError(null);
    setOk(false);
    try {
      const proposed = {
        slug: values.slug,
        name: values.name,
        description: values.description || null,
        category_slug: values.category_slug,
        image_url: values.image_url,
        image_path: values.image_path,
        is_featured: values.is_featured,
        sort_order: Number(values.sort_order) || 0,
        variants: values.variants.map((v, i) => ({
          label: v.label,
          price: Number(v.price),
          sort_order: v.sort_order ?? i,
        })),
      };
      const res = await fetch(`/api/admin/products/${productId}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit_edit", proposed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setOk(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Submitting an edit hides this product from the shop and counter until an admin
        approves it (or you withdraw while it is pending).
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {ok && <p className="text-sm text-green-700">Edit submitted for review.</p>}

      <label className="block text-sm">
        <span className="text-gray-500">Name</span>
        <input
          className="mt-1 w-full rounded-lg border border-[#d5e0d0] px-3 py-2"
          value={values.name}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
          disabled={!canSubmit}
        />
      </label>
      <label className="block text-sm">
        <span className="text-gray-500">Description</span>
        <textarea
          className="mt-1 w-full rounded-lg border border-[#d5e0d0] px-3 py-2"
          rows={4}
          value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          disabled={!canSubmit}
        />
      </label>

      <button
        type="button"
        disabled={busy || !canSubmit}
        className="btn-pill-primary"
        onClick={() => void submitEdit()}
      >
        {busy ? "Submitting…" : "Submit edit for approval"}
      </button>
    </div>
  );
}
