import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/shared/ui/PageHeader";
import { FREE_DELIVERY_THRESHOLD } from "@/shared/config/delivery";
import { formatPrice } from "@/shared/lib/money";
import { site } from "@/shared/config/site";

export const metadata: Metadata = {
  title: "Delivery Policy",
  description: "SyloTea delivery zones, charges, and estimated delivery times across Bangladesh.",
  alternates: { canonical: "/delivery-policy" },
};

const zones = [
  { zone: "Sylhet City (Sylhet Sadar)", charge: "৳60", days: "1–2 business days" },
  { zone: "Sylhet Division (other areas)", charge: "৳100", days: "2–3 business days" },
  { zone: "Dhaka", charge: "৳120", days: "3–5 business days" },
  { zone: "Chattogram", charge: "৳130", days: "3–5 business days" },
  { zone: "Rest of Bangladesh", charge: "৳150", days: "4–6 business days" },
];

export default function DeliveryPolicyPage() {
  return (
    <>
      <PageHeader
        title="Delivery Policy"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Delivery Policy" },
        ]}
      />
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[860px] px-4 sm:px-6 prose-like">

          <div className="mb-8 rounded-2xl border border-green-200 bg-green-50 p-5">
            <p className="font-bold text-green-800 text-lg mb-1">
              🎉 Free delivery on orders over {formatPrice(FREE_DELIVERY_THRESHOLD)}!
            </p>
            <p className="text-green-700 text-sm">
              Orders that meet or exceed {formatPrice(FREE_DELIVERY_THRESHOLD)} qualify for free delivery to any district in Bangladesh.
            </p>
          </div>

          <h2 className="text-xl font-bold text-[var(--color-dark)] mb-4">Delivery zones & charges</h2>
          <div className="overflow-hidden rounded-2xl border border-[#e8eee4]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-light)]">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-[var(--color-dark)]">Zone</th>
                  <th className="px-4 py-3 text-left font-semibold text-[var(--color-dark)]">Charge</th>
                  <th className="px-4 py-3 text-left font-semibold text-[var(--color-dark)]">Est. Delivery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eee4]">
                {zones.map((z) => (
                  <tr key={z.zone} className="bg-white">
                    <td className="px-4 py-3 text-gray-700">{z.zone}</td>
                    <td className="px-4 py-3 font-semibold text-[var(--color-primary)]">{z.charge}</td>
                    <td className="px-4 py-3 text-gray-500">{z.days}</td>
                  </tr>
                ))}
                <tr className="bg-green-50">
                  <td className="px-4 py-3 font-semibold text-green-800">Any zone (order ≥ {formatPrice(FREE_DELIVERY_THRESHOLD)})</td>
                  <td className="px-4 py-3 font-bold text-green-700">FREE</td>
                  <td className="px-4 py-3 text-green-700">Varies by zone</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8 space-y-5 text-sm leading-relaxed text-gray-700">
            <div>
              <h3 className="mb-2 font-bold text-[var(--color-dark)]">Order confirmation</h3>
              <p>After you place your order, our team will call you within 24 hours to confirm the order and arrange delivery. You will also receive an email confirmation with your order reference.</p>
            </div>
            <div>
              <h3 className="mb-2 font-bold text-[var(--color-dark)]">Payment</h3>
              <p>We accept <strong>Cash on Delivery (COD)</strong> only. You pay in cash to the delivery person when you receive your parcel. No advance payment is required.</p>
            </div>
            <div>
              <h3 className="mb-2 font-bold text-[var(--color-dark)]">Delivery days</h3>
              <p>We dispatch orders Sunday–Thursday. Deliveries are not made on government holidays.</p>
            </div>
            <div>
              <h3 className="mb-2 font-bold text-[var(--color-dark)]">Tracking</h3>
              <p>We will share a courier tracking number via phone/WhatsApp once your parcel is dispatched.</p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-[var(--color-light)] p-5 text-sm">
            <p className="font-semibold text-[var(--color-dark)]">Still have questions?</p>
            <p className="mt-1 text-gray-600">
              Contact us at{" "}
              <a href={`tel:${site.contact.phone[0]}`} className="text-[var(--color-primary)] hover:underline font-semibold">{site.contact.phone[0]}</a>
              {" "}or{" "}
              <a href={`mailto:${site.contact.email[0]}`} className="text-[var(--color-primary)] hover:underline">{site.contact.email[0]}</a>
            </p>
          </div>

          <div className="mt-6">
            <Link href="/" className="text-sm font-semibold text-[var(--color-primary)] hover:underline">
              ← Back to home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
