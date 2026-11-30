import { useState } from "react";
import { Megaphone, Plus, Save, Trash2 } from "lucide-react";

export default function AdminAnnouncements({
  initialAnnouncements = [],
  onSave,
}) {
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateAnnouncement(index, changes) {
    setAnnouncements((current) =>
      current.map((announcement, announcementIndex) =>
        announcementIndex === index
          ? { ...announcement, ...changes }
          : announcement
      )
    );
  }

  function addAnnouncement() {
    setAnnouncements((current) => [
      ...current,
      { texto: "", activo: true },
    ]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanedAnnouncements = announcements.map((announcement) => ({
      texto: announcement.texto.trim(),
      activo: announcement.activo,
    }));

    if (cleanedAnnouncements.some((announcement) => !announcement.texto)) {
      setError("Completa el texto de cada anuncio o elimínalo.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSave(cleanedAnnouncements);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudieron guardar los anuncios."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
    >
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Megaphone className="h-5 w-5 text-blue-400" />
          Cinta de anuncios
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Administra los textos que se desplazan debajo del menú del sitio.
        </p>
      </div>

      <div className="space-y-3">
        {announcements.map((announcement, index) => (
          <div
            key={index}
            className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center"
          >
            <label className="sr-only" htmlFor={`announcement-${index}`}>
              Texto del anuncio {index + 1}
            </label>
            <input
              id={`announcement-${index}`}
              type="text"
              maxLength={180}
              value={announcement.texto}
              onChange={(event) =>
                updateAnnouncement(index, { texto: event.target.value })
              }
              placeholder="Ej.: Envíos disponibles a todo el país"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
            <label className="inline-flex shrink-0 items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={announcement.activo}
                onChange={(event) =>
                  updateAnnouncement(index, { activo: event.target.checked })
                }
                className="h-4 w-4 accent-blue-500"
              />
              Activo
            </label>
            <button
              type="button"
              onClick={() =>
                setAnnouncements((current) =>
                  current.filter(
                    (_, announcementIndex) => announcementIndex !== index
                  )
                )
              }
              aria-label={`Eliminar anuncio ${index + 1}`}
              className="inline-flex shrink-0 items-center justify-center rounded-lg p-2 text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={addAnnouncement}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agregar anuncio
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Guardando..." : "Guardar anuncios"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
