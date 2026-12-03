import { useState } from "react";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { formatPrice, getDiscountedPriceCents } from "../../utils/pricing";

function isProductAvailable(product) {
  return (product.colores || []).some(
    (color) =>
      Number.isSafeInteger(product.inventario?.[color]) &&
      product.inventario[color] > 0
  );
}

function getProductPrice(product) {
  const discount = Number(product.descuento) || 0;
  if (discount <= 0) return null;

  const discountedPrice = getDiscountedPriceCents(product.precio, discount);
  return discountedPrice === null ? null : formatPrice(discountedPrice);
}

export default function AdminProducts({
  productos,
  onCreate,
  onEdit,
  onDelete,
}) {
  const [busqueda, setBusqueda] = useState("");
  const searchTerm = busqueda.trim().toLocaleLowerCase();
  const filteredProducts = productos.filter((product) =>
    [
      product.nombre,
      product.id,
      product.categoria,
      product.material,
    ].some((value) =>
      String(value ?? "")
        .toLocaleLowerCase()
        .includes(searchTerm)
    )
  );

  return (
    <section>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Productos
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Todos los productos</p>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-500">
          <span className="font-semibold text-zinc-800">
            {productos.length}
          </span>{" "}
          {productos.length === 1
            ? "producto registrado"
            : "productos registrados"}
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative block sm:w-64">
            <span className="sr-only">Buscar productos</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar productos..."
              className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-sm text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-blue-500"
            />
          </label>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nuevo Producto
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200">
        <table className="w-full min-w-[45rem] border-collapse text-left">
          <thead className="bg-zinc-50">
            <tr className="border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              <th scope="col" className="px-3 py-2.5">
                Productos
              </th>
              <th scope="col" className="px-3 py-2.5">
                Categoría
              </th>
              <th scope="col" className="px-3 py-2.5">
                Precio
              </th>
              <th scope="col" className="px-3 py-2.5">
                Estado
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 bg-white">
            {filteredProducts.map((product) => {
              const available = isProductAvailable(product);
              const discountedPrice = getProductPrice(product);

              return (
                <tr key={product.id} className="hover:bg-zinc-50/80">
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
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-600">
                    {product.categoria}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-zinc-800">
                    {discountedPrice ? (
                      <span className="flex flex-col">
                        <span>{discountedPrice}</span>
                        <span className="text-[11px] font-normal text-zinc-400 line-through">
                          {product.precio}
                        </span>
                      </span>
                    ) : (
                      product.precio
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${
                        available
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {available ? "Disponible" : "No disponible"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(product)}
                        aria-label={`Editar ${product.nombre}`}
                        title="Editar"
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(product.id)}
                        aria-label={`Eliminar ${product.nombre}`}
                        title="Eliminar"
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredProducts.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-zinc-500"
                >
                  {productos.length === 0
                    ? "Todavía no hay productos registrados."
                    : "No se encontraron productos con esa búsqueda."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
