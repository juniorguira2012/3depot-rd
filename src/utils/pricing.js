export function parsePriceToCents(price) {
  const normalized = String(price ?? "")
    .trim()
    .replace(/[^\d.,]/g, "")
    .replace(/,/g, "");

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

export function formatPrice(cents) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
  }).format(cents / 100);
}
