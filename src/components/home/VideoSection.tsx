"use client";

import { useState } from "react";
import Link from "next/link";
import { site } from "@/shared/config/site";

const benefits = [
  "Robust flavor with a smooth finish.",
  "Strong, aromatic, and deeply satisfying.",
  "A classic brew for tea enthusiasts.",
  "Packed with antioxidants for a healthy boost.",
];

export default function VideoSection() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <section className="video-block my-10">
        <div className="max-w-[1320px] mx-auto px-4">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
              gap: 0,
            }}
          >
            {/* Text side */}
            <div style={{ padding: "4rem 2.5rem 4rem 0" }}>
              <h2
                className="font-bold"
                style={{
                  color: "var(--color-dark)",
                  fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                  lineHeight: 1.25,
                  marginBottom: "1.5rem",
                }}
              >
                Tea is a drink of{" "}
                <span style={{ color: "#fff" }}>health</span> and{" "}
                <span style={{ color: "#fff" }}>beauty</span>
              </h2>
              <p
                className="italic font-light"
                style={{
                  color: "#fff",
                  fontSize: "1.125rem",
                  lineHeight: 1.7,
                  marginBottom: "2rem",
                }}
              >
                Tea is rich in antioxidants that boost metabolism, support heart health, and improve mental focus.
                It also aids digestion, reduces stress, and hydrates the body while providing a gentle energy boost.
              </p>

              {/* Benefits grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                  marginBottom: "2rem",
                }}
              >
                {benefits.map((b, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span
                      style={{
                        flexShrink: 0,
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        background: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg width={16} height={16} fill="var(--color-primary)" viewBox="0 0 24 24">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                      </svg>
                    </span>
                    <span
                      style={{ color: "var(--color-dark)", fontWeight: 500, fontSize: "0.875rem" }}
                    >
                      {b}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href={site.social.youtube}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-block",
                  background: "#fff",
                  color: "var(--color-dark)",
                  fontWeight: 600,
                  borderRadius: 9999,
                  padding: "12px 40px",
                  textDecoration: "none",
                  transition: "background 0.3s, color 0.3s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--color-dark)";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "#fff";
                  e.currentTarget.style.color = "var(--color-dark)";
                }}
              >
                YouTube
              </Link>
            </div>

            {/* Play button side */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 300,
              }}
            >
              <button
                className="btn-play"
                onClick={() => setModalOpen(true)}
                aria-label="Play video"
              >
                <span />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Video Modal ── */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ position: "relative", width: "100%", maxWidth: 680, margin: "0 16px" }}
          >
            {/* Close button */}
            <button
              onClick={() => setModalOpen(false)}
              aria-label="Close video"
              style={{
                position: "absolute",
                top: -32,
                right: 0,
                background: "none",
                border: "none",
                color: "#fff",
                fontSize: "2rem",
                cursor: "pointer",
                lineHeight: 1,
              }}
            >
              ×
            </button>

            {/* 16:9 iframe container */}
            <div
              style={{
                position: "relative",
                paddingBottom: "56.25%",
                height: 0,
                background: "#000",
                borderRadius: 8,
                overflow: "hidden",
              }}
            >
              <iframe
                src="https://www.youtube.com/@SyloTea"
                allow="autoplay; fullscreen"
                allowFullScreen
                title="SyloTea Video"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  border: "none",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
