import type { Metadata } from "next";
import CheckoutForm from "@/modules/orders/ui/CheckoutForm";
import { ShopBreadcrumb, ShopSteps } from "@/modules/catalog/ui/CheckoutChrome";
import { getCurrentCustomer } from "@/modules/customers/auth";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your SyloTea order request.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const customer = await getCurrentCustomer();
  const signedIn = customer
    ? {
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
      }
    : null;

  return (
    <>
      <ShopBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout" },
        ]}
      />
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
          <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] font-bold text-[var(--color-dark)]">Checkout</h1>
          <p className="mt-1 text-sm text-gray-500">Enter your details and send the order request.</p>
          <div className="mt-6">
            <ShopSteps current="checkout" />
          </div>
          <CheckoutForm signedIn={signedIn} />
        </div>
      </section>
    </>
  );
}
