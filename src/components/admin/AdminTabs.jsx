import {
  Building2,
  KeyRound,
  Layers,
  Megaphone,
  PackageCheck,
  Settings,
  Tag,
  Users,
} from "lucide-react";

const TABS = [
  { id: "productos", label: "Productos", Icon: Layers },
  { id: "inventario", label: "Inventario", Icon: PackageCheck },
  { id: "categorias", label: "Categorías", Icon: Tag },
  { id: "empresas", label: "Empresas", Icon: Building2 },
  { id: "anuncios", label: "Anuncios", Icon: Megaphone },
  { id: "config", label: "Configuración Sitio", Icon: Settings },
  { id: "cuenta", label: "Mi cuenta", Icon: KeyRound },
  { id: "usuarios", label: "Usuarios", Icon: Users, ownerOnly: true },
];

export default function AdminTabs({
  tab,
  onTabChange,
  productosCount,
  categoriasCount,
  isOwner,
}) {
  return (
    <div className="flex flex-wrap gap-2 mb-8">
      {TABS.filter(({ ownerOnly }) => !ownerOnly || isOwner).map(
        ({ id, label, Icon }) => (
        <button
          key={id}
          onClick={() => onTabChange(id)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            tab === id
              ? "bg-blue-600 text-white"
              : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Icon className="w-4 h-4" />
          {label}
          {id === "productos" && ` (${productosCount})`}
          {id === "categorias" && ` (${categoriasCount})`}
        </button>
        )
      )}
    </div>
  );
}
