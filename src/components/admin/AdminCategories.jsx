import { Trash2 } from "lucide-react";

export default function AdminCategories({
  categorias,
  nuevaCat,
  onNuevaCatChange,
  onAdd,
  onDelete,
}) {
  return (
    <section className="max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
      <h2 className="text-lg font-bold mb-4">Gestionar Categorías</h2>
      <form onSubmit={onAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={nuevaCat}
          onChange={(e) => onNuevaCatChange(e.target.value)}
          placeholder="Ej. Repuestos Industriales"
          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold"
        >
          Agregar
        </button>
      </form>

      <ul className="space-y-2">
        {categorias.map((cat) => (
          <li
            key={cat}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800/80 text-sm"
          >
            <span>{cat}</span>
            {cat !== "Todos" && (
              <button
                onClick={() => onDelete(cat)}
                className="text-zinc-400 hover:text-red-400"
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
