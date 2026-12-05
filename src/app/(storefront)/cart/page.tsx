import type { Metadata } from "next";
import CartClient from "@/modules/cart/ui/CartClient";
import { ShopBreadcrumb, ShopSteps } from "@/modules/catalog/ui/CheckoutChrome";

export const metadata: Metadata = {
  title: "Your Cart",
  description: "Review your SyloTea order before checking out.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <ShopBreadcrumb items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
          <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] font-bold text-[var(--color-dark)]">Your cart</h1>
          <p className="mt-1 text-sm text-gray-500">Review your items, then continue to checkout.</p>
          <div className="mt-6">
            <ShopSteps current="cart" />
          </div>
          <CartClient />
        </div>
      </section>
    </>
  );
}
