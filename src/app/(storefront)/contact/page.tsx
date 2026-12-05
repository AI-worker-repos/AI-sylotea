import type { Metadata } from "next";
import PageHeader from "@/shared/ui/PageHeader";
import ContactForm from "@/shared/ui/ContactForm";
import { site } from "@/shared/config/site";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/shared/lib/seo";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact SyloTea about orders, tea, and pantry staples. ${site.tagline}. Email ${site.contact.email[0]} or call ${site.contact.phone[0]}.`,
  alternates: { canonical: "/contact" },
  openGraph: {
    title: `Contact Us | ${site.name}`,
    description: `Get in touch with SyloTea. ${site.tagline}.`,
    url: "/contact",
  },
};

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact" },
        ])}
      />
      <PageHeader
        title="Contact Us"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
      />

      {/* Contact info strip */}
      <section className="py-16">
        <div className="max-w-[1320px] mx-auto px-4">
          <div className="section-title text-center mx-auto mb-12" style={{ maxWidth: 500 }}>
            <p className="font-semibold italic mb-1" style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}>If You Have Any Query</p>
            <h2 className="font-bold" style={{ color: "var(--color-dark)", fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>Please Contact Us</h2>
          </div>

          <div className="flex flex-col md:flex-row justify-center gap-10 max-w-3xl mx-auto mb-16">
            {/* Email */}
            <div className="text-center">
              <div className="contact-icon mx-auto mb-4">
                <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                  <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
              </div>
              {site.contact.email.map((e) => (
                <p key={e} className="text-sm text-gray-600">
                  <a href={`mailto:${e}`} className="hover:text-[var(--color-primary)] transition-colors">{e}</a>
                </p>
              ))}
            </div>

            {/* Phone */}
            <div className="text-center">
              <div className="contact-icon mx-auto mb-4">
                <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                  <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z" />
                </svg>
              </div>
              {site.contact.phone.map((p) => (
                <p key={p} className="text-sm text-gray-600">
                  <a href={`tel:${p.replace(/\s/g, "")}`} className="hover:text-[var(--color-primary)] transition-colors">{p}</a>
                </p>
              ))}
            </div>

            {/* Address */}
            <div className="text-center">
              <div className="contact-icon mx-auto mb-4">
                <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </div>
              <p className="text-sm text-gray-600">{site.contact.address.bd}</p>
              <p className="text-sm text-gray-600">{site.contact.address.uk}</p>
            </div>
          </div>

          {/* Form + Map */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-6">Send us a message</h3>
              <ContactForm />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-[var(--color-dark)] mb-6">Find us on the map</h3>
              <div className="rounded overflow-hidden" style={{ height: "clamp(280px, 50vw, 420px)" }}>
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d29751.0!2d91.8697!3d24.8949!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3750d2975c000001%3A0x2f0f30c2d6b5d2b1!2sSylhet!5e0!3m2!1sen!2sbd!4v1692000000000!5m2!1sen!2sbd"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="SyloTea location in Sylhet"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
