"use client";
import PaymentMarks, { methodNames, usePaymentMethods } from "@/components/orders/PaymentMarks";
import { paymentRules } from "@/config/commerce";
import { formatEuroPrice } from "@/lib/catalog/pricing";

export default function OnlineMarks() {
  const m = usePaymentMethods();
  if (!m) return null;
  const keys = methodNames(m);
  return (
    <>
      <PaymentMarks keys={keys} />
      {keys.includes("klarna") && <p>Klarna, en pedidos desde {formatEuroPrice(paymentRules.klarnaMin)}.</p>}
    </>
  );
}
