export function parsePriceToCents(price) {
  const normalized = String(price ?? "")
    .trim()
    .replace(/[^\d.,]/g, "")
    .replace(/,/g, "");

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

export function getDiscountedPriceCents(price, discountPercent = 0) {
  const priceCents = parsePriceToCents(price);
  if (priceCents === null) return null;

  const discount = Number(discountPercent);
  if (!Number.isInteger(discount) || discount < 0 || discount > 100) {
    return priceCents;
  }

  return Math.round((priceCents * (100 - discount)) / 100);
}

export function formatPrice(cents) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
  }).format(cents / 100);
}
