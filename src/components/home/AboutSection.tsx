import Image from "next/image";
import Link from "next/link";

export default function AboutSection() {
  return (
    <section className="py-20">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

          {/* ── Photo collage ── */}
          <div className="grid grid-cols-2 gap-3">
            {/* Column A — tall + small aligned right */}
            <div className="flex flex-col gap-3 items-end">
              {/* about-1.jpg 400×500 portrait */}
              <div
                style={{ position: "relative", width: "100%", aspectRatio: "400/500" }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/fec3e8cf4a0a14db3be432046e09b442.webp"
                  alt="SyloTea tradition"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
              {/* about-3.jpg 400×500 portrait — half width */}
              <div
                style={{ position: "relative", width: "50%", aspectRatio: "400/500" }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/7334173877c97d39d5b4756a46bb044a.webp"
                  alt="SyloTea leaves"
                  fill
                  sizes="(max-width: 1024px) 25vw, 12vw"
                  className="object-cover"
                />
              </div>
            </div>

            {/* Column B — small + tall */}
            <div className="flex flex-col gap-3">
              {/* about-4.jpg 400×500 portrait — half width */}
              <div
                style={{ position: "relative", width: "50%", aspectRatio: "400/500" }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/5476bdf162a3322c1fd85f97b7f1606d.webp"
                  alt="SyloTea harvest"
                  fill
                  sizes="(max-width: 1024px) 25vw, 12vw"
                  className="object-cover"
                />
              </div>
              {/* about-2.jpg 400×500 portrait */}
              <div
                style={{ position: "relative", width: "100%", aspectRatio: "400/500" }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/8b451494a3d5a541432285f809f6c08f.webp"
                  alt="SyloTea quality"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* ── Text ── */}
          <div>
            <div className="section-title">
              <p
                className="font-semibold italic mb-1"
                style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
              >
                About Us
              </p>
              <h2
                className="font-bold"
                style={{ color: "var(--color-dark)", fontSize: "2.25rem" }}
              >
                Taste The Tradition
              </h2>
            </div>

            <div className="flex gap-4 items-start mb-6">
              {/* about-5.jpg 300×200 landscape */}
              <div
                className="flex-shrink-0"
                style={{ position: "relative", width: 112, height: 75 }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/c025099b6d2ab1e94af63a8411411e4e.webp"
                  alt="SyloTea cup"
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
              <div>
                <h5
                  className="font-bold mb-2"
                  style={{ color: "var(--color-dark)", fontSize: "1.125rem" }}
                >
                  SyloTea is one of the most popular drinks in the world
                </h5>
                <p style={{ color: "#4b5563", fontSize: "0.875rem", lineHeight: 1.6 }}>
                  SyloTea offers one of the world&apos;s most beloved teas, crafted from the finest Sylheti
                  leaves for an unforgettable taste experience.
                </p>
              </div>
            </div>

            <hr className="border-gray-200 mb-6" />

            <div className="flex gap-4 items-start mb-8">
              <div className="flex-1">
                <h5
                  className="font-bold mb-2"
                  style={{ color: "var(--color-dark)", fontSize: "1.125rem" }}
                >
                  Daily use of a cup of tea is good for your health
                </h5>
                <p style={{ color: "#4b5563", fontSize: "0.875rem", lineHeight: 1.6 }}>
                  A daily cup of tea boosts metabolism, strengthens immunity, and promotes heart health.
                </p>
              </div>
              {/* about-6.jpg 300×200 landscape */}
              <div
                className="flex-shrink-0"
                style={{ position: "relative", width: 112, height: 75 }}
              >
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/970154b67c8691f34a9b67ae1dbbbdac.webp"
                  alt="SyloTea health"
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
            </div>

            <Link href="/about" className="btn-pill-primary">
              Read More
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
