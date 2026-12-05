"use client";

import Image from "next/image";
import { useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";

const testimonials = [
  {
    quote:
      "SyloTea has become our family's daily ritual. The Black Tea is incredibly smooth and full-bodied. A truly authentic Sylheti experience!",
    name: "Reza Ahmed",
    role: "Regular Customer",
    avatar: "https://img.sylotea.com/uploads/main/2026/11/d67014467474df4939189614d9a09074.webp", // 100×100
  },
  {
    quote:
      "The quality of SyloTea products is unmatched. Their honey and spices are pure and fresh — you can taste the tradition in every product.",
    name: "Fatema Khanam",
    role: "Home Chef",
    avatar: "https://img.sylotea.com/uploads/main/2026/11/fceab0c062dcd8492b53f4092e968ffd.webp",
  },
  {
    quote:
      "Ordering was simple and the delivery was fast. The Gawa Ghee and Ajwa Dates are absolutely premium. I recommend SyloTea to everyone!",
    name: "Kamal Hossain",
    role: "Food Enthusiast",
    avatar: "https://img.sylotea.com/uploads/main/2026/11/c67de5464a521789579189ec9f69786d.webp",
  },
];

export default function TestimonialsSection() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });

  const autoplay = useCallback(() => {
    if (!emblaApi) return;
    const id = setInterval(() => emblaApi.scrollNext(), 4500);
    return () => clearInterval(id);
  }, [emblaApi]);
  useEffect(() => { const stop = autoplay(); return stop; }, [autoplay]);

  return (
    <section className="testimonial-block py-20 my-10">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Section title */}
        <div
          className="section-title text-center mx-auto mb-12"
          style={{ maxWidth: 500 }}
        >
          <p
            className="font-semibold italic mb-1"
            style={{ color: "#fff", fontSize: "1.125rem" }}
          >
            Testimonial
          </p>
          <h2
            className="font-bold"
            style={{ color: "#fff", fontSize: "2.25rem" }}
          >
            What our clients say about our tea
          </h2>
        </div>

        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-6">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className="flex-shrink-0"
                style={{ minWidth: "min(100%, calc(50% - 12px))" }}
              >
                <div className="testimonial-item p-8 rounded text-center">
                  <p
                    className="mb-6 italic"
                    style={{ color: "#4b5563", lineHeight: 1.7 }}
                  >
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    {/* Avatar: 100×100 actual, displayed at 56×56 */}
                    <Image
                      src={t.avatar}
                      alt={t.name}
                      width={100}
                      height={100}
                      sizes="56px"
                      className="rounded-full object-cover"
                      style={{ width: 56, height: 56 }}
                    />
                    <div style={{ textAlign: "left" }}>
                      <h5
                        className="font-bold"
                        style={{ color: "var(--color-dark)" }}
                      >
                        {t.name}
                      </h5>
                      <span style={{ color: "var(--color-primary)", fontSize: "0.875rem" }}>
                        {t.role}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
