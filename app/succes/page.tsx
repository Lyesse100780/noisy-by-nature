import Link from "next/link";
import ClearCartOnSuccess from "@/components/ClearCartOnSuccess";

export default async function SuccessPage({ searchParams }: {
  searchParams: Promise<{ payment_check?: string }>;
}) {
  const isPaymentCheck = (await searchParams).payment_check === "1";
  return (
    <div className="topographic-surface min-h-screen bg-[#1A1410] text-[#F5EBDD] flex items-center justify-center px-6">
      {!isPaymentCheck && <ClearCartOnSuccess />}
      <div className="max-w-xl text-center space-y-4">
        <h1 className="text-3xl font-display text-noisy-copper">
          Payment successful
        </h1>
        <p className="text-sm text-[#E6D9C5]/80 font-body">
          {isPaymentCheck
            ? "Payment test complete. Nothing will be shipped."
            : "Thank you for your order. You'll receive a confirmation email shortly with the details of your purchase."}
        </p>
        <Link
          href="/shop"
          className="inline-block mt-4 px-6 py-3 rounded-md border border-noisy-copper/60 text-sm uppercase tracking-wide font-body hover:bg-noisy-copper hover:text-[#1A1410] transition-all"
        >
          Back to shop
        </Link>
      </div>
    </div>
  );
}
