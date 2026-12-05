import Link from "next/link";

/** Slim credit bar for admin pages (no shop footer chrome). */
export default function AdminCreditFooter() {
  return (
    <footer className="border-t border-[#e8eee4] bg-white px-4 py-4">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
        <p>
          &copy; {new Date().getFullYear()}{" "}
          <Link href="/" className="hover:text-[var(--color-primary)]">
            SyloTea
          </Link>
          . All Rights Reserved.
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span>Designed by</span>
          <a
            href="https://shahidur.com"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--color-primary)]"
          >
            Shahidur Rahman
          </a>
          <span className="opacity-40">·</span>
          <span>Developed by</span>
          <a
            href="https:// gazimaksudur.dev"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--color-primary)]"
          >
            Gazi Maksudur Rahman
          </a>
        </p>
      </div>
    </footer>
  );
}
