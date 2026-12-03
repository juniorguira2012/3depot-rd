import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  ShoppingCart,
  X,
} from "lucide-react";
import InstagramIcon from "./InstagramIcon";
import { SITE_CONFIG } from "../../data/productos";
import {
  formatPrice,
  getDiscountedPriceCents,
  parsePriceToCents,
} from "../../utils/pricing";
import { resolveColorSwatch } from "../../utils/colors";
import { resolveMediaUrl } from "../../utils/media";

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
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!producto) return null;

  const discount = Number(producto.descuento) || 0;
  const priceCents = getDiscountedPriceCents(producto.precio, discount);
  const originalPriceCents = parsePriceToCents(producto.precio);
  const colores = Array.isArray(producto.colores) ? producto.colores : [];
  const imagenes = [
    ...new Set(
      [producto.imagen, ...(Array.isArray(producto.imagenes) ? producto.imagenes : [])]
        .filter((image) => typeof image === "string" && image.trim())
        .map((image) => image.trim())
    ),
  ];
  const selectedImage = imagenes[activeImageIndex] || imagenes[0];
  const puedeAgregar =
    coloresSeleccionados.length > 0 &&
    coloresSeleccionados.every((color) => {
      const existencias = producto.inventario?.[color] ?? 0;
      return (
        Number.isSafeInteger(existencias) &&
        existencias > getCartQuantity(producto.id, color)
      );
    });

  function navigateImages(direction) {
    setActiveImageIndex(
      (current) => (current + direction + imagenes.length) % imagenes.length
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="max-h-[94dvh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-zinc-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="grid md:grid-cols-2">
          <div className="space-y-3 bg-zinc-50 p-4 sm:p-6">
            <div className="relative rounded-2xl border border-zinc-200 bg-white p-2.5 sm:p-3">
              <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-xl bg-zinc-50 sm:h-80">
                {selectedImage ? (
                  <img
                    src={resolveMediaUrl(selectedImage)}
                    alt={`${producto.nombre}, imagen ${activeImageIndex + 1}`}
                    className="h-full w-full object-contain p-2 sm:p-3"
                  />
                ) : (
                  <ImageIcon className="h-12 w-12 text-zinc-300" />
                )}

                {imagenes.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateImages(-1)}
                      aria-label="Ver imagen anterior"
                      className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-700 shadow-sm transition-colors hover:bg-blue-50 hover:text-blue-700"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateImages(1)}
                      aria-label="Ver imagen siguiente"
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-700 shadow-sm transition-colors hover:bg-blue-50 hover:text-blue-700"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {imagenes.length > 1 && (
              <div
                aria-label="Miniaturas de imágenes del producto"
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {imagenes.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Mostrar imagen ${index + 1}`}
                    aria-current={activeImageIndex === index ? "true" : undefined}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1 transition-colors ${
                      activeImageIndex === index
                        ? "border-blue-600"
                        : "border-zinc-200 hover:border-blue-300"
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(image)}
                      alt=""
                      className="h-full w-full rounded-lg object-cover"
                    />
                  </button>
                ))}
                <span className="ml-auto self-center whitespace-nowrap text-xs text-zinc-500">
                  {activeImageIndex + 1} / {imagenes.length}
                </span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col p-5 sm:p-7">
            <header className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                  {producto.categoria}
                </span>
                {producto.etiqueta && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
                    {producto.etiqueta}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalles del producto"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <h2
              id="product-modal-title"
              className="mt-3 text-2xl font-bold leading-tight text-zinc-900"
            >
              {producto.nombre}
            </h2>

            <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-2">
              <span className="text-2xl font-extrabold text-blue-700">
                {discount > 0 && priceCents !== null
                  ? formatPrice(priceCents)
                  : producto.precio}
              </span>
              {discount > 0 && originalPriceCents !== null && (
                <>
                  <span className="pb-0.5 text-sm text-zinc-400 line-through">
                    {producto.precio}
                  </span>
                  <span className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-bold text-white">
                    -{discount}% descuento
                  </span>
                </>
              )}
            </div>

            {producto.descripcion && (
              <p className="mt-4 text-sm leading-relaxed text-zinc-600">
                {producto.descripcion}
              </p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Filamento
                </dt>
                <dd className="mt-1 text-sm font-medium text-zinc-800">
                  {producto.material || "No especificado"}
                </dd>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Dimensiones
                </dt>
                <dd className="mt-1 text-sm font-medium text-zinc-800">
                  {producto.dimensiones || "No especificadas"}
                </dd>
              </div>
            </dl>

            <section className="mt-5 border-t border-zinc-200 pt-4">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">
                    Colores disponibles
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Selecciona uno o varios colores
                  </p>
                </div>
                {coloresSeleccionados.length > 0 && (
                  <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {coloresSeleccionados.length} seleccionado(s)
                  </span>
                )}
              </div>

              {colores.length === 0 ? (
                <p className="rounded-xl bg-zinc-50 px-3 py-4 text-sm text-zinc-500">
                  Este producto no tiene colores configurados.
                </p>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {colores.map((color) => {
                    const stock = Number.isSafeInteger(
                      producto.inventario?.[color]
                    )
                      ? producto.inventario[color]
                      : 0;
                    const available = Math.max(
                      0,
                      stock - getCartQuantity(producto.id, color)
                    );
                    const selected = coloresSeleccionados.includes(color);

                    return (
                      <label
                        key={color}
                        className={`grid cursor-pointer grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                          selected
                            ? "border-blue-300 bg-blue-50 text-blue-800"
                            : "border-zinc-200 bg-white text-zinc-700 hover:border-blue-200"
                        } ${
                          available === 0 && !selected
                            ? "cursor-not-allowed opacity-50"
                            : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={available === 0 && !selected}
                          onChange={() =>
                            setColoresSeleccionados((current) =>
                              selected
                                ? current.filter((item) => item !== color)
                                : [...current, color]
                            )
                          }
                          className="h-4 w-4 accent-blue-600"
                          aria-label={`Seleccionar color ${color}`}
                        />
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                          style={{ background: resolveColorSwatch(color) }}
                        />
                        <span className="min-w-0 truncate font-medium">
                          {color}
                        </span>
                        <span
                          className={`whitespace-nowrap text-[11px] font-medium ${
                            available > 0 ? "text-emerald-700" : "text-zinc-500"
                          }`}
                        >
                          {available > 0
                            ? `${available} disponible(s)`
                            : "Agotado"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {colores.length > 0 &&
                colores.every((color) => (producto.inventario?.[color] ?? 0) <= 0) && (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Todas las variantes están agotadas.
                  </p>
                )}
            </section>

            <div className="mt-auto space-y-3 pt-5">
              <button
                type="button"
                disabled={priceCents === null || !puedeAgregar}
                onClick={() => onAddToCart(producto, coloresSeleccionados)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4" />
                {puedeAgregar
                  ? `Agregar ${coloresSeleccionados.length} seleccionado(s)`
                  : "Selecciona colores disponibles"}
              </button>
              <a
                href={SITE_CONFIG.instagramDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-200"
              >
                <InstagramIcon className="h-4 w-4" />
                Pedir por Instagram ({SITE_CONFIG.instagramUser})
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
