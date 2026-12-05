import Link from "next/link";

interface Crumb {
  label: string;
  href?: string;
}

export function ShopBreadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="border-b border-[#e8eee4] bg-[var(--color-light)]">
      <ol className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 text-sm sm:px-6">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-gray-400">
                /
              </span>
            )}
            {item.href ? (
              <Link href={item.href} className="text-gray-600 transition-colors hover:text-[var(--color-primary)]">
                {item.label}
              </Link>
            ) : (
              <span className="truncate font-semibold text-[var(--color-dark)]">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

const steps = [
  { key: "cart", label: "Cart", href: "/cart" },
  { key: "checkout", label: "Details", href: "/checkout" },
  { key: "confirmation", label: "Confirmation", href: "/checkout/success" },
] as const;

export function ShopSteps({ current }: { current: "cart" | "checkout" | "confirmation" }) {
  const currentIndex = steps.findIndex((step) => step.key === current);

  return (
    <ol className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2" aria-label="Checkout progress">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        const body = (
          <span className="inline-flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                active || done
                  ? "bg-[var(--color-primary)] text-white"
                  : "bg-white text-gray-400 ring-1 ring-[#e8eee4]"
              }`}
            >
              {done ? "✓" : index + 1}
            </span>
            <span className={active ? "font-semibold text-[var(--color-dark)]" : "text-gray-500"}>{step.label}</span>
          </span>
        );

        return (
          <li key={step.key} className="flex items-center gap-3">
            {index > 0 && <span aria-hidden="true" className="h-px w-6 bg-[#d5ddd0] sm:w-10" />}
            {done ? (
              <Link href={step.href} className="transition-opacity hover:opacity-80">
                {body}
              </Link>
            ) : (
              <span aria-current={active ? "step" : undefined}>{body}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
