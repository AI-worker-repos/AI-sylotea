"use client";

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 px-6 py-8 text-center">
      <h1 className="text-lg font-bold text-red-900">This admin page failed to load</h1>
      <p className="mt-2 text-sm text-red-800">
        Try again. If it keeps happening after a staff change request, reject or
        approve that request from Products/Categories, or reload after deploying
        the latest fix.
      </p>
      {error?.digest && (
        <p className="mt-2 font-mono text-xs text-red-600">Error: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={() => reset()}
        className="btn-pill-primary mt-4 px-5 py-2 text-sm"
      >
        Try again
      </button>
    </div>
  );
}
