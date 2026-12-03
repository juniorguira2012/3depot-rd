import { useEffect, useState } from "react";
import {
  Clipboard,
  ClipboardCheck,
  ClipboardList,
  LoaderCircle,
  PackagePlus,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  createAdminOrder,
  fetchAdminOrders,
  updateAdminOrder,
} from "../../services/catalogApi";

const ORDER_STATUSES = [
  "Recibido",
  "Confirmado",
  "En preparación",
  "Listo para entrega",
  "En camino",
  "Entregado",
  "Cancelado",
];

const INITIAL_ORDER = {
  customerName: "",
  customerEmail: "",
  summary: "",
  status: "Recibido",
  message: "Pedido recibido. Te mantendremos informado por aquí.",
};

function formatDate(value) {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function CopyCodeButton({ code }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function copyCode() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Copia el código manualmente.");
      }
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch (copyError) {
      setError(copyError.message || "No se pudo copiar el código.");
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={copyCode}
        className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 font-mono text-sm font-bold tracking-wider text-blue-800 hover:bg-blue-100"
        aria-label={`Copiar código de seguimiento ${code}`}
      >
        {copied ? (
          <ClipboardCheck className="h-4 w-4" />
        ) : (
          <Clipboard className="h-4 w-4" />
        )}
        {code}
      </button>
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

function OrderRow({ order, onUpdate }) {
  const [status, setStatus] = useState(order.status);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [emailWarning, setEmailWarning] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    setEmailWarning("");
    try {
      const result = await onUpdate(order.id, { status, message });
      setMessage("");
      setSaved(true);
      if (result.emailSent === false) {
        setEmailWarning(
          result.emailError ||
            "El estado se guardó, pero no se pudo enviar el correo al cliente."
        );
      }
    } catch (updateError) {
      setError(updateError.message || "No se pudo actualizar el pedido.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 space-y-2">
          <CopyCodeButton code={order.code} />
          <h3 className="font-semibold text-zinc-800">
            {order.customerName || "Cliente"}
          </h3>
          <p className="whitespace-pre-wrap text-sm text-zinc-600">
            {order.summary}
          </p>
          <div className="space-y-1 text-xs text-zinc-500">
            {order.customerPhone && <p>Teléfono: {order.customerPhone}</p>}
            <p>Correo: {order.customerEmail || "No indicado"}</p>
            {order.deliveryAddress && <p>Entrega: {order.deliveryAddress}</p>}
            {order.items?.length > 0 && (
              <ul className="list-inside list-disc pt-1">
                {order.items.map((item, index) => (
                  <li key={`${item.productId}-${item.color}-${index}`}>
                    {item.quantity} × {item.name} · {item.color}
                  </li>
                ))}
              </ul>
            )}
            {order.totalCents > 0 && (
              <p className="font-semibold text-zinc-700">
                Total: {new Intl.NumberFormat("es-DO", {
                  style: "currency",
                  currency: "DOP",
                }).format(order.totalCents / 100)}
              </p>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            Creado: {formatDate(order.createdAt)}
          </p>
        </div>
        <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {order.status}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-xl bg-zinc-50 p-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-end"
      >
        <label className="space-y-1 text-xs font-medium text-zinc-600">
          Estado del pedido
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
          >
            {ORDER_STATUSES.map((orderStatus) => (
              <option key={orderStatus} value={orderStatus}>
                {orderStatus}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-zinc-600">
          Mensaje visible para quien tenga el código
          <input
            type="text"
            maxLength={500}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ej.: Tu pedido está listo para entrega."
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={saving || (status === order.status && !message.trim())}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Guardando..." : "Actualizar"}
        </button>
        {error && <p role="alert" className="text-sm text-red-600 sm:col-span-3">{error}</p>}
        {saved && (
          <p role="status" className="text-sm text-emerald-700 sm:col-span-3">
            Estado guardado y visible en el rastreador.
            {emailWarning ? "" : " Correo enviado al cliente."}
          </p>
        )}
        {emailWarning && (
          <p role="alert" className="text-sm text-amber-700 sm:col-span-3">
            {emailWarning}
          </p>
        )}
      </form>

      {order.updates?.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-zinc-600">
            Historial ({order.updates.length})
          </summary>
          <ul className="mt-3 space-y-2 border-l-2 border-blue-100 pl-4">
            {order.updates.map((update, index) => (
              <li key={`${update.createdAt}-${index}`}>
                <p className="font-medium text-zinc-700">{update.status}</p>
                {update.message && (
                  <p className="mt-0.5 text-zinc-600">{update.message}</p>
                )}
                <p className="mt-0.5 text-xs text-zinc-500">
                  {formatDate(update.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(INITIAL_ORDER);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdCode, setCreatedCode] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      try {
        const data = await fetchAdminOrders();
        if (active) {
          setOrders(data);
          setLoadError("");
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message || "No se pudieron cargar los pedidos.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    const intervalId = window.setInterval(loadOrders, 15_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  async function refreshOrders() {
    setRefreshing(true);
    setLoadError("");
    try {
      setOrders(await fetchAdminOrders());
    } catch (error) {
      setLoadError(error.message || "No se pudieron cargar los pedidos.");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCreateOrder(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setCreatedCode("");
    try {
      const created = await createAdminOrder(form);
      setCreatedCode(created.code);
      setForm(INITIAL_ORDER);
      await refreshOrders();
    } catch (error) {
      setFormError(error.message || "No se pudo registrar el pedido.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateOrder(id, update) {
    const result = await updateAdminOrder(id, update);
    setOrders(await fetchAdminOrders());
    return result;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-zinc-900">
            <ClipboardList className="h-5 w-5 text-blue-600" />
            Seguimiento de pedidos
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Registra los pedidos recibidos y comparte el código de seguimiento con cada cliente.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshOrders}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Actualizar
        </button>
      </header>

      <form
        onSubmit={handleCreateOrder}
        className="space-y-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:p-5"
      >
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-zinc-800">
            <PackagePlus className="h-4 w-4 text-blue-600" />
            Registrar pedido
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Se generará un código aleatorio de 10 caracteres para compartir con el cliente.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Nombre del cliente (opcional)
            <input
              type="text"
              maxLength={100}
              value={form.customerName}
              onChange={(event) =>
                setForm((current) => ({ ...current, customerName: event.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Estado inicial
            <select
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({ ...current, status: event.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            >
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Correo del cliente
            <input
              type="email"
              required
              maxLength={254}
              value={form.customerEmail}
              onChange={(event) =>
                setForm((current) => ({ ...current, customerEmail: event.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700 sm:col-span-2">
            Detalle breve del pedido
            <textarea
              required
              minLength={2}
              maxLength={500}
              rows={2}
              value={form.summary}
              onChange={(event) =>
                setForm((current) => ({ ...current, summary: event.target.value }))
              }
              placeholder="Ej.: 2 soportes para audífonos, color negro"
              className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700 sm:col-span-2">
            Mensaje inicial visible para quien tenga el código
            <input
              type="text"
              maxLength={500}
              value={form.message}
              onChange={(event) =>
                setForm((current) => ({ ...current, message: event.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <PackagePlus className="h-4 w-4" />
          )}
          {saving ? "Registrando..." : "Crear pedido y código"}
        </button>
        {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
        {createdCode && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-sm font-medium text-emerald-800">
              Pedido registrado. Comparte este código con el cliente:
            </p>
            <CopyCodeButton code={createdCode} />
          </div>
        )}
      </form>

      {loadError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {loadError}
        </p>
      )}
      <div className="space-y-3">
        <h3 className="font-semibold text-zinc-800">
          Pedidos registrados ({orders.length})
        </h3>
        {loading ? (
          <p className="text-sm text-zinc-500">Cargando pedidos...</p>
        ) : orders.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
            Todavía no hay pedidos registrados.
          </p>
        ) : (
          orders.map((order) => (
            <OrderRow
              key={`${order.id}-${order.updatedAt}`}
              order={order}
              onUpdate={handleUpdateOrder}
            />
          ))
        )}
      </div>
    </div>
  );
}
