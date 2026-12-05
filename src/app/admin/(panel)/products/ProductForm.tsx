"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/shared/lib/money";

interface VariantRow {
  label: string;
  price: string; // string while editing
  sort_order: number;
}

export interface ProductFormValues {
  slug: string;
  name: string;
  description: string;
  category_slug: string;
  image_url: string;
  image_path: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: string;
  owner_store_id: string;
  variants: VariantRow[];
}

interface NavCat { slug: string; label: string; emoji: string; }

interface Props {
  /** When editing an existing product, pass its id and initial values */
  productId?: number;
  initialValues?: Partial<ProductFormValues>;
  /** Available categories from DB — passed by the server parent page */
  categories?: NavCat[];
  stores?: { id: number; name: string }[];
  /** Staff submits for approval instead of writing live */
  submitForApproval?: boolean;
}

/** Placeholder until an image is uploaded after create. */
const PLACEHOLDER_IMAGE = "/img/logo.png";

const DEFAULT_VALUES: ProductFormValues = {
  slug: "",
  name: "",
  description: "",
  category_slug: "tea",
  image_url: PLACEHOLDER_IMAGE,
  image_path: null,
  is_active: true,
  is_featured: false,
  sort_order: "0",
  owner_store_id: "",
  variants: [{ label: "", price: "", sort_order: 0 }],
};

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function ProductForm({
  productId,
  initialValues,
  categories = [],
  stores = [],
  submitForApproval = false,
}: Props) {
  const router = useRouter();
  const isEdit = !!productId;
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [values, setValues] = useState<ProductFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  /** File chosen on create — uploaded after the product row exists. */
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  /* ─── Field helpers ─────────────────────────────────────────────── */
  function setField<K extends keyof ProductFormValues>(key: K, val: ProductFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: val }));
  }

  function handleNameChange(name: string) {
    setValues((prev) => ({
      ...prev,
      name,
      // Only auto-generate slug when creating new product
      slug: isEdit ? prev.slug : slugify(name),
    }));
  }

  /* ─── Variant helpers ───────────────────────────────────────────── */
  function addVariant() {
    setValues((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { label: "", price: "", sort_order: prev.variants.length },
      ],
    }));
  }

  function removeVariant(index: number) {
    setValues((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  }

  function updateVariant(index: number, key: "label" | "price", val: string) {
    setValues((prev) => {
      const updated = [...prev.variants];
      updated[index] = { ...updated[index], [key]: val };
      return { ...prev, variants: updated };
    });
  }

  /* ─── Image upload ──────────────────────────────────────────────── */
  function clearPendingFile() {
    setPendingFile(null);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (imageInputRef.current) imageInputRef.current.value = "";
  }

  function handleImageFilePick(file: File) {
    setError(null);
    if (!productId) {
      // Create mode: keep the file until after save, show local preview
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setPendingFile(file);
      return;
    }
    void uploadProductImage(productId, file);
  }

  async function uploadProductImage(
    id: number,
    file: File,
  ): Promise<{ ok: boolean; image_url?: string; image_path?: string; error?: string }> {
    setUploadingImage(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`/api/admin/products/${id}/image`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        image_url?: string;
        image_path?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        const msg = data.error ?? "Image upload failed.";
        setError(msg);
        return { ok: false, error: msg };
      }
      setField("image_url", data.image_url ?? values.image_url);
      setField("image_path", data.image_path ?? null);
      clearPendingFile();
      return {
        ok: true,
        image_url: data.image_url,
        image_path: data.image_path,
      };
    } catch {
      const msg = "Image upload failed. Please try again.";
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  async function handleDeleteImage() {
    if (!productId) return;
    if (!values.image_path) {
      setError("Only uploaded images can be deleted. Legacy or placeholder images stay as-is.");
      return;
    }
    setUploadingImage(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}/image`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Image deletion failed.");
        return;
      }
      setField("image_path", null);
    } catch {
      setError("Image deletion failed. Please try again.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function uploadStagingImage(
    file: File,
  ): Promise<{ ok: boolean; image_url?: string; image_path?: string; error?: string }> {
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/admin/media/upload", { method: "POST", body: form });
      const data = (await res.json()) as {
        ok?: boolean;
        image_url?: string;
        image_path?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error ?? "Image upload failed." };
      }
      return {
        ok: true,
        image_url: data.image_url,
        image_path: data.image_path,
      };
    } catch {
      return { ok: false, error: "Image upload failed. Please try again." };
    }
  }

  /* ─── Submit ────────────────────────────────────────────────────── */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedVariants = values.variants
      .filter((v) => v.label.trim() && v.price.trim())
      .map((v, i) => ({
        label: v.label.trim(),
        price: Math.round(parseFloat(v.price)),
        sort_order: i,
      }));

    if (parsedVariants.length === 0) {
      setError("Add at least one variant with a label and price.");
      return;
    }
    if (!values.owner_store_id) {
      setError("Choose the store that owns this product.");
      return;
    }

    let imageUrl = values.image_url.trim();
    let imagePath = values.image_path;

    setSaving(true);
    try {
      // Create mode with a pending file: stage upload first so the request payload includes it
      if (!isEdit && pendingFile) {
        const staged = await uploadStagingImage(pendingFile);
        if (!staged.ok) {
          setError(staged.error ?? "Image upload failed.");
          return;
        }
        imageUrl = staged.image_url ?? imageUrl;
        imagePath = staged.image_path ?? null;
        clearPendingFile();
      }

      const payload = {
        slug: values.slug.trim(),
        name: values.name.trim(),
        description: values.description.trim(),
        category_slug: values.category_slug,
        image_url: imageUrl,
        image_path: imagePath,
        is_active: values.is_active,
        is_featured: values.is_featured,
        sort_order: parseInt(values.sort_order || "0", 10),
        owner_store_id: Number(values.owner_store_id),
        variants: parsedVariants,
      };

      const url = isEdit
        ? `/api/admin/products/${productId}`
        : "/api/admin/products";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        productId?: number;
        pending?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to save product.");
        return;
      }

      if (data.pending) {
        setSuccessMsg(
          data.message ?? "Submitted for Super Admin approval. The live catalog is unchanged.",
        );
        return;
      }

      // After create (Super Admin), upload any image chosen on this form
      if (!isEdit && data.productId && pendingFile) {
        const upload = await uploadProductImage(data.productId, pendingFile);
        if (!upload.ok) {
          router.push(`/admin/products/${data.productId}`);
          router.refresh();
          return;
        }
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Request failed. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  /* ─── Delete ────────────────────────────────────────────────────── */
  async function handleDelete() {
    if (!productId) return;
    const confirmMsg = submitForApproval
      ? `Request deletion of "${values.name}"? A Super Admin must approve before it is removed.`
      : `Delete "${values.name}"? This cannot be undone.`;
    if (!confirm(confirmMsg)) return;
    setDeleting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      const data = (await res.json()) as {
        ok?: boolean;
        pending?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to delete product.");
        return;
      }
      if (data.pending) {
        setSuccessMsg(
          data.message ?? "Delete submitted for Super Admin approval.",
        );
        return;
      }
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Request failed. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  /* ─── Render ────────────────────────────────────────────────────── */
  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {submitForApproval && (
        <div className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm text-gray-600">
          You are signed in as Staff. Saving will submit a change request for Super
          Admin approval. The live catalog will not update until approved.
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {successMsg}
        </div>
      )}

      {/* Name + Slug */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
            Product name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={values.name}
            onChange={(e) => handleNameChange(e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            placeholder="e.g. Black Tea"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
            Slug <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={values.slug}
            onChange={(e) => setField("slug", slugify(e.target.value))}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm font-mono focus:border-[var(--color-primary)] focus:outline-none"
            placeholder="e.g. black-tea"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
          Description
        </label>
        <textarea
          rows={3}
          value={values.description}
          onChange={(e) => setField("description", e.target.value)}
          className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          placeholder="Short product description…"
        />
      </div>

      {stores.length > 0 && (
        <div>
          <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
            Store <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={values.owner_store_id}
            onChange={(e) => setField("owner_store_id", e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          >
            <option value="">Choose a store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-400">Internal only. Customers never see this.</p>
        </div>
      )}

      {/* Category + Sort order */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={values.category_slug}
            onChange={(e) => setField("category_slug", e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
            Sort order
          </label>
          <input
            type="number"
            min={0}
            value={values.sort_order}
            onChange={(e) => setField("sort_order", e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
          <p className="mt-1 text-xs text-gray-400">Lower numbers appear first</p>
        </div>
      </div>

      {/* Image */}
      <div>
        <label className="block text-sm font-semibold text-[var(--color-dark)] mb-1">
          Product image
        </label>
        <div className="flex items-start gap-4">
          {(localPreview || values.image_url) && (
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--color-light)]">
              {localPreview ? (
                // Local blob preview — next/image cannot optimize blob: URLs
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={localPreview}
                  alt={values.name || "Product"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Image
                  src={values.image_url}
                  alt={values.name || "Product"}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              )}
            </div>
          )}
          <div className="flex-1 space-y-2">
            {isEdit && (
              <input
                type="text"
                value={values.image_url}
                onChange={(e) => setField("image_url", e.target.value)}
                className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                placeholder="/img/category/product.jpg  or  https://…"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageFilePick(file);
                }}
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={uploadingImage || saving}
                className="rounded-xl border border-[#e8eee4] px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors disabled:opacity-50"
              >
                {uploadingImage
                  ? "Uploading…"
                  : pendingFile
                    ? "Change selected image"
                    : isEdit
                      ? "Upload new image"
                      : "Choose image"}
              </button>
              {pendingFile && (
                <button
                  type="button"
                  onClick={clearPendingFile}
                  disabled={uploadingImage || saving}
                  className="rounded-xl border border-[#e8eee4] px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-50"
                >
                  Clear
                </button>
              )}
              {isEdit && values.image_path && (
                <button
                  type="button"
                  onClick={handleDeleteImage}
                  disabled={uploadingImage}
                  className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  Remove image
                </button>
              )}
            </div>
            {!isEdit && (
              <p className="text-xs text-gray-400">
                {pendingFile
                  ? `Selected: ${pendingFile.name} — will upload when you create the product.`
                  : "Optional. The image uploads when you create the product."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Variants */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-semibold text-[var(--color-dark)]">
            Variants <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={addVariant}
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
          >
            + Add variant
          </button>
        </div>
        <div className="space-y-2">
          {values.variants.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={v.label}
                onChange={(e) => updateVariant(i, "label", e.target.value)}
                placeholder="Size / weight (e.g. 250g)"
                className="flex-1 rounded-xl border border-[#e8eee4] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
              />
              <div className="relative flex-1">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-gray-400">
                  ৳
                </span>
                <input
                  type="number"
                  min={1}
                  value={v.price}
                  onChange={(e) => updateVariant(i, "price", e.target.value)}
                  placeholder="Price"
                  className="w-full rounded-xl border border-[#e8eee4] py-2 pl-7 pr-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              {v.price && !isNaN(parseFloat(v.price)) && (
                <span className="hidden min-w-[60px] text-xs font-semibold text-[var(--color-primary)] sm:block">
                  {formatPrice(Math.round(parseFloat(v.price)))}
                </span>
              )}
              {values.variants.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeVariant(i)}
                  className="shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  aria-label="Remove variant"
                >
                  <svg width={14} height={14} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Flags */}
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={values.is_active}
            onChange={(e) => setField("is_active", e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--color-primary)]"
          />
          <span className="text-sm font-medium text-[var(--color-dark)]">Active (visible on site)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={values.is_featured}
            onChange={(e) => setField("is_featured", e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--color-primary)]"
          />
          <span className="text-sm font-medium text-[var(--color-dark)]">Featured (show in home carousel)</span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="btn-pill-primary disabled:opacity-60"
        >
          {saving
            ? "Saving…"
            : submitForApproval
              ? isEdit
                ? "Submit for approval"
                : "Submit create for approval"
              : isEdit
                ? "Save changes"
                : "Create product"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="btn-pill-outline"
        >
          Cancel
        </button>
        {isEdit && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="ml-auto rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            {deleting
              ? "Deleting…"
              : submitForApproval
                ? "Request delete"
                : "Delete product"}
          </button>
        )}
      </div>
    </form>
  );
}
