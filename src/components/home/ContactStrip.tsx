import Link from "next/link";
import { site } from "@/shared/config/site";

export default function ContactStrip() {
  return (
    <section className="py-20">
      <div className="max-w-[1320px] mx-auto px-4">

        {/* Section title */}
        <div
          className="section-title text-center mx-auto mb-12"
          style={{ maxWidth: 500 }}
        >
          <p
            className="font-semibold italic mb-1"
            style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
          >
            Contact Us
          </p>
          <h2
            className="font-bold"
            style={{ color: "var(--color-dark)", fontSize: "clamp(1.75rem, 4vw, 2.25rem)" }}
          >
            Contact us right now
          </h2>
        </div>

        {/* Cards row */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 40,
            maxWidth: 860,
            margin: "0 auto",
          }}
        >
          {/* Email */}
          <div style={{ textAlign: "center", minWidth: 180 }}>
            <div className="contact-icon" style={{ margin: "0 auto 1rem" }}>
              <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
            </div>
            <h5 className="font-bold mb-1" style={{ color: "var(--color-dark)" }}>Email</h5>
            {site.contact.email.map((e) => (
              <p key={e} style={{ fontSize: "0.875rem" }}>
                <a href={`mailto:${e}`} className="contact-link">{e}</a>
              </p>
            ))}
          </div>

          {/* Phone */}
          <div style={{ textAlign: "center", minWidth: 180 }}>
            <div className="contact-icon" style={{ margin: "0 auto 1rem" }}>
              <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z" />
              </svg>
            </div>
            <h5 className="font-bold mb-1" style={{ color: "var(--color-dark)" }}>Phone</h5>
            {site.contact.phone.map((p) => (
              <p key={p} style={{ fontSize: "0.875rem" }}>
                <a href={`tel:${p.replace(/\s/g, "")}`} className="contact-link">{p}</a>
              </p>
            ))}
          </div>

          {/* Address */}
          <div style={{ textAlign: "center", minWidth: 180 }}>
            <div className="contact-icon" style={{ margin: "0 auto 1rem" }}>
              <svg width={32} height={32} fill="#fff" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
            </div>
            <h5 className="font-bold mb-1" style={{ color: "var(--color-dark)" }}>Address</h5>
            <p style={{ fontSize: "0.875rem", color: "#4b5563" }}>{site.contact.address.bd}</p>
            <p style={{ fontSize: "0.875rem", color: "#4b5563" }}>{site.contact.address.uk}</p>
          </div>
        </div>

        {/* CTA */}
        <div style={{ textAlign: "center", marginTop: 40 }}>
          <Link href="/contact" className="btn-pill-primary">
            Send a Message
          </Link>
        </div>
      </div>
    </section>
  );
}
