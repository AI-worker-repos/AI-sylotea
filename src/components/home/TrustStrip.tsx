const trust = [
  {
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3l14 9-14 9V3z" />
      </svg>
    ),
    title: "Handpicked from Sylhet",
    detail: "Sourced directly from Sylhet's finest gardens and farms.",
  },
  {
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
    title: "Cash on Delivery",
    detail: "Pay in cash when your parcel arrives — no advance needed.",
  },
  {
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
      </svg>
    ),
    title: "Nationwide Delivery",
    detail: "We deliver to all 64 districts across Bangladesh.",
  },
  {
    icon: (
      <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: "100% Authentic",
    detail: "Genuine, unadulterated products guaranteed fresh.",
  },
];

export default function TrustStrip() {
  return (
    <section className="py-12 bg-[var(--color-light)]">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {trust.map((item) => (
            <div
              key={item.title}
              className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#e8eee4] bg-white p-5 text-center"
            >
              <span className="text-[var(--color-primary)]">{item.icon}</span>
              <div>
                <p className="font-bold text-sm text-[var(--color-dark)]">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-gray-500">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
