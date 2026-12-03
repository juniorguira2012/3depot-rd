import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  PackageCheck,
  Search,
  Truck,
} from "lucide-react";
import { fetchOrderTracking } from "../../services/catalogApi";

function formatDate(value) {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function OrderTracker() {
  const initialCode =
    new URLSearchParams(window.location.search).get("tracking")?.toUpperCase() || "";
  const hasInitialCode = /^[A-HJ-NP-Z2-9]{10}$/.test(initialCode);
  const [code, setCode] = useState(initialCode);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(hasInitialCode);

  useEffect(() => {
    if (!hasInitialCode) return undefined;
    let active = true;
    fetchOrderTracking(initialCode)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((lookupError) => {
        if (active) {
          setError(lookupError.message || "No se pudo consultar el pedido.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasInitialCode, initialCode]);

  async function handleSubmit(event) {
    event.preventDefault();
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{10}$/.test(normalizedCode)) {
      setOrder(null);
      setError("Ingresa el código de seguimiento de 10 caracteres.");
      return;
    }

    setLoading(true);
    setError("");
    setOrder(null);
    try {
      setOrder(await fetchOrderTracking(normalizedCode));
    } catch (lookupError) {
      setError(lookupError.message || "No se pudo consultar el pedido.");
    } finally {
      setLoading(false);
    }
  }

  const isCancelled = order?.status === "Cancelado";

  return (
    <section
      id="seguimiento-pedido"
      className="scroll-mt-24 border-y border-zinc-200 bg-zinc-50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <PackageCheck className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-zinc-800 sm:text-3xl">
            Rastrea tu pedido
          </h2>
          <p className="mt-2 text-sm text-zinc-500 sm:text-base">
            Escribe el código que te compartimos para consultar el estado y sus actualizaciones.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm sm:flex-row sm:p-4"
        >
          <label className="sr-only" htmlFor="order-tracking-code">
            Código de seguimiento
          </label>
          <input
            id="order-tracking-code"
            type="text"
            required
            minLength={10}
            maxLength={10}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="Ej.: 3DP8KM42TX"
            className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 font-mono text-sm uppercase tracking-widest text-zinc-800 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "Consultando..." : "Consultar pedido"}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {order && (
          <section
            aria-live="polite"
            className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Código de seguimiento
                </p>
                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-zinc-800">
                  {order.code}
                </p>
              </div>
              <div
                className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${
                  isCancelled
                    ? "bg-red-50 text-red-700"
                    : order.status === "Entregado"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-blue-50 text-blue-700"
                }`}
              >
                {order.status === "Entregado" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : order.status === "En camino" ? (
                  <Truck className="h-4 w-4" />
                ) : order.status === "En preparación" ||
                  order.status === "Listo para entrega" ? (
                  <PackageCheck className="h-4 w-4" />
                ) : (
                  <Clock3 className="h-4 w-4" />
                )}
                {order.status}
              </div>
            </div>

            <div className="mt-5">
              <h3 className="font-semibold text-zinc-800">Actualizaciones del pedido</h3>
              <ol className="mt-4 space-y-5">
                {order.updates.map((update, index) => (
                  <li
                    key={`${update.createdAt}-${index}`}
                    className="relative flex gap-3"
                  >
                    {index < order.updates.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[0.4375rem] top-5 h-[calc(100%+0.75rem)] w-px bg-zinc-200"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`relative mt-1 h-4 w-4 shrink-0 rounded-full border-4 ${
                        index === order.updates.length - 1
                          ? "border-blue-200 bg-blue-600"
                          : "border-zinc-100 bg-zinc-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-zinc-800">{update.status}</p>
                      {update.message && (
                        <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                          {update.message}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-zinc-500">
                        {formatDate(update.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-xs text-zinc-500">
                Pedido registrado: {formatDate(order.createdAt)}
              </p>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
