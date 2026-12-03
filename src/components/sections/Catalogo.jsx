import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import ProductCard from "../ui/ProductCard";
import ProductModal from "../ui/ProductModal";

const ITEMS_POR_PAGINA = 4;

export default function Catalogo({
  categorias = [],
  productos = [],
  onAddToCart,
  getCartQuantity = () => 0,
}) {
  const [categoriaActiva, setCategoriaActiva] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [paginaActual, setPaginaActual] = useState(1);

  const categoriasVisibles = [
    "Todos",
    ...categorias.filter((categoria) => categoria !== "Todos"),
  ];

  const productosFiltrados = productos.filter((item) => {
    const coincideCategoria =
      categoriaActiva === "Todos" || item.categoria === categoriaActiva;
    const termino = busqueda.trim().toLowerCase();
    const coincideBusqueda =
      !termino ||
      (item.nombre || "").toLowerCase().includes(termino) ||
      (item.material || "").toLowerCase().includes(termino) ||
      (item.descripcion || "").toLowerCase().includes(termino);
    return coincideCategoria && coincideBusqueda;
  });
  const maxUnidadesVendidas = productos.reduce(
    (max, product) => Math.max(max, Number(product.unidadesVendidas) || 0),
    0
  );

  const totalPaginas = Math.max(
    1,
    Math.ceil(productosFiltrados.length / ITEMS_POR_PAGINA)
  );

  useEffect(() => {
    setPaginaActual(1);
  }, [categoriaActiva, busqueda]);

  useEffect(() => {
    if (paginaActual > totalPaginas) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const productosVisibles = productosFiltrados.slice(
    inicio,
    inicio + ITEMS_POR_PAGINA
  );

  function cambiarPagina(nuevaPagina) {
    const paginaSegura = Math.min(Math.max(1, nuevaPagina), totalPaginas);
    setPaginaActual(paginaSegura);
    document
      .getElementById("catalogo")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleAddToCart(producto, color) {
    onAddToCart(producto, color);
    setProductoSeleccionado(null);
  }

  function handleQuickAdd(producto) {
    const colores = Array.isArray(producto.colores) ? producto.colores : [];
    if (colores.length === 1) {
      onAddToCart(producto, colores[0]);
      return;
    }

    setProductoSeleccionado(producto);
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
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda("")}
              className="text-xs text-zinc-400 hover:text-zinc-700 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Filtros por categoría */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8">
        {categoriasVisibles.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoriaActiva(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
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
        <>
          <div className="flex items-center justify-between text-xs text-zinc-500 mb-4">
            <span>
              Mostrando {inicio + 1}–
              {Math.min(inicio + productosVisibles.length, productosFiltrados.length)}{" "}
              de {productosFiltrados.length} productos
            </span>
            <span>
              Página {paginaActual} de {totalPaginas}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {productosVisibles.map((producto) => (
              <ProductCard
                key={producto.id}
                producto={producto}
                isTopSeller={
                  maxUnidadesVendidas > 0 &&
                  Number(producto.unidadesVendidas) === maxUnidadesVendidas
                }
                onSelect={setProductoSeleccionado}
                onQuickAdd={handleQuickAdd}
              />
            ))}
          </div>

          {totalPaginas > 1 && (
            <div className="mt-10 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={paginaActual <= 1}
                onClick={() => cambiarPagina(paginaActual - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-100 text-zinc-700 text-sm font-medium border border-zinc-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>

              <span className="text-sm font-medium text-zinc-600">
                Página {paginaActual} de {totalPaginas}
              </span>

              <button
                type="button"
                disabled={paginaActual >= totalPaginas}
                onClick={() => cambiarPagina(paginaActual + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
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