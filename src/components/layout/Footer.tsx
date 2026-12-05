import Link from "next/link";
import { site } from "@/shared/config/site";
import type { NavCategory } from "@/components/layout/Header";

export default function Footer({ categories = [] }: { categories?: NavCategory[] }) {
  return (
    <>
      {/* ── Main footer ── */}
      <footer style={{ background: "var(--color-dark)", marginTop: "5rem", padding: "4rem 0" }}>
        <div className="max-w-[1320px] mx-auto px-4">
          <div
            className="footer-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "2.5rem",
            }}
          >

            {/* ── Our Office ── */}
            <div>
              <h4
                className="font-bold mb-5"
                style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
              >
                Our Office
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.875rem", color: "var(--color-muted)" }}>
                <p style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <PinIcon /> {site.contact.address.bd}
                </p>
                <p style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <PhoneIcon />
                  <a href={`tel:${site.contact.phone[0]}`} className="footer-link" style={{ padding: 0 }}>
                    {site.contact.phone[0]}
                  </a>
                </p>
                <p style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <MailIcon />
                  <a href={`mailto:${site.contact.email[0]}`} className="footer-link" style={{ padding: 0 }}>
                    {site.contact.email[0]}
                  </a>
                </p>
              </div>
              {/* Social buttons */}
              <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
                <SocialBtn href={site.social.twitter}  label="Twitter">  <TwitterIcon  /></SocialBtn>
                <SocialBtn href={site.social.facebook} label="Facebook"> <FacebookIcon /></SocialBtn>
                <SocialBtn href={site.social.youtube}  label="YouTube">  <YoutubeIcon  /></SocialBtn>
                <SocialBtn href={site.social.linkedin} label="LinkedIn"> <LinkedInIcon /></SocialBtn>
              </div>
            </div>

            {/* ── Quick Links ── */}
            <div>
              <h4
                className="font-bold mb-5"
                style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
              >
                Quick Links
              </h4>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <Link href="/about"           className="footer-link">About Us</Link>
                <Link href="/contact"          className="footer-link">Contact Us</Link>
                <Link href="/shop"             className="footer-link">Our Shop</Link>
                <Link href="/cart"             className="footer-link">Cart</Link>
                <Link href="/track"            className="footer-link">Track Order</Link>
                <Link href="/delivery-policy"  className="footer-link">Delivery Policy</Link>
                <Link href="/return-policy"    className="footer-link">Return Policy</Link>
              </div>
            </div>

            {/* ── Products ── */}
            <div>
              <h4
                className="font-bold mb-5"
                style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
              >
                Products
              </h4>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {categories.map((cat) => (
                  <Link key={cat.slug} href={`/shop?category=${cat.slug}`} className="footer-link">
                    {cat.emoji} {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* ── Business Hours ── */}
            <div>
              <h4
                className="font-bold mb-5"
                style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
              >
                Business Hours
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: "0.875rem", color: "var(--color-muted)" }}>
                {site.hours.map((h) => (
                  <div key={h.day}>
                    <p style={{ marginBottom: 2 }}>{h.day}</p>
                    <p style={{ color: "#fff", fontWeight: 600 }}>{h.time}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Copyright bar ── */}
      <div style={{ background: "var(--color-footer)", padding: "1rem 0" }}>
        <div
          className="max-w-[1320px] mx-auto px-4"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            fontSize: "0.875rem",
            color: "var(--color-muted)",
          }}
        >
          <p>
            &copy; {new Date().getFullYear()}{" "}
            <Link href="/" className="footer-inline-link">SyloTea</Link>
            . All Rights Reserved.
          </p>
          <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem 0.4rem" }}>
            <span>Designed by</span>
            <a
              href="https://shahidur.com"
              target="_blank"
              rel="noreferrer"
              className="footer-inline-link"
            >
              Shahidur
            </a>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>Developed by</span>
            <a
              href="https:// gazimaksudur.dev"
              target="_blank"
              rel="noreferrer"
              className="footer-inline-link"
            >
              Gazi Maksudur
            </a>
          </p>
        </div>
      </div>
    </>
  );
}

function SocialBtn({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="social-btn"
    >
      {children}
    </a>
  );
}

/* ── Tiny SVG icons (fixed pixel size) ── */
function PinIcon() {
  return (
    <svg width={16} height={16} fill="var(--color-primary)" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: 2 }}>
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width={16} height={16} fill="var(--color-primary)" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z" />
    </svg>
  );
}
function MailIcon() {
  return (
    <svg width={16} height={16} fill="var(--color-primary)" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </svg>
  );
}
function TwitterIcon() {
  return <svg width={14} height={14} fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>;
}
function FacebookIcon() {
  return <svg width={14} height={14} fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>;
}
function YoutubeIcon() {
  return <svg width={14} height={14} fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" /></svg>;
}
function LinkedInIcon() {
  return <svg width={14} height={14} fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>;
}
