import { LogOut } from "lucide-react";

export default function AdminHeader({ user, onLogout }) {
  return (
    <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-black text-lg tracking-tight">
            3<span className="text-blue-500">Depot</span>{" "}
            <span className="text-xs font-semibold uppercase tracking-wider bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-full">
              Admin
            </span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden text-xs text-zinc-400 sm:inline">
            {user?.displayName || user?.username}
          </span>
          <a
            href="/"
            className="text-xs text-zinc-400 hover:text-white transition-colors"
          >
            Ver tienda →
          </a>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg text-zinc-200"
          >
            <LogOut className="w-3.5 h-3.5" /> Salir
          </button>
        </div>
      </div>
    </header>
  );
}
