"use client";
import PaymentMarks, { methodNames, usePaymentMethods } from "@/components/orders/PaymentMarks";
import { paymentRules } from "@/config/commerce";
import { useTranslations } from "next-intl";
import { usePrice } from "@/i18n/format";

export default function OnlineMarks() {
  const m = usePaymentMethods();
  const t = useTranslations("safe");
  const formatEuroPrice = usePrice();
  if (!m) return null;
  const keys = methodNames(m);
  return (
    <>
      <PaymentMarks keys={keys} />
      {keys.includes("klarna") && <p>{t("klarna", { min: formatEuroPrice(paymentRules.klarnaMin) })}</p>}
    </>
  );
}
