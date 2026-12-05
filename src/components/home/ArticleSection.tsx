import Image from "next/image";

export default function ArticleSection() {
  return (
    <section className="py-20">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="flex justify-center lg:justify-start">
            {/*
              article.png actual size: 393 × 408 px (nearly square).
              Declare at 2× to keep crisp on retina; display constrained by container.
            */}
            <Image
              src="https://img.sylotea.com/uploads/main/2026/11/5614dc9abbd0e6d43f5a8780fd8e1694.webp"
              alt="The Journey of Tea Leaves"
              width={393}
              height={408}
              sizes="(max-width: 1024px) 90vw, 45vw"
              className="w-full max-w-md h-auto"
            />
          </div>
          <div>
            <div className="section-title">
              <p className="text-[var(--color-primary)] text-lg italic font-semibold mb-1">Featured Article</p>
              <h2 className="text-4xl font-bold text-[var(--color-dark)]">The Journey of Tea Leaves</h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              Tea&apos;s story began over 4,700 years ago in China, where Emperor Shen Nong discovered the magic of tea leaves.
              From China to Japan, India, and Europe, tea quickly became a global sensation. Today, tea isn&apos;t just a drink —
              it&apos;s a tradition, a moment of relaxation, and a health-boosting powerhouse. Explore the rich flavors, timeless
              heritage, and wellness benefits of tea in every cup.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
