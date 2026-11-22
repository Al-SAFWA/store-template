// @ts-check
/** App-icon artwork for Mauritanian payment methods (footer, checkout, dashboard). */

export const PAYMENT_ICONS = {
  bankily: "assets/img/payments/bankily.svg",
  masrvi: "assets/img/payments/masrvi.svg",
  sedad: "assets/img/payments/sedad.svg",
  click: "assets/img/payments/click.svg",
  cash: "assets/img/payments/cod.svg",
  cod: "assets/img/payments/cod.svg"
};

/** @param {{ id?: string, image?: string, logo?: string } | null | undefined} payment */
export function paymentIcon(payment) {
  if (!payment) return "";
  return payment.image || payment.logo || PAYMENT_ICONS[payment.id] || "";
}
