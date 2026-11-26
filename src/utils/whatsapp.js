export function resolveWhatsappHref(rawValue) {
  if (!rawValue) return "";
  const trimmed = String(rawValue).trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";

  const normalizedPhone = digits.length === 10 ? `1${digits}` : digits;
  return `https://wa.me/${normalizedPhone}`;
}

export function createWhatsappMessageUrl(rawValue, message) {
  const href = resolveWhatsappHref(rawValue);
  if (!href) return "";

  try {
    const url = new URL(href);
    url.searchParams.set("text", message);
    return url.toString();
  } catch (error) {
    if (error instanceof TypeError) return "";
    throw error;
  }
}
