"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { formatPrice } from "@/shared/lib/money";
import type { CatalogProduct } from "@/modules/catalog/catalog";
import { variantInStock } from "@/modules/stock/stock";

interface Props {
  products: CatalogProduct[];
}

export default function FeaturedProducts({ products }: Props) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startAutoplay = useCallback(() => {
    if (!emblaApi) return;
    intervalRef.current = setInterval(() => {
      if (!paused) emblaApi.scrollNext();
    }, 4000);
  }, [emblaApi, paused]);

  useEffect(() => {
    startAutoplay();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startAutoplay]);

  if (products.length === 0) return null;

  return (
    <section className="product-strip py-20 my-10">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Section title */}
        <div className="section-title text-center mx-auto mb-12" style={{ maxWidth: 500 }}>
          <p className="font-semibold italic mb-1" style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}>
            Our Products
          </p>
          <h2 className="font-bold" style={{ color: "var(--color-dark)", fontSize: "2.25rem" }}>
            Handpicked from the heart of Sylhet
          </h2>
        </div>

        {/* Embla carousel */}
        <div
          className="overflow-hidden"
          ref={emblaRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className="flex gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex-shrink-0"
                style={{ minWidth: "min(280px, calc(100% - 2rem))", flex: "0 0 calc(33.33% - 16px)" }}
              >
                <Link href={`/product/${product.slug}`} className="block rounded-2xl overflow-hidden group border border-[#e8eee4] bg-white transition-shadow hover:shadow-md">
                  {/* Image */}
                  <div className="overflow-hidden relative" style={{ height: 208 }}>
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 400px"
                    />
                    {/* Out of stock badge */}
                    {!product.variants.some(variantInStock) && (
                      <span className="absolute right-2 top-2 rounded-full bg-red-600/90 px-2 py-0.5 text-[0.65rem] font-bold text-white">
                        Out of stock
                      </span>
                    )}
                  </div>
                  {/* Caption */}
                  <div className="p-4">
                    <h4 className="font-bold text-[var(--color-dark)] group-hover:text-[var(--color-primary)] transition-colors">
                      {product.name}
                    </h4>
                    <p className="mt-1 text-sm text-gray-500 line-clamp-1">{product.description}</p>
                    <p className="mt-2 font-bold text-[var(--color-primary)]">
                      From {formatPrice(product.variants[0].price)}
                    </p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Prev / Next */}
        <div className="flex justify-center gap-4 mt-8">
          <button
            onClick={() => emblaApi?.scrollPrev()}
            className="carousel-btn"
            aria-label="Previous"
          >
            <svg width={20} height={20} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => emblaApi?.scrollNext()}
            className="carousel-btn"
            aria-label="Next"
          >
            <svg width={20} height={20} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Shop all CTA */}
        <div className="mt-8 text-center">
          <Link href="/shop" className="btn-pill-primary">
            View all products
          </Link>
        </div>
      </div>
    </section>
  );
}
