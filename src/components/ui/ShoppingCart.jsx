import {
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  formatPrice,
  getDiscountedPriceCents,
} from "../../utils/pricing";
import { createWhatsappMessageUrl } from "../../utils/whatsapp";
import { resolveColorSwatch } from "../../utils/colors";

export default function ShoppingCartPanel({
  items,
  whatsappUrl,
  onClose,
  onQuantityChange,
  onRemove,
}) {
  const totalCents = items.reduce((total, item) => {
    const priceCents = getDiscountedPriceCents(
      item.producto.precio,
      item.producto.descuento
    );
    return total + (priceCents ?? 0) * item.cantidad;
  }, 0);
  const itemCount = items.reduce((count, item) => count + item.cantidad, 0);
  const orderMessage = [
    "Hola, quiero realizar este pedido:",
    "",
    ...items.flatMap(({ producto, color, cantidad }) => {
      const priceCents = getDiscountedPriceCents(
        producto.precio,
        producto.descuento
      );
      const subtotal =
        priceCents === null ? "Precio por confirmar" : formatPrice(priceCents * cantidad);
      return [
        `*${cantidad} x ${producto.nombre}*`,
        `Color: ${color}`,
        `Subtotal: ${subtotal}`,
        "",
      ];
    }),
    `*Total: ${formatPrice(totalCents)}*`,
    "",
    "Nombre:",
    "Dirección o modalidad de entrega:",
    "",
    "Quedo atento/a a los datos de transferencia. Enviaré el comprobante por este chat después de pagar. Entiendo que el pedido se confirma cuando verifiquen el pago.",
  ].join("\n");
  const whatsappHref = createWhatsappMessageUrl(whatsappUrl, orderMessage);
  const hasInvalidPrices = items.some(
    ({ producto }) =>
      getDiscountedPriceCents(producto.precio, producto.descuento) === null
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-900/35 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="shopping-cart-title"
        className="flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <ShoppingCart className="h-5 w-5 text-blue-400" />
            <h2 id="shopping-cart-title" className="text-lg font-bold text-zinc-700">
              Tu carrito ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingCart className="h-10 w-10 text-zinc-400" />
            <p className="text-zinc-600">Tu carrito está vacío.</p>
            <button
              type="button"
              onClick={onClose}
              className="text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              Volver al catálogo
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-4 overflow-y-auto p-5">
              {items.map(({ producto, color, cantidad }) => {
                const priceCents = getDiscountedPriceCents(
                  producto.precio,
                  producto.descuento
                );
                const existencias = producto.inventario?.[color] ?? 0;
                return (
                  <li
                    key={`${producto.id}-${color}`}
                    className="flex gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3"
                  >
                    <img
                      src={producto.imagen}
                      alt=""
                      className="h-20 w-20 rounded-lg bg-zinc-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-zinc-700">
                        {producto.nombre}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                          style={{ background: resolveColorSwatch(color) }}
                        />
                        <span>Color: {color}</span>
                      </p>
                      <p className="mt-1 text-sm text-zinc-500">
                        {priceCents === null
                          ? "Precio no disponible"
                          : formatPrice(priceCents)}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onQuantityChange(producto.id, color, cantidad - 1)
                          }
                          aria-label={`Reducir cantidad de ${producto.nombre}`}
                          className="rounded-md border border-zinc-300 p-1 text-zinc-600 hover:bg-zinc-100"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center text-sm text-zinc-700">
                          {cantidad}
                        </span>
                        <button
                          type="button"
                          disabled={cantidad >= existencias}
                          onClick={() =>
                            onQuantityChange(producto.id, color, cantidad + 1)
                          }
                          aria-label={`Aumentar cantidad de ${producto.nombre}`}
                          className="rounded-md border border-zinc-300 p-1 text-zinc-600 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(producto.id, color)}
                          aria-label={`Quitar ${producto.nombre}, color ${color}, del carrito`}
                          className="ml-auto rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-zinc-700">
                      {priceCents === null
                        ? "—"
                        : formatPrice(priceCents * cantidad)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <footer className="space-y-4 border-t border-zinc-200 p-5">
              <div className="flex items-center justify-between text-lg font-bold text-zinc-700">
                <span>Total</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Te enviaremos los datos para transferir por este chat. Luego
                comparte aquí el comprobante; confirmaremos el pedido al
                verificar el pago.
              </p>
              {hasInvalidPrices ? (
                <p role="alert" className="text-sm text-red-600">
                  No se puede preparar el pedido porque hay productos sin un
                  precio válido.
                </p>
              ) : whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <MessageCircle className="h-5 w-5" />
                  Enviar pedido por WhatsApp
                </a>
              ) : (
                <p role="alert" className="text-sm text-red-600">
                  Configura un número o enlace válido de WhatsApp en
                  Configuración del sitio para recibir pedidos.
                </p>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
