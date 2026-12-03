import { Trash2 } from "lucide-react";

export default function AdminCategories({
  categorias,
  nuevaCat,
  onNuevaCatChange,
  onAdd,
  onDelete,
}) {
  return (
    <section className="max-w-xl bg-white border border-zinc-200 rounded-2xl p-6">
      <h2 className="text-lg font-bold mb-4">Gestionar Categorías</h2>
      <form onSubmit={onAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={nuevaCat}
          onChange={(e) => onNuevaCatChange(e.target.value)}
          placeholder="Ej. Repuestos Industriales"
          className="flex-1 bg-white border border-zinc-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white"
        >
          Agregar
        </button>
      </form>

      <ul className="space-y-2">
        {categorias.map((cat) => (
          <li
            key={cat}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-white border border-zinc-200 text-sm"
          >
            <span>{cat}</span>
            {cat !== "Todos" && (
              <button
                onClick={() => onDelete(cat)}
                className="text-zinc-500 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
