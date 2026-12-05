import type { Metadata } from "next";
import CheckoutErrorClient from "./CheckoutErrorClient";

export const metadata: Metadata = {
  title: "Order Failed",
  description: "Your order could not be placed. Please try again or contact us.",
  robots: { index: false, follow: false },
};

export default function CheckoutErrorPage() {
  return <CheckoutErrorClient />;
}
