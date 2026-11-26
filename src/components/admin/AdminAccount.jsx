import { useState } from "react";
import { changeAdminPassword } from "../../services/catalogApi";

export default function AdminAccount({ onPasswordChanged }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword !== confirmPassword) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }

    setSaving(true);
    try {
      const { token } = await changeAdminPassword(currentPassword, newPassword);
      onPasswordChanged(token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Contraseña actualizada. Las otras sesiones se cerraron.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo cambiar la contraseña."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <div>
        <h2 className="text-lg font-bold">Mi cuenta</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Cambia tu contraseña. Las contraseñas deben tener al menos 12 caracteres.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-xs text-zinc-400">
            Contraseña actual
          </span>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-zinc-400">
            Nueva contraseña
          </span>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={12}
            maxLength={1024}
            required
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-zinc-400">
            Confirmar nueva contraseña
          </span>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={12}
            maxLength={1024}
            required
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? "Actualizando..." : "Cambiar contraseña"}
        </button>
      </form>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {success && <p role="status" className="text-sm text-emerald-400">{success}</p>}
    </section>
  );
}
