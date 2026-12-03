import { useState } from "react";
import {
  CheckCircle2,
  Clipboard,
  ClipboardCheck,
  LoaderCircle,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  formatPrice,
  getDiscountedPriceCents,
} from "../../utils/pricing";
import { resolveColorSwatch } from "../../utils/colors";
import { createCustomerOrder } from "../../services/catalogApi";
import { createWhatsappMessageUrl } from "../../utils/whatsapp";

export default function ShoppingCartPanel({
  items,
  whatsappUrl,
  onClose,
  onQuantityChange,
  onRemove,
  onOrderCreated,
}) {
  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [copied, setCopied] = useState(false);
  const totalCents = items.reduce((total, item) => {
    const priceCents = getDiscountedPriceCents(
      item.producto.precio,
      item.producto.descuento
    );
    return total + (priceCents ?? 0) * item.cantidad;
  }, 0);
  const itemCount = items.reduce((count, item) => count + item.cantidad, 0);
  const hasInvalidPrices = items.some(
    ({ producto }) =>
      getDiscountedPriceCents(producto.precio, producto.descuento) === null
  );

  async function handleSubmitOrder(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const order = await createCustomerOrder({
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        deliveryAddress: customer.address,
        items: items.map(({ producto, color, cantidad }) => ({
          productId: Number(producto.id),
          color,
          quantity: cantidad,
        })),
      });
      const whatsappMessage = [
        "Hola, acabo de registrar este pedido en la tienda:",
        `Código de seguimiento: ${order.code}`,
        "",
        "Productos:",
        ...items.map(
          ({ producto, color, cantidad }) =>
            `${cantidad} x ${producto.nombre} · Color: ${color}`
        ),
        "",
        `Total: ${formatPrice(order.totalCents)}`,
        "",
        `Nombre: ${customer.name}`,
        `Teléfono: ${customer.phone}`,
        `Correo: ${customer.email}`,
        `Dirección/modalidad de entrega: ${customer.address}`,
      ].join("\n");
      setConfirmation({
        ...order,
        whatsappHref: createWhatsappMessageUrl(whatsappUrl, whatsappMessage),
      });
      onOrderCreated();
    } catch (error) {
      setSubmitError(error.message || "No se pudo enviar el pedido.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyTrackingCode() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("No se pudo copiar. Anota el código para consultarlo.");
      }
      await navigator.clipboard.writeText(confirmation.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      setSubmitError(error.message);
    }
  }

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
              {confirmation ? "Pedido recibido" : `Tu carrito (${itemCount})`}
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

        {confirmation ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-6 py-8 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            <div>
              <h3 className="text-xl font-bold text-zinc-800">
                ¡Pedido recibido!
              </h3>
              <p className="mt-2 text-sm text-zinc-600">
                Guarda este código para consultar el estado de tu pedido. Enviaremos las actualizaciones al correo indicado.
              </p>
            </div>
            <button
              type="button"
              onClick={copyTrackingCode}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 font-mono text-lg font-bold tracking-widest text-blue-800 hover:bg-blue-100"
              aria-label="Copiar código de seguimiento"
            >
              {copied ? (
                <ClipboardCheck className="h-5 w-5" />
              ) : (
                <Clipboard className="h-5 w-5" />
              )}
              {confirmation.code}
            </button>
            {submitError && (
              <p role="alert" className="text-sm text-red-600">
                {submitError}
              </p>
            )}
            <a
              href="#seguimiento-pedido"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Search className="h-4 w-4" />
              Rastrear pedido
            </a>
            {confirmation.whatsappHref ? (
              <a
                href={confirmation.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar también por WhatsApp
              </a>
            ) : (
              <p className="text-xs text-zinc-500">
                Configura el número de WhatsApp de la tienda para compartir también el pedido por ese medio.
              </p>
            )}
            <p className="text-xs text-zinc-500">
              WhatsApp abrirá un mensaje preparado; debes pulsar Enviar. El correo se enviará cuando cambie el estado del pedido.
            </p>
          </div>
        ) : items.length === 0 ? (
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
            <ul className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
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

            <footer className="max-h-[55vh] space-y-4 overflow-y-auto border-t border-zinc-200 p-5">
              <div className="flex items-center justify-between text-lg font-bold text-zinc-700">
                <span>Total</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
              {hasInvalidPrices ? (
                <p role="alert" className="text-sm text-red-600">
                  No se puede enviar el pedido porque hay productos sin un precio válido.
                </p>
              ) : (
                <form onSubmit={handleSubmitOrder} className="space-y-3">
                  <p className="text-sm font-semibold text-zinc-800">
                    Datos para recibir y dar seguimiento a tu pedido
                  </p>
                  <label className="block space-y-1 text-xs font-medium text-zinc-600">
                    Nombre completo
                    <input
                      type="text"
                      required
                      maxLength={100}
                      autoComplete="name"
                      value={customer.name}
                      onChange={(event) =>
                        setCustomer((current) => ({ ...current, name: event.target.value }))
                      }
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium text-zinc-600">
                    Teléfono / WhatsApp
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      autoComplete="tel"
                      value={customer.phone}
                      onChange={(event) =>
                        setCustomer((current) => ({ ...current, phone: event.target.value }))
                      }
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium text-zinc-600">
                    Correo electrónico
                    <input
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      value={customer.email}
                      onChange={(event) =>
                        setCustomer((current) => ({ ...current, email: event.target.value }))
                      }
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-medium text-zinc-600">
                    Dirección o modalidad de entrega
                    <textarea
                      required
                      maxLength={300}
                      autoComplete="street-address"
                      rows={2}
                      value={customer.address}
                      onChange={(event) =>
                        setCustomer((current) => ({ ...current, address: event.target.value }))
                      }
                      placeholder="Dirección, retiro u otra indicación"
                      className="w-full resize-y rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                  <p className="text-xs text-zinc-500">
                    Usaremos estos datos para gestionar el pedido y enviar avisos al correo. Si eliges WhatsApp, se incluirán en el mensaje preparado.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <LoaderCircle className="h-5 w-5 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-5 w-5" />
                    )}
                    {submitting ? "Enviando pedido..." : "Enviar pedido"}
                  </button>
                  {submitError && (
                    <p role="alert" className="text-sm text-red-600">
                      {submitError}
                    </p>
                  )}
                </form>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
