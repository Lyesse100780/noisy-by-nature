"use client";

import { useState } from "react";

export default function PaymentCheck() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setError("");
    const paymentCheckToken = window.location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{32}$/.test(paymentCheckToken)) {
      setError("Ouvre le lien de test complet reçu dans le chat.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ slug: "payment-check", quantity: 1 }],
          shipping: { countryCode: "FR", methodId: "colissimo" },
          paymentCheckToken,
        }),
      });
      const result = await response.json() as { url?: string };
      if (!response.ok || !result.url) {
        throw new Error(response.status === 400
          ? "Ce lien de test est invalide ou a expiré."
          : "Impossible d’ouvrir Stripe. Réessaie.");
      }
      window.location.assign(result.url);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Impossible d’ouvrir Stripe.");
      setLoading(false);
    }
  }

  return (
    <main className="topographic-surface flex min-h-screen items-center justify-center bg-[#1A1410] px-6 text-[#F5EBDD]">
      <section className="w-full max-w-sm space-y-5 border border-[#8f5c32]/40 bg-[#120c08] p-8">
        <h1 className="text-2xl">Test de paiement</h1>
        <dl className="space-y-2">
          <div className="flex justify-between"><dt>Article test</dt><dd>0,50 €</dd></div>
          <div className="flex justify-between"><dt>Frais de port</dt><dd>0,00 €</dd></div>
          <div className="flex justify-between border-t border-[#8f5c32]/40 pt-2 font-semibold"><dt>Total</dt><dd>0,50 €</dd></div>
        </dl>
        <p className="text-sm">Paiement réel. Aucun article ne sera expédié.</p>
        <button type="button" disabled={loading} onClick={startCheckout}
          className="w-full border border-[#c69054]/60 px-4 py-3 hover:bg-[#d5a06a]/10 disabled:opacity-50">
          {loading ? "Ouverture de Stripe…" : "Continuer vers Stripe"}
        </button>
        {error && <p role="alert" className="text-sm text-[#e4a77d]">{error}</p>}
      </section>
    </main>
  );
}
