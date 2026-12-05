import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Your Order | SyloTea",
  description:
    "Enter your order reference and phone number to track your SyloTea order status in real time.",
  robots: { index: false, follow: false },
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
