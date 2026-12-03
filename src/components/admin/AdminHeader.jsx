import { LogOut } from "lucide-react";

export default function AdminHeader({ user, onLogout }) {
  return (
    <header className="border-b border-zinc-200 bg-white backdrop-blur-md sticky top-0 z-30">
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="font-black text-lg tracking-tight">
            3<span className="text-blue-500">Depot</span>{" "}
            <span className="text-xs font-semibold uppercase tracking-wider bg-blue-600/20 text-blue-600 border border-blue-500/30 px-2.5 py-0.5 rounded-full">
              Admin
            </span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-xs text-zinc-500 sm:inline">
            {user?.displayName || user?.username}
          </span>
          <a
            href="/"
            className="text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            Ver tienda →
          </a>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-xs bg-zinc-100 hover:bg-zinc-200 px-3 py-2 rounded-lg text-zinc-700"
          >
            <LogOut className="w-3.5 h-3.5" /> Salir
          </button>
        </div>
      </div>
    </header>
  );
}
