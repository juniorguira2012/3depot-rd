import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  KeyRound,
  Layers,
  Mail,
  Megaphone,
  PackageCheck,
  Settings,
  Tag,
  Users,
} from "lucide-react";

const NAV_GROUPS = [
  {
    title: "GENERAL",
    items: [{ id: "inicio", label: "Panel Principal", Icon: LayoutDashboard }],
  },
  {
    title: "TIENDA",
    items: [
      { id: "productos", label: "Productos", Icon: Layers },
      { id: "inventario", label: "Inventario", Icon: PackageCheck },
      { id: "pedidos", label: "Pedidos", Icon: ClipboardList },
      { id: "categorias", label: "Categorías", Icon: Tag },
      { id: "anuncios", label: "Anuncios", Icon: Megaphone },
      { id: "empresas", label: "Empresas", Icon: Building2 },
    ],
  },
  {
    title: "ADMINISTRACIÓN",
    items: [
      { id: "config", label: "Configuración Sitio", Icon: Settings },
      { id: "correo", label: "Correo SMTP", Icon: Mail, ownerOnly: true },
      { id: "cuenta", label: "Mi cuenta", Icon: KeyRound },
      { id: "usuarios", label: "Usuarios", Icon: Users, ownerOnly: true },
    ],
  },
];

export default function AdminTabs({
  tab,
  onTabChange,
  productosCount,
  categoriasCount,
  isOwner,
}) {
  function getBadge(id) {
    if (id === "productos" && typeof productosCount === "number") {
      return productosCount;
    }
    if (id === "categorias" && typeof categoriasCount === "number") {
      return categoriasCount;
    }
    return null;
  }

  return (
    <aside
      aria-label="Secciones de administración"
      className="w-full shrink-0 rounded-2xl border border-zinc-200 bg-white p-4 lg:w-64"
    >
      <div className="mb-5 border-b border-zinc-200 pb-4">
        <p className="text-base font-bold tracking-tight text-zinc-900">
          3Depot RD
        </p>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          Administración
        </p>
      </div>

      <div className="space-y-6" role="tablist" aria-orientation="vertical">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            ({ ownerOnly }) => !ownerOnly || isOwner
          );
          if (!visibleItems.length) return null;

          return (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                {group.title}
              </p>

              <div className="flex flex-col gap-1">
                {visibleItems.map(({ id, label, Icon }) => {
                  const isActive = tab === id;
                  const badge = getBadge(id);

                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      id={`admin-tab-${id}`}
                      aria-selected={isActive}
                      aria-controls="admin-section-panel"
                      onClick={() => onTabChange(id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? "bg-blue-600/15 text-blue-600 font-semibold"
                          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-4 w-4 ${
                            isActive ? "text-blue-600" : "text-zinc-500"
                          }`}
                        />
                        <span>{label}</span>
                      </span>

                      {badge !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            isActive
                              ? "bg-blue-600 text-white"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}