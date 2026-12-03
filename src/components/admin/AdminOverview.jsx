import {
  ArrowRight,
  Boxes,
  CalendarDays,
  Package,
  Plus,
  Tag,
  TriangleAlert,
} from "lucide-react";

function getProductStock(product) {
  return (product.colores || []).reduce((total, color) => {
    const quantity = Number(product.inventario?.[color] ?? 0);
    return total + (Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

export default function AdminOverview({
  productos,
  categorias,
  adminUser,
  onNavigate,
  onCreateProduct,
}) {
  const productStocks = productos.map(getProductStock);
  const inventoryUnits = productStocks.reduce((total, stock) => total + stock, 0);
  const activeCategories = categorias.filter((category) => category !== "Todos");
  const lowInventoryProducts = productStocks.filter((stock) => stock <= 3).length;
  const recentProducts = productos.slice(0, 4);
  const currentDate = new Intl.DateTimeFormat("es-DO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const displayName = adminUser?.displayName || "Administrador";

  const metrics = [
    {
      label: "Productos en catálogo",
      value: productos.length,
      Icon: Package,
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      label: "Unidades en inventario",
      value: inventoryUnits,
      Icon: Boxes,
      iconClass: "bg-sky-50 text-sky-600",
    },
    {
      label: "Categorías activas",
      value: activeCategories.length,
      Icon: Tag,
      iconClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Inventario bajo",
      value: lowInventoryProducts,
      Icon: TriangleAlert,
      iconClass: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Panel Principal
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Administración de la tienda
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-500 sm:text-right">
          <CalendarDays className="h-4 w-4 shrink-0 text-blue-600" />
          <span className="capitalize">{currentDate}</span>
        </div>
      </header>

      <section className="flex flex-col gap-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-sm font-semibold text-blue-700">
            Resumen de tu tienda
          </p>
          <h2 className="mt-1 text-xl font-bold text-zinc-900">
            ¡Hola, {displayName}!
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Continúa administrando tus productos y el inventario.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateProduct}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Añadir productos
        </button>
      </section>

      <section
        aria-label="Métricas de la tienda"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map(({ label, value, Icon, iconClass }) => (
          <article
            key={label}
            className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-zinc-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-zinc-900">{value}</p>
              </div>
              <span className={`rounded-xl p-2.5 ${iconClass}`}>
                <Icon className="h-5 w-5" />
              </span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.9fr)]">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-zinc-900">Productos recientes</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Últimos productos agregados al catálogo
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("productos")}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Ver catálogo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {recentProducts.length > 0 ? (
            <ul className="divide-y divide-zinc-100">
              {recentProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  {product.imagen ? (
                    <img
                      src={product.imagen}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-xl border border-zinc-200 bg-zinc-50 object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-400">
                      <Package className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-zinc-800">
                      {product.nombre}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {product.categoria}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-blue-700">
                    {product.precio}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl bg-zinc-50 px-4 py-8 text-center">
              <p className="text-sm text-zinc-500">
                Aún no hay productos en el catálogo.
              </p>
              <button
                type="button"
                onClick={onCreateProduct}
                className="mt-3 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Añadir el primer producto
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="font-bold text-zinc-900">Acceso Rápido</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Continúa con tus tareas:
            </p>
          </div>
          <div className="mt-4 space-y-2">
            {[
              { label: "Gestionar Productos", tab: "productos", Icon: Package },
              { label: "Revisar Inventario", tab: "inventario", Icon: Boxes },
              { label: "Editar categoría", tab: "categorias", Icon: Tag },
            ].map(({ label, tab, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className="flex w-full items-center gap-3 rounded-xl border border-zinc-200 px-3 py-3 text-left text-sm font-medium text-zinc-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <Icon className="h-4 w-4 text-blue-600" />
                <span className="flex-1">{label}</span>
                <ArrowRight className="h-4 w-4 text-zinc-400" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
