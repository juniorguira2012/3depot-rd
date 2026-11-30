import { useState } from "react";
import { ShoppingCart, X } from "lucide-react";
import InstagramIcon from "./InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";
import {
  formatPrice,
  getDiscountedPriceCents,
  parsePriceToCents,
} from "../../utils/pricing";
import { resolveColorSwatch } from "../../utils/colors";

export default function ProductModal({
  producto,
  onClose,
  onAddToCart,
  getCartQuantity = () => 0,
}) {
  const [coloresSeleccionados, setColoresSeleccionados] = useState(() =>
    Array.isArray(producto?.coloresSeleccionados)
      ? producto.coloresSeleccionados
      : []
  );

  if (!producto) return null;

  const discount = Number(producto.descuento) || 0;
  const priceCents = getDiscountedPriceCents(producto.precio, discount);
  const originalPriceCents = parsePriceToCents(producto.precio);
  const colores = Array.isArray(producto.colores) ? producto.colores : [];
  const puedeAgregar =
    coloresSeleccionados.length > 0 &&
    coloresSeleccionados.every((color) => {
      const existencias = producto.inventario?.[color] ?? 0;
      return getCartQuantity(producto.id, color) < existencias;
    });

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-900/35 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
          className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="w-full h-60 sm:h-72 md:h-full bg-zinc-100 overflow-hidden">
            <img
              src={producto.imagen}
              alt={producto.nombre}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  {producto.categoria}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar modal"
                  className="text-zinc-500 hover:text-zinc-800 p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3 className="text-xl font-bold text-zinc-700 mt-1">
                {producto.nombre}
              </h3>
              <p className="text-2xl font-black text-blue-400 mt-2">
                {discount > 0 && originalPriceCents !== null && (
                  <span className="mr-2 text-base font-medium text-zinc-400 line-through">
                    {producto.precio}
                  </span>
                )}
                {discount > 0 && priceCents !== null
                  ? formatPrice(priceCents)
                  : producto.precio}
                {discount > 0 && (
                  <span className="ml-2 text-sm font-bold text-emerald-600">
                    -{discount}%
                  </span>
                )}
              </p>
              <p className="text-zinc-500 text-sm mt-3 leading-relaxed">
                {producto.descripcion}
              </p>

              <div className="mt-5 space-y-2 text-sm border-t border-zinc-200 pt-4">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Filamento:</span>
                  <span className="text-zinc-700 font-medium">
                    {producto.material}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Dimensiones:</span>
                  <span className="text-zinc-700 font-medium">
                    {producto.dimensiones}
                  </span>
                </div>

                <div>
                  <span className="text-zinc-500 block mb-1.5">
                    Selecciona uno o varios colores:
                  </span>

                  {colores.length === 0 ? (
                    <p className="text-sm text-zinc-500">
                      Este producto no tiene colores configurados.
                    </p>
                  ) : (
                    <div className="max-h-[28dvh] sm:max-h-52 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {colores.map((color) => {
                        const stock = Number.isSafeInteger(
                          producto.inventario?.[color]
                        )
                          ? producto.inventario[color]
                          : 0;
                        const cantidadEnCarrito = getCartQuantity(
                          producto.id,
                          color
                        );
                        const disponible = Math.max(0, stock - cantidadEnCarrito);
                        const seleccionado = coloresSeleccionados.includes(color);
                        const swatch = resolveColorSwatch(color);
                        return (
                          <label
                            key={color}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                              seleccionado
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-zinc-200 bg-zinc-50 text-zinc-700"
                            } ${
                              disponible === 0 && !seleccionado
                                ? "cursor-not-allowed opacity-50"
                                : "cursor-pointer hover:border-blue-300"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <input
                                type="checkbox"
                                checked={seleccionado}
                                disabled={disponible === 0 && !seleccionado}
                                onChange={() =>
                                  setColoresSeleccionados((current) =>
                                    seleccionado
                                      ? current.filter((item) => item !== color)
                                      : [...current, color]
                                  )
                                }
                                className="accent-blue-600"
                                aria-label={`Seleccionar color ${color}`}
                              />
                              <span
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                                style={{ background: swatch }}
                              />
                              <span className="truncate">{color}</span>
                            </span>
                            <span className="shrink-0 text-xs">
                              {disponible > 0
                                ? `${disponible} disponible`
                                : "Agotado"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {coloresSeleccionados.length > 0 && (
                    <p className="mt-2 text-xs text-zinc-500">
                      Se agregará una unidad por cada color marcado:{" "}
                      {coloresSeleccionados.join(", ")}.
                    </p>
                  )}

                  {colores.length > 0 &&
                    colores.every(
                      (color) => (producto.inventario?.[color] ?? 0) <= 0
                    ) && (
                      <p className="mt-2 text-xs font-medium text-amber-700">
                        Todas las variantes están agotadas.
                      </p>
                    )}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={priceCents === null || !puedeAgregar}
                onClick={() => onAddToCart(producto, coloresSeleccionados)}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/25 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                {puedeAgregar
                  ? `Agregar ${coloresSeleccionados.length} seleccionado`
                  : "Selecciona colores disponibles"}
              </button>
              <a
                href={SITE_CONFIG.instagramDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              >
                <InstagramIcon className="w-4 h-4" />
                Pedir por Instagram ({SITE_CONFIG.instagramUser})
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}