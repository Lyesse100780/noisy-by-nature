import type { Metadata } from "next";
import PaymentCheck from "./payment-check";

export const metadata: Metadata = {
  title: "Test de paiement | Noisy by Nature",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PaymentCheckPage() {
  return <PaymentCheck />;
}
