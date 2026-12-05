import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/shared/ui/PageHeader";
import { site } from "@/shared/config/site";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
  description: "SyloTea return and refund policy — how we handle damaged, wrong, or unsatisfactory orders.",
  alternates: { canonical: "/return-policy" },
};

export default function ReturnPolicyPage() {
  return (
    <>
      <PageHeader
        title="Return & Refund Policy"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Return Policy" },
        ]}
      />
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[860px] px-4 sm:px-6">

          <div className="mb-8 rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-5 text-sm text-gray-700">
            <p>
              At SyloTea, we stand behind the quality of every product. If there is any issue with your order,
              please contact us within <strong>3 days of receiving it</strong> and we will make it right.
            </p>
          </div>

          <div className="space-y-7 text-sm leading-relaxed text-gray-700">
            <div>
              <h2 className="mb-2 text-lg font-bold text-[var(--color-dark)]">When can I return an item?</h2>
              <ul className="list-disc list-inside space-y-1.5">
                <li>The product is <strong>damaged</strong> or broken on arrival.</li>
                <li>You received the <strong>wrong item</strong> or wrong quantity.</li>
                <li>The product is <strong>expired or spoiled</strong>.</li>
                <li>The product is significantly <strong>different from the description</strong> on our website.</li>
              </ul>
            </div>

            <div>
              <h2 className="mb-2 text-lg font-bold text-[var(--color-dark)]">Items that cannot be returned</h2>
              <ul className="list-disc list-inside space-y-1.5">
                <li>Opened or partially used products (for hygiene reasons).</li>
                <li>Items reported more than 3 days after delivery.</li>
                <li>Products damaged due to improper storage by the customer.</li>
              </ul>
            </div>

            <div>
              <h2 className="mb-2 text-lg font-bold text-[var(--color-dark)]">How to make a return request</h2>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Take a clear photo of the damaged/wrong product.</li>
                <li>
                  Contact us within 3 days via WhatsApp at{" "}
                  <a
                    href={`https://wa.me/${site.contact.phone[0].replace(/[\s\-+]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--color-primary)] hover:underline"
                  >
                    {site.contact.phone[0]}
                  </a>{" "}
                  or email{" "}
                  <a href={`mailto:${site.contact.email[0]}`} className="font-semibold text-[var(--color-primary)] hover:underline">
                    {site.contact.email[0]}
                  </a>{" "}
                  with your order reference and photo.
                </li>
                <li>Our team will review your request within 48 hours and arrange a replacement or refund.</li>
              </ol>
            </div>

            <div>
              <h2 className="mb-2 text-lg font-bold text-[var(--color-dark)]">Refunds</h2>
              <p>
                Since we use Cash on Delivery, refunds are processed as a <strong>bank transfer or bKash</strong> to
                the customer within 5–7 business days after the return is approved. Delivery charges are
                non-refundable unless the fault is entirely ours.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-[var(--color-light)] p-5 text-sm">
            <p className="font-semibold text-[var(--color-dark)]">Need help?</p>
            <p className="mt-1 text-gray-600">
              Call or WhatsApp us at{" "}
              <a href={`tel:${site.contact.phone[0]}`} className="font-semibold text-[var(--color-primary)] hover:underline">{site.contact.phone[0]}</a>
              {" "}or email{" "}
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
