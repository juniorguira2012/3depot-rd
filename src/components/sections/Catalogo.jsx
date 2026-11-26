import { useState } from "react";
import { Search } from "lucide-react";
import ProductCard from "../ui/ProductCard";
import ProductModal from "../ui/ProductModal";

export default function Catalogo({
  categorias = [],
  productos = [],
  onAddToCart,
  getCartQuantity,
}) {
  const [categoriaActiva, setCategoriaActiva] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);

  const categoriasVisibles = [
    "Todos",
    ...categorias.filter((categoria) => categoria !== "Todos"),
  ];

  const productosFiltrados = productos.filter((item) => {
    const coincideCategoria =
      categoriaActiva === "Todos" || item.categoria === categoriaActiva;
    const coincideBusqueda =
      (item.nombre || "").toLowerCase().includes(busqueda.toLowerCase()) ||
      (item.material || "").toLowerCase().includes(busqueda.toLowerCase());
    return coincideCategoria && coincideBusqueda;
  });

  function handleAddToCart(producto, color) {
    onAddToCart(producto, color);
    setProductoSeleccionado(null);
  }

  return (
    <section
      id="catalogo"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-600 tracking-tight">
            Nuestro Catálogo
          </h2>
          <p className="text-zinc-500 mt-2">
            Selecciona una pieza para ver detalles de filamento, medidas y
            disponibilidad.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar pieza o filamento..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full bg-white border border-zinc-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-700 placeholder-zinc-400 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
      </div>

      {/* Filtros por categoría */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8">
        {categoriasVisibles.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoriaActiva(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              categoriaActiva === cat
                ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                : "bg-zinc-100 text-zinc-600 hover:text-zinc-800 hover:bg-zinc-200 border border-zinc-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid de Productos */}
      {productosFiltrados.length === 0 ? (
        <div className="text-center py-20 bg-zinc-50 rounded-2xl border border-zinc-200">
          <p className="text-zinc-500">
            No encontramos productos con ese filtro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productosFiltrados.map((producto) => (
            <ProductCard
              key={producto.id}
              producto={producto}
              onSelect={setProductoSeleccionado}
            />
          ))}
        </div>
      )}

      <ProductModal
        key={productoSeleccionado?.id ?? "cerrado"}
        producto={productoSeleccionado}
        onClose={() => setProductoSeleccionado(null)}
        onAddToCart={handleAddToCart}
        getCartQuantity={getCartQuantity}
      />
    </section>
  );
}