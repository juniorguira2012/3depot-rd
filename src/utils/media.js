export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export function resolveMediaUrl(url, fallback = "") {
  const target = url || fallback;
  return target.startsWith("/uploads/") ? `${API_URL}${target}` : target;
}
