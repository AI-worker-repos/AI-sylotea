"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/shared/config/site";

const slides = [
  {
    image: "https://img.sylotea.com/uploads/main/2026/11/5917bbe2d72f84707d9bfef838d2cae5.webp",
    title: "A Taste of Nature in Every Cup",
  },
  {
    image: "https://img.sylotea.com/uploads/main/2026/11/ac7f63420de286a9800a6c1c89b97139.webp",
    title: "Crafted by Nature, Enjoyed by You",
  },
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = useCallback(
    (idx: number) => setActive((idx + slides.length) % slides.length),
    []
  );

  useEffect(() => {
    timerRef.current = setInterval(() => go(active + 1), 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [active, go]);

  return (
    <div
      className="hero-carousel"
      style={{ position: "relative", overflow: "hidden" }}
    >
      {slides.map((slide, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            opacity: i === active ? 1 : 0,
            zIndex: i === active ? 10 : 0,
            transition: "opacity 0.8s ease",
          }}
        >
          <Image
            src={slide.image}
            alt={slide.title}
            fill
            className="object-cover object-center"
            priority={i === 0}
            sizes="100vw"
          />
        </div>
      ))}

      {/* Green overlay + text */}
      <div
        className="hero-overlay"
        style={{ position: "absolute", inset: 0, zIndex: 20 }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 1320,
            margin: "0 auto",
            padding: "0 1rem",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              maxWidth: 560,
              width: "100%",
              textAlign: "center",
              padding: "1rem 0",
            }}
          >
            <p
              style={{
                color: "#fff",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                fontSize: "clamp(0.75rem, 1.6vw, 0.95rem)",
                marginBottom: "0.75rem",
              }}
            >
              {site.tagline}
            </p>
            <p
              style={{
                color: "#fff",
                fontWeight: 600,
                fontSize: "clamp(0.875rem, 2vw, 1.125rem)",
                marginBottom: "0.75rem",
              }}
            >
              Welcome to{" "}
              <strong style={{ color: "var(--color-dark)" }}>SyloTea</strong>
            </p>
            <h1
              style={{
                color: "var(--color-dark)",
                fontSize: "clamp(1.75rem, 5vw, 4rem)",
                lineHeight: 1.15,
                fontWeight: 900,
                marginBottom: "1.5rem",
              }}
            >
              {slides[active].title}
            </h1>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                justifyContent: "center",
              }}
            >
              <Link href="/shop" className="btn-pill-primary">
                Shop Now
              </Link>
              <Link href="/about" className="btn-pill-outline">
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Prev / Next */}
      <CarouselBtn side="left" onClick={() => go(active - 1)} label="Previous" />
      <CarouselBtn side="right" onClick={() => go(active + 1)} label="Next" />

      {/* Dot indicators */}
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 8,
          zIndex: 30,
        }}
      >
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => go(i)}
            aria-label={`Go to slide ${i + 1}`}
            style={{
              width: i === active ? 28 : 10,
              height: 10,
              borderRadius: 5,
              background: i === active ? "var(--color-primary)" : "rgba(255,255,255,0.6)",
              border: "none",
              cursor: "pointer",
              transition: "width 0.3s, background 0.3s",
              padding: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function CarouselBtn({
  side,
  onClick,
  label,
}: {
  side: "left" | "right";
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        position: "absolute",
        top: "50%",
        transform: "translateY(-50%)",
        zIndex: 30,
        [side]: 16,
        width: 44,
        height: 44,
        borderRadius: "50%",
        background: "rgba(37,44,48,0.65)",
        color: "#fff",
        border: "2px solid rgba(255,255,255,0.3)",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transition: "background 0.3s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-dark)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(37,44,48,0.65)")}
    >
      <svg width={18} height={18} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {side === "left" ? (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
        )}
      </svg>
    </button>
  );
}
