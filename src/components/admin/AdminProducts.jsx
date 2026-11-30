import { Pencil, Plus, Trash2 } from "lucide-react";
import { formatPrice, getDiscountedPriceCents } from "../../utils/pricing";

export default function AdminProducts({
  productos,
  onCreate,
  onEdit,
  onDelete,
}) {
  return (
    <section>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Catálogo de Piezas 3D</h2>
        <button
          onClick={onCreate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Nuevo Producto
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {productos.map((prod) => (
          <div
            key={prod.id}
            className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <img
                src={prod.imagen}
                alt={prod.nombre}
                className="w-full h-44 object-cover bg-zinc-800"
              />
              <div className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-xs text-blue-400 font-semibold">
                    {prod.categoria}
                  </span>
                  <span className="text-xs bg-zinc-800 px-2 py-0.5 rounded text-zinc-300">
                    {prod.material}
                  </span>
                </div>
                <h3 className="font-bold text-white mt-1">{prod.nombre}</h3>
                {Number(prod.descuento) > 0 ? (
                  <div className="mt-1">
                    <p className="text-xs text-zinc-500 line-through">
                      {prod.precio}
                    </p>
                    <p className="text-blue-400 font-extrabold">
                      {formatPrice(
                        getDiscountedPriceCents(prod.precio, prod.descuento)
                      )}{" "}
                      <span className="text-xs text-emerald-400">
                        -{prod.descuento}%
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="text-blue-400 font-extrabold mt-1">
                    {prod.precio}
                  </p>
                )}
              </div>
            </div>

            <div className="px-4 py-3 border-t border-zinc-800 flex justify-end gap-2">
              <button
                onClick={() => onEdit(prod)}
                className="p-2 rounded-lg bg-zinc-800 hover:bg-blue-600 text-zinc-200 hover:text-white transition-colors"
                title="Editar"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(prod.id)}
                className="p-2 rounded-lg bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white transition-colors"
                title="Eliminar"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
