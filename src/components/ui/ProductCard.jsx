import { formatPrice, getDiscountedPriceCents } from "../../utils/pricing";
import { resolveMediaUrl } from "../../utils/media";
import { Plus } from "lucide-react";

export default function ProductCard({
  producto,
  isTopSeller,
  onSelect,
  onQuickAdd,
}) {
  const discount = Number(producto.descuento) || 0;
  const discountedPrice = getDiscountedPriceCents(producto.precio, discount);

  function handleOpenDetails(event) {
    if (event) event.stopPropagation();
    onSelect(producto);
  }

  return (
    <div
      onClick={handleOpenDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleOpenDetails(event);
        }
      }}
      aria-label={`Ver detalles de ${producto.nombre}`}
      className="group h-full bg-white border border-zinc-200 hover:border-blue-500/60 rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 flex flex-col hover:-translate-y-1 hover:shadow-lg hover:shadow-zinc-300/50"
    >
      <div className="flex flex-1 flex-col">
        <div className="relative h-36 overflow-hidden bg-zinc-100 sm:h-44">
          <img
            src={resolveMediaUrl(producto.imagen)}
            alt={producto.nombre}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {producto.etiqueta && (
            <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full border border-blue-100 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-blue-700 shadow-sm sm:left-3 sm:top-3 sm:text-xs">
              {producto.etiqueta}
            </span>
          )}
          {isTopSeller && (
            <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-bold text-amber-950 shadow-sm sm:right-3 sm:top-3 sm:text-xs">
              Top de venta
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider sm:text-xs">
            {producto.categoria}
          </span>
          <h3 className="mt-1 line-clamp-2 text-sm font-bold text-zinc-800 transition-colors group-hover:text-blue-600 sm:text-base">
            {producto.nombre}
          </h3>
        </div>
        <div className="mt-auto border-t border-zinc-100 bg-gradient-to-br from-white to-zinc-50 px-3 py-3 sm:px-4">
          <div className="grid grid-cols-[minmax(0,1fr)_2rem_3.5rem] items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_2.5rem_4.5rem] sm:gap-2">
            <div className="min-w-0">
              {discount > 0 && discountedPrice !== null ? (
                <>
                  <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                    Precio especial
                  </p>
                  <p className="truncate text-base font-extrabold text-blue-700 sm:text-lg">
                    {formatPrice(discountedPrice)}
                  </p>
                  <p className="truncate text-[10px] text-zinc-400 line-through sm:text-xs">
                    {producto.precio}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                    Precio
                  </p>
                  <p className="truncate text-base font-extrabold text-zinc-900 sm:text-lg">
                    {producto.precio}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onQuickAdd(producto);
              }}
              onKeyDown={(event) => event.stopPropagation()}
              aria-label={`Agregar ${producto.nombre} al carrito`}
              title="Agregar al carrito"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:h-9 sm:w-9"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              {discount > 0 && discountedPrice !== null && (
                <span className="block w-full min-w-0 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 px-1 py-2 text-center text-[10px] font-extrabold text-white shadow-md shadow-red-200 sm:px-2 sm:text-sm">
                  -{discount}%
                  <span className="block whitespace-nowrap text-[8px] font-bold uppercase sm:text-[10px]">
                    descuento
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}