import { Fragment, useState } from "react";
import { Package, Pencil, ShoppingBag } from "lucide-react";

function getProductStock(product) {
  return (product.colores || []).reduce((total, color) => {
    const quantity = product.inventario?.[color] ?? 0;
    return total + (Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

export default function AdminInventory({
  productos,
  onEditProduct,
  onRegisterSale,
}) {
  const [saleQuantities, setSaleQuantities] = useState({});
  const [expandedProductId, setExpandedProductId] = useState(null);
  const [sellingVariant, setSellingVariant] = useState("");
  const [error, setError] = useState("");

  async function confirmSale(product, color, variantKey) {
    const quantity = Number(saleQuantities[variantKey] ?? 1);
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setError("La cantidad de la venta debe ser un entero mayor que cero.");
      return;
    }

    if (!window.confirm(
      `¿Confirmar la venta de ${quantity} unidad(es) de ${product.nombre} (${color})?`
    )) {
      return;
    }

    setSellingVariant(variantKey);
    setError("");
    try {
      await onRegisterSale(product.id, color, quantity);
      setSaleQuantities((current) => ({ ...current, [variantKey]: 1 }));
    } catch (saleError) {
      setError(saleError.message);
    } finally {
      setSellingVariant("");
    }

  }

  return (
    <section>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Inventario
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Productos, categorías y existencias por color
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {productos.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-12 text-center text-sm text-zinc-500">
          Todavía no hay productos para administrar.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200">
          <table className="w-full min-w-[42rem] border-collapse text-left">
            <thead className="bg-zinc-50">
              <tr className="border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                <th scope="col" className="px-3 py-2.5">
                  Producto
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Categoría
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Existencia
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {productos.map((product) => {
                const colors = product.colores || [];
                const totalStock = getProductStock(product);
                const isSaleExpanded = expandedProductId === product.id;

                return (
                  <Fragment key={product.id}>
                    <tr className="hover:bg-zinc-50/80">
                      <td className="px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-3">
                          {product.imagen ? (
                            <img
                              src={product.imagen}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg border border-zinc-200 object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-400">
                              <Package className="h-4 w-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-zinc-900">
                              {product.nombre}
                            </p>
                            <p className="mt-0.5 text-[11px] text-zinc-500">
                              Código: {product.id}
                              {product.etiqueta && ` · ${product.etiqueta}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-zinc-600">
                        {product.categoria}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-sm font-semibold text-zinc-800">
                          {totalStock} unidades
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {colors.length > 0
                            ? colors
                                .map(
                                  (color) =>
                                    `${color}: ${product.inventario?.[color] ?? 0}`
                                )
                                .join(" · ")
                            : "Sin variantes"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            aria-label={`Editar ${product.nombre}`}
                            title="Editar producto"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={colors.length === 0}
                            onClick={() =>
                              setExpandedProductId((current) =>
                                current === product.id ? null : product.id
                              )
                            }
                            aria-expanded={isSaleExpanded}
                            aria-label={`Registrar venta de ${product.nombre}`}
                            title="Registrar venta"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ShoppingBag className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isSaleExpanded && (
                      <tr>
                        <td
                          colSpan={4}
                          className="bg-zinc-50 px-4 py-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-2">
                            {colors.map((color) => {
                              const variantKey = `${product.id}:${color}`;
                              const available =
                                product.inventario?.[color] ?? 0;

                              return (
                                <div
                                  key={variantKey}
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-zinc-800">
                                      {color}
                                    </p>
                                    <p className="text-xs text-zinc-500">
                                      {available} disponible(s)
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <label
                                      className="sr-only"
                                      htmlFor={`sale-${product.id}-${colors.indexOf(color)}`}
                                    >
                                      Cantidad vendida de {product.nombre} ({color})
                                    </label>
                                    <input
                                      id={`sale-${product.id}-${colors.indexOf(color)}`}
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
                                      className="w-16 rounded-lg border border-zinc-300 px-2 py-1.5 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      disabled={
                                        sellingVariant === variantKey ||
                                        available < 1
                                      }
                                      onClick={() =>
                                        confirmSale(product, color, variantKey)
                                      }
                                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {sellingVariant === variantKey
                                        ? "Confirmando..."
                                        : "Vender"}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
