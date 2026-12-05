"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export interface CategoryFormValues {
  slug: string;
  label: string;
  emoji: string;
  description: string;
  image_url: string;
  image_path: string | null;
  sort_order: string;
  is_active: boolean;
}

const DEFAULT_VALUES: CategoryFormValues = {
  slug: "",
  label: "",
  emoji: "",
  description: "",
  image_url: "",
  image_path: null,
  sort_order: "0",
  is_active: true,
};

interface Props {
  categoryId?: number;
  initialValues?: CategoryFormValues;
  submitForApproval?: boolean;
}

export default function CategoryForm({
  categoryId,
  initialValues,
  submitForApproval = false,
}: Props) {
  const router = useRouter();
  const [values, setValues] = useState<CategoryFormValues>(initialValues ?? DEFAULT_VALUES);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(
    initialValues?.image_url || null,
  );
  /** File chosen on create — uploaded after the category row exists. */
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEditing = Boolean(categoryId);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function setField<K extends keyof CategoryFormValues>(key: K, value: CategoryFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  // Auto-generate slug from label (only when creating)
  function handleLabelChange(label: string) {
    setField("label", label);
    if (!isEditing && !values.slug) {
      const slug = label
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      setField("slug", slug);
    }
  }

  function clearPendingFile() {
    setPendingFile(null);
    setImagePreview((prev) => {
      if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
      return values.image_url || null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function uploadCategoryImage(
    id: number,
    file: File,
  ): Promise<{ ok: boolean; error?: string }> {
    setImageUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);

    try {
      const res = await fetch(`/api/admin/categories/${id}/image`, {
        method: "POST",
        body: fd,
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
      setField("image_url", data.image_url ?? "");
      setField("image_path", data.image_path ?? null);
      setImagePreview((prev) => {
        if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
        return data.image_url ?? null;
      });
      setPendingFile(null);
      return { ok: true };
    } catch {
      const msg = "Network error during image upload.";
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!categoryId) {
      // Create mode: keep the file until after save, show local preview
      setImagePreview((prev) => {
        if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setPendingFile(file);
      return;
    }

    await uploadCategoryImage(categoryId, file);
  }

  async function handleDeleteImage() {
    if (!categoryId) return;
    if (!values.image_path) {
      setError("Only uploaded images can be deleted. Legacy images are served from the server.");
      return;
    }
    setImageUploading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}/image`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Image deletion failed.");
      } else {
        setField("image_url", "");
        setField("image_path", null);
        setImagePreview(null);
      }
    } catch {
      setError("Network error during image deletion.");
    } finally {
      setImageUploading(false);
    }
  }

  async function uploadStagingImage(
    file: File,
  ): Promise<{ ok: boolean; image_url?: string; image_path?: string; error?: string }> {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/media/upload", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        image_url?: string;
        image_path?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error ?? "Image upload failed." };
      }
      return { ok: true, image_url: data.image_url, image_path: data.image_path };
    } catch {
      return { ok: false, error: "Network error during image upload." };
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    let imageUrl = values.image_url;
    let imagePath = values.image_path;

    try {
      if (!isEditing && pendingFile) {
        const staged = await uploadStagingImage(pendingFile);
        if (!staged.ok) {
          setError(staged.error ?? "Image upload failed.");
          return;
        }
        imageUrl = staged.image_url ?? "";
        imagePath = staged.image_path ?? null;
        setPendingFile(null);
      }

      const payload = {
        slug: values.slug,
        label: values.label,
        emoji: values.emoji,
        description: values.description,
        image_url: imageUrl,
        image_path: imagePath,
        sort_order: parseInt(values.sort_order, 10) || 0,
        is_active: values.is_active,
      };

      const url = isEditing ? `/api/admin/categories/${categoryId}` : "/api/admin/categories";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        categoryId?: number;
        pending?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to save category.");
        return;
      }

      if (data.pending) {
        setSuccessMsg(
          data.message ?? "Submitted for Super Admin approval. The live catalog is unchanged.",
        );
        return;
      }

      if (!isEditing && data.categoryId) {
        if (pendingFile) {
          const upload = await uploadCategoryImage(data.categoryId, pendingFile);
          if (!upload.ok) {
            router.push(`/admin/categories/${data.categoryId}`);
            return;
          }
        }
        router.push("/admin/categories");
      } else {
        router.push("/admin/categories");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!categoryId) return;
    const confirmMsg = submitForApproval
      ? "Request deletion of this category? A Super Admin must approve first."
      : "Delete this category? This will fail if any products use this category.";
    if (!confirm(confirmMsg)) return;
    setDeleting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}`, { method: "DELETE" });
      const data = (await res.json()) as {
        ok?: boolean;
        pending?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(
          data.error ??
            "Could not delete category. Check that no products use this category.",
        );
      } else if (data.pending) {
        setSuccessMsg(data.message ?? "Delete submitted for Super Admin approval.");
      } else {
        router.push("/admin/categories");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {submitForApproval && (
        <div className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm text-gray-600">
          You are signed in as Staff. Saving will submit a change request for Super
          Admin approval.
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

      {/* Image upload */}
      <div>
        <p className="mb-2 text-sm font-semibold text-[var(--color-dark)]">Catalog image (600×400 recommended)</p>
        <div className="flex flex-wrap items-end gap-4">
          {imagePreview ? (
            <div className="relative h-36 w-full max-w-56 overflow-hidden rounded-xl border border-[#e8eee4] bg-[var(--color-light)]">
              {imagePreview.startsWith("blob:") ? (
                // Local blob preview — next/image cannot optimize blob: URLs
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagePreview}
                  alt="Category image preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Image src={imagePreview} alt="Category image preview" fill className="object-cover" sizes="224px" />
              )}
            </div>
          ) : (
            <div className="flex h-36 w-full max-w-56 items-center justify-center rounded-xl border-2 border-dashed border-[#e8eee4] bg-[var(--color-light)] text-xs text-gray-400">
              No image yet
            </div>
          )}
          <div className="flex flex-col gap-2">
            <label className={`cursor-pointer rounded-xl border border-[#e8eee4] bg-white px-4 py-2 text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] ${imageUploading || saving ? "pointer-events-none opacity-50" : ""}`}>
              {imageUploading
                ? "Uploading…"
                : pendingFile
                  ? "Change selected image"
                  : isEditing
                    ? "Change image"
                    : "Choose image"}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleImageChange}
                disabled={imageUploading || saving}
              />
            </label>
            {pendingFile && (
              <button
                type="button"
                onClick={clearPendingFile}
                disabled={imageUploading || saving}
                className="rounded-xl border border-[#e8eee4] px-4 py-2 text-sm font-semibold text-gray-600 hover:border-red-300 hover:text-red-600 disabled:opacity-50"
              >
                Clear
              </button>
            )}
            {values.image_path && (
              <button
                type="button"
                onClick={handleDeleteImage}
                disabled={imageUploading}
                className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Remove image
              </button>
            )}
          </div>
        </div>
        {!isEditing && (
          <p className="mt-1.5 text-xs text-gray-400">
            {pendingFile
              ? `Selected: ${pendingFile.name} — will upload when you create the category.`
              : "Optional. The image uploads when you create the category."}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* Label */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]">
            Label <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={values.label}
            onChange={(e) => handleLabelChange(e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            placeholder="e.g. Tea"
          />
        </div>

        {/* Slug */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]">
            Slug (URL) <span className="text-red-500">*</span>
            {isEditing && (
              <span className="ml-2 text-xs font-normal text-gray-400">(locked after creation)</span>
            )}
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={values.slug}
            onChange={(e) => setField("slug", e.target.value)}
            readOnly={isEditing}
            className={`w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 font-mono text-sm focus:border-[var(--color-primary)] focus:outline-none ${isEditing ? "cursor-not-allowed opacity-60" : ""}`}
            placeholder="e.g. tea"
          />
        </div>

        {/* Emoji */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]">
            Emoji (nav icon) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={10}
            value={values.emoji}
            onChange={(e) => setField("emoji", e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            placeholder="e.g. 🍵"
          />
        </div>

        {/* Sort order */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]">
            Sort order
          </label>
          <input
            type="number"
            min={0}
            max={9999}
            value={values.sort_order}
            onChange={(e) => setField("sort_order", e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]">
          Description
        </label>
        <textarea
          rows={3}
          maxLength={2000}
          value={values.description}
          onChange={(e) => setField("description", e.target.value)}
          className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          placeholder="Short description shown on the shop page."
        />
      </div>

      {/* Status */}
      <div className="flex items-center gap-3">
        <input
          id="is_active"
          type="checkbox"
          checked={values.is_active}
          onChange={(e) => setField("is_active", e.target.checked)}
          className="h-4 w-4 cursor-pointer accent-[var(--color-primary)]"
        />
        <label htmlFor="is_active" className="cursor-pointer text-sm font-medium text-[var(--color-dark)]">
          Active (visible in nav and shop)
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8eee4] pt-5">
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="btn-pill-primary py-2.5 px-6 text-sm disabled:opacity-60"
          >
            {saving
              ? "Saving…"
              : submitForApproval
                ? isEditing
                  ? "Submit for approval"
                  : "Submit create for approval"
                : isEditing
                  ? "Save changes"
                  : "Create category"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/categories")}
            className="btn-pill-outline py-2.5 px-6 text-sm"
          >
            Cancel
          </button>
        </div>
        {isEditing && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
          >
            {deleting
              ? "Deleting…"
              : submitForApproval
                ? "Request delete"
                : "Delete category"}
          </button>
        )}
      </div>
    </form>
  );
}
