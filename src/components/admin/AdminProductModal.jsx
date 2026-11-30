import { Upload, X} from "lucide-react";
import { COLOR_OPTIONS, resolveColorSwatch } from "../../utils/colors";

export default function AdminProductModal({
  formProd,
  categorias,
  onChange,
  onFileUpload,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-3">
          <h3 className="text-lg font-bold text-white">
            {formProd.id ? "Editar Producto" : "Nuevo Producto"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            title="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800/80 text-zinc-300 transition-all hover:border-zinc-600 hover:bg-zinc-700 hover:text-white active:scale-95 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Nombre</label>
            <input
              type="text"
              required
              value={formProd.nombre}
              onChange={(e) => onChange("nombre", e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Categoría
            </label>
            <select
              value={formProd.categoria}
              onChange={(e) => onChange("categoria", e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            >
              {categorias
                .filter((c) => c !== "Todos")
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Filamento
            </label>
            <input
              type="text"
              required
              placeholder="PLA Matte Negro"
              value={formProd.material}
              onChange={(e) => onChange("material", e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Precio</label>
            <input
              type="text"
              required
              placeholder="RD$ 850"
              value={formProd.precio}
              onChange={(e) => onChange("precio", e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Descuento (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              required
              value={formProd.descuento ?? 0}
              onChange={(e) =>
                onChange(
                  "descuento",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-zinc-500">
              Usa 0 para quitar el descuento.
            </p>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            Imagen (URL o subir archivo)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              placeholder="https://..."
              value={formProd.imagen}
              onChange={(e) => onChange("imagen", e.target.value)}
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <label className="cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium">
              <Upload className="w-4 h-4" /> Subir
              <input
                type="file"
                accept="image/*"
                onChange={onFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Dimensiones
            </label>
            <input
              type="text"
              placeholder="22cm x 11cm x 10cm"
              value={formProd.dimensiones}
              onChange={(e) => onChange("dimensiones", e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">
              Colores disponibles (asigna stock en Inventario)
            </label>
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 sm:grid-cols-2">
              {[
                ...COLOR_OPTIONS,
                ...formProd.colores
                  .filter(
                    (color) =>
                      !COLOR_OPTIONS.some((option) => option.name === color)
                  )
                  .map((name) => ({
                    name,
                    swatch: resolveColorSwatch(name),
                  })),
              ].map(({ name, swatch }) => {
                const checked = formProd.colores.includes(name);
                return (
                  <label
                    key={name}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onChange(
                          "colores",
                          checked
                            ? formProd.colores.filter((color) => color !== name)
                            : [...formProd.colores, name]
                        )
                      }
                      className="accent-blue-500"
                    />
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                      style={{ background: swatch }}
                    />
                    <span>{name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            Descripción
          </label>
          <textarea
            rows={3}
            value={formProd.descripcion}
            onChange={(e) => onChange("descripcion", e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 text-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold"
          >
            Guardar Producto
          </button>
        </div>
      </form>
    </div>
  );
}
