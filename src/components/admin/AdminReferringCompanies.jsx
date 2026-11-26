import { useState } from "react";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { uploadImagen } from "../../services/catalogApi";
import { resolveMediaUrl } from "../../utils/media";

export default function AdminReferringCompanies({
  initialCompanies = [],
  onSave,
}) {
  const [companies, setCompanies] = useState(initialCompanies);
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateCompany(index, changes) {
    setCompanies((current) =>
      current.map((company, companyIndex) =>
        companyIndex === index ? { ...company, ...changes } : company
      )
    );
  }

  function addCompany() {
    setCompanies((current) => [...current, { nombre: "", logoUrl: "" }]);
  }

  async function handleLogoUpload(index, event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    setUploadingIndex(index);
    try {
      const { url } = await uploadImagen(file);
      if (!url) throw new Error("El servidor no devolvió la URL del logo.");
      updateCompany(index, { logoUrl: url });
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "No se pudo subir el logo."
      );
    } finally {
      setUploadingIndex(null);
      input.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanedCompanies = companies.map((company) => ({
      nombre: company.nombre.trim(),
      logoUrl: company.logoUrl.trim(),
    }));
    if (
      cleanedCompanies.some((company) => !company.nombre || !company.logoUrl)
    ) {
      setError("Completa el nombre y la URL del logo o sube una imagen.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSave(cleanedCompanies);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudieron guardar las empresas."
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
        <h2 className="text-lg font-bold">Empresas que nos recomiendan</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Agrega la URL del logo o sube una imagen para mostrarla antes del footer.
        </p>
      </div>

      <div className="space-y-4">
        {companies.map((company, index) => (
          <div
            key={`${company.nombre}-${index}`}
            className="grid gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-[1fr_auto]"
          >
            <div className="space-y-3">
              <div>
                <label
                  htmlFor={`company-name-${index}`}
                  className="mb-1 block text-xs text-zinc-400"
                >
                  Nombre de la empresa
                </label>
                <input
                  id={`company-name-${index}`}
                  type="text"
                  value={company.nombre}
                  onChange={(event) =>
                    updateCompany(index, { nombre: event.target.value })
                  }
                  placeholder="Nombre de la empresa"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`company-logo-url-${index}`}
                  className="mb-1 block text-xs text-zinc-400"
                >
                  URL del logo
                </label>
                <input
                  id={`company-logo-url-${index}`}
                  type="text"
                  value={company.logoUrl}
                  onChange={(event) =>
                    updateCompany(index, { logoUrl: event.target.value })
                  }
                  placeholder="https://... o /uploads/..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-medium hover:bg-zinc-700">
                <Upload className="h-4 w-4" />
                {uploadingIndex === index ? "Subiendo..." : "Subir / cambiar logo"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => handleLogoUpload(index, event)}
                  className="hidden"
                  disabled={uploadingIndex !== null}
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center">
              <div className="flex h-20 w-32 items-center justify-center rounded-lg border border-zinc-800 bg-white p-2">
                {company.logoUrl ? (
                  <img
                    src={resolveMediaUrl(company.logoUrl)}
                    alt={`Vista previa del logo de ${company.nombre || "empresa"}`}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-zinc-500">Sin logo</span>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setCompanies((current) =>
                    current.filter((_, companyIndex) => companyIndex !== index)
                  )
                }
                disabled={uploadingIndex !== null}
                aria-label={`Eliminar ${company.nombre || "empresa"}`}
                className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={addCompany}
          disabled={uploadingIndex !== null || saving}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agregar empresa
        </button>
        <button
          type="submit"
          disabled={saving || uploadingIndex !== null}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Guardando..." : "Guardar empresas"}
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
