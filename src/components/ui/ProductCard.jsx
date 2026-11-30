import { ArrowUpRight, Palette } from "lucide-react";
import { resolveColorSwatch } from "../../utils/colors";
import { formatPrice, getDiscountedPriceCents } from "../../utils/pricing";

export default function ProductCard({ producto, onSelect }) {
  const discount = Number(producto.descuento) || 0;
  const discountedPrice = getDiscountedPriceCents(producto.precio, discount);
  const coloresDisponibles = (producto.colores || []).filter(
    (color) =>
      Number.isSafeInteger(producto.inventario?.[color]) &&
      producto.inventario[color] > 0
  );

  function handleOpenDetails(event) {
    if (event) event.stopPropagation();
    onSelect(producto);
  }

  return (
    <div
      onClick={handleOpenDetails}
      className="group h-full bg-white border border-zinc-200 hover:border-blue-500/60 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl hover:shadow-zinc-300/50"
    >
      <div>
        <div className="relative h-64 overflow-hidden bg-zinc-100">
          <img
            src={producto.imagen}
            alt={producto.nombre}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-md border border-blue-500/30 text-xs font-medium px-3 py-1 rounded-full text-blue-500">
            {producto.material}
          </span>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            {producto.categoria}
          </span>
          <h3 className="text-lg font-bold text-zinc-800 mt-1 group-hover:text-blue-600 transition-colors line-clamp-1">
            {producto.nombre}
          </h3>
          <p className="text-zinc-500 text-sm mt-1.5 line-clamp-2">
            {producto.descripcion}
          </p>

          <div className="mt-3 min-h-7">
            {coloresDisponibles.length === 0 ? (
              <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-500">
                Agotado
              </span>
            ) : (
              <div
                role="img"
                aria-label={`Colores disponibles: ${coloresDisponibles.join(", ")}`}
                className="flex flex-wrap items-center gap-2"
              >
                {coloresDisponibles.map((color) => (
                  <span
                    key={color}
                    title={color}
                    aria-hidden="true"
                    className="h-5 w-5 rounded-full border border-black/15 shadow-sm"
                    style={{ background: resolveColorSwatch(color) }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-zinc-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          {discount > 0 && (
            <span className="text-xs text-zinc-500 line-through">
              {producto.precio}
            </span>
          )}
          <span className="text-lg font-extrabold text-zinc-800">
            {discount > 0 && discountedPrice !== null
              ? formatPrice(discountedPrice)
              : producto.precio}
            {discount > 0 && (
              <span className="ml-2 text-xs font-bold text-emerald-600">
                -{discount}%
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            onClick={handleOpenDetails}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500 active:scale-95 cursor-pointer"
            aria-label={`Elegir color de ${producto.nombre}`}
          >
            <Palette className="h-4 w-4 transition-transform group-hover:rotate-[-8deg]" />
            Elegir color
          </button>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
            Ver detalles <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </div>
  );
}