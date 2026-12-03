import { Lock } from "lucide-react";

export default function AdminLogin({
  username,
  onUsernameChange,
  password,
  onPasswordChange,
  error,
  loading = false,
  onSubmit,
}) {
  return (
    <div className="min-h-screen bg-white text-zinc-900 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm bg-white border border-zinc-200 rounded-2xl p-8 space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-600">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">3Depot Admin</h1>
            <p className="text-xs text-zinc-500">Gestión de catálogo 3D</p>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-500 block mb-1.5">
            Usuario
          </label>
          <input
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="admin"
            disabled={loading}
            className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-60"
            required
          />
        </div>

        <div>
          <label className="text-xs text-zinc-500 block mb-1.5">
            Contraseña
          </label>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="••••••••••••"
            disabled={loading}
            className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-60"
            required
          />
          {error && (
            <p role="alert" className="text-red-600 text-xs mt-1.5">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-700 disabled:opacity-70 font-semibold text-sm text-white transition-colors cursor-pointer"
        >
          {loading ? "Verificando..." : "Entrar al Dashboard"}
        </button>
      </form>
    </div>
  );
}