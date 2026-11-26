export const COLOR_OPTIONS = [
  { name: "Negro Matte", swatch: "#18181b" },
  { name: "Negro", swatch: "#111827" },
  { name: "Blanco", swatch: "#ffffff" },
  { name: "Blanco Cálido", swatch: "#fef3c7" },
  { name: "Blanco Litofanía", swatch: "#f8fafc" },
  { name: "Gris Espacial", swatch: "#4b5563" },
  { name: "Gris", swatch: "#9ca3af" },
  { name: "Dorado Silk", swatch: "#eab308" },
  { name: "Dorado", swatch: "#f59e0b" },
  { name: "Cobre", swatch: "#b45309" },
  { name: "Verde Esmeralda", swatch: "#10b981" },
  { name: "Verde", swatch: "#16a34a" },
  { name: "Naranja", swatch: "#f97316" },
  { name: "Rojo", swatch: "#dc2626" },
  { name: "Azul", swatch: "#2563eb" },
  { name: "Morado", swatch: "#7c3aed" },
  { name: "Rosa", swatch: "#ec4899" },
  { name: "Neón Tricolor", swatch: "#ec4899" },
  { name: "Azul/Morado", swatch: "#6366f1" },
  { name: "Rojo/Negro", swatch: "#991b1b" },
  {
    name: "Personalizable (hasta 4 colores)",
    swatch: "linear-gradient(135deg, #ef4444, #eab308, #3b82f6, #a855f7)",
  },
];

export function resolveColorSwatch(colorName) {
  const normalized = String(colorName || "").trim().toLowerCase();
  const exactMatch = COLOR_OPTIONS.find(
    (option) => option.name.toLowerCase() === normalized
  );
  if (exactMatch) return exactMatch.swatch;

  const keywordMatch = COLOR_OPTIONS.find((option) =>
    normalized.includes(option.name.toLowerCase())
  );
  return keywordMatch?.swatch || "#3b82f6";
}
