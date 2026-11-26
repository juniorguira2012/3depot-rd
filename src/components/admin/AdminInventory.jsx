import { useState } from "react";
import { PackageCheck, ShoppingBag } from "lucide-react";

function getInventoryDrafts(productos) {
  return Object.fromEntries(
    productos.map((producto) => [
      producto.id,
      Object.fromEntries(
        (producto.colores || []).map((color) => [
          color,
          producto.inventario?.[color] ?? 0,
        ])
      ),
    ])
  );
}

export default function AdminInventory({
  productos,
  onSaveInventory,
  onRegisterSale,
}) {
  const [inventoryDrafts, setInventoryDrafts] = useState(() =>
    getInventoryDrafts(productos)
  );
  const [saleQuantities, setSaleQuantities] = useState({});
  const [savingProductId, setSavingProductId] = useState(null);
  const [sellingVariant, setSellingVariant] = useState("");
  const [error, setError] = useState("");

  function updateStock(productId, color, value) {
    setInventoryDrafts((current) => ({
      ...current,
      [productId]: {
        ...current[productId],
        [color]: value === "" ? "" : Number(value),
      },
    }));
  }

  async function saveInventory(producto) {
    const inventario = inventoryDrafts[producto.id] || {};
    for (const [color, cantidad] of Object.entries(inventario)) {
      if (!Number.isSafeInteger(cantidad) || cantidad < 0) {
        setError(`La cantidad de "${color}" debe ser un entero no negativo.`);
        return;
      }
    }

    setSavingProductId(producto.id);
    setError("");
    try {
      const savedInventory = await onSaveInventory(producto.id, inventario);
      setInventoryDrafts((current) => ({
        ...current,
        [producto.id]: savedInventory,
      }));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingProductId(null);
    }
  }

  async function confirmSale(producto, color, variantKey) {
    const cantidad = Number(saleQuantities[variantKey] ?? 1);
    if (!Number.isSafeInteger(cantidad) || cantidad < 1) {
      setError("La cantidad de la venta debe ser un entero mayor que cero.");
      return;
    }
    if (
      !window.confirm(
        `¿Confirmar la venta de ${cantidad} unidad(es) de ${producto.nombre} (${color})?`
      )
    ) {
      return;
    }

    setSellingVariant(variantKey);
    setError("");
    try {
      const updatedInventory = await onRegisterSale(
        producto.id,
        color,
        cantidad
      );
      setInventoryDrafts((current) => ({
        ...current,
        [producto.id]: updatedInventory,
      }));
      setSaleQuantities((current) => ({ ...current, [variantKey]: 1 }));
    } catch (saleError) {
      setError(saleError.message);
    } finally {
      setSellingVariant("");
    }
  }

  return (
    <section>
      <div className="mb-6">
        <h2 className="text-xl font-bold">Inventario por color</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Define las unidades disponibles de cada variante. Las ventas
          confirmadas descuentan existencias automáticamente.
        </p>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {productos.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 px-6 py-12 text-center text-zinc-400">
          Todavía no hay productos para administrar.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {productos.map((producto) => {
            const colores = producto.colores || [];
            const borrador = inventoryDrafts[producto.id] || {};
            const inventario = producto.inventario || {};
            const totalDisponible = colores.reduce(
              (total, color) => total + (inventario[color] || 0),
              0
            );

            return (
              <article
                key={producto.id}
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
              >
                <header className="flex items-start justify-between gap-4 border-b border-zinc-800 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-white">
                      {producto.nombre}
                    </h3>
                    <p className="mt-1 text-sm text-zinc-400">
                      {producto.categoria} · {producto.precio}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-200">
                    <PackageCheck className="h-3.5 w-3.5 text-blue-400" />
                    {totalDisponible} en stock
                  </span>
                </header>

                <div className="space-y-3 p-4">
                  {colores.length === 0 ? (
                    <p className="text-sm text-zinc-500">
                      Agrega colores desde la edición del producto para
                      administrar sus existencias.
                    </p>
                  ) : (
                    colores.map((color, index) => {
                      const variantKey = `${producto.id}:${color}`;
                      const disponible = inventario[color] || 0;
                      return (
                        <div
                          key={`${producto.id}-${color}`}
                          className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="font-medium text-zinc-200">{color}</p>
                              <p className="mt-0.5 text-xs text-zinc-500">
                                {disponible > 0
                                  ? `${disponible} disponible(s)`
                                  : "Agotado"}
                              </p>
                            </div>
                            <label className="flex items-center gap-2 text-xs text-zinc-400">
                              Existencias
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={borrador[color] ?? 0}
                                onChange={(event) =>
                                  updateStock(
                                    producto.id,
                                    color,
                                    event.target.value
                                  )
                                }
                                aria-label={`Existencias de ${producto.nombre}, color ${color}`}
                                className="w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                              />
                            </label>
                          </div>

                          <div className="mt-3 flex items-center justify-end gap-2 border-t border-zinc-800 pt-3">
                            <label className="sr-only" htmlFor={`sale-${index}-${producto.id}`}>
                              Cantidad vendida de {color}
                            </label>
                            <input
                              id={`sale-${index}-${producto.id}`}
                              type="number"
                              min="1"
                              step="1"
                              value={saleQuantities[variantKey] ?? 1}
                              onChange={(event) =>
                                setSaleQuantities((current) => ({
                                  ...current,
                                  [variantKey]: event.target.value,
                                }))
                              }
                              className="w-20 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={
                                sellingVariant === variantKey || disponible < 1
                              }
                              onClick={() =>
                                confirmSale(producto, color, variantKey)
                              }
                              className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              {sellingVariant === variantKey
                                ? "Confirmando..."
                                : "Confirmar venta"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                  {colores.length > 0 && (
                    <button
                      type="button"
                      disabled={savingProductId === producto.id}
                      onClick={() => saveInventory(producto)}
                      className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
                    >
                      {savingProductId === producto.id
                        ? "Guardando..."
                        : "Guardar existencias"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
