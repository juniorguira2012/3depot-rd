import { useState } from "react";
import { Save, Upload } from "lucide-react";
import { uploadImagen } from "../../services/catalogApi";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function resolvePreviewUrl(url) {
  if (!url) return "";
  if (url.startsWith("/uploads/")) return `${API_URL}${url}`;
  return url;
}

const CONFIG_FIELDS = [
  { key: "nombre", label: "Nombre de la Marca" },
  { key: "logoUrl", label: "URL Logo (/logo-3depot.png o URL/Upload)" },
  { key: "instagramUser", label: "Usuario de Instagram" },
  { key: "instagramUrl", label: "URL Perfil Instagram" },
  { key: "instagramDmUrl", label: "URL Directa DM Instagram" },
  { key: "whatsappUrl", label: "Número de WhatsApp o enlace wa.me" },
  {
    key: "videoHeroUrl",
    label: "URL Video/GIF Hero (/promo.mp4, /promo.gif o YouTube)",
  },
  { key: "posterHeroUrl", label: "URL Imagen Poster Hero" },
];

export default function AdminSiteConfig({ config, onConfigChange, onSave }) {
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function handleLogoFile(e) {
    const input = e.currentTarget;
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoUploadError("");
    try {
      setUploadingLogo(true);
      const { url } = await uploadImagen(file);
      if (!url) throw new Error("El servidor no devolvió la URL del logo.");
      onConfigChange("logoUrl", url);
    } catch (err) {
      setLogoUploadError(
        err instanceof Error ? err.message : "No se pudo subir el logo."
      );
    } finally {
      setUploadingLogo(false);
      input.value = "";
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaveError("");
    setSaving(true);
    try {
      await onSave(e);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la configuración."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
    >
      <h2 className="text-lg font-bold">
        Configuración General (SITE_CONFIG)
      </h2>

      <div className="space-y-4">
        {CONFIG_FIELDS.map((field) => (
          <div key={field.key}>
            <label className="text-xs text-zinc-500 block mb-1">
              {field.label}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={config?.[field.key] || ""}
                placeholder={
                  field.key === "whatsappUrl"
                    ? "Ej.: 8091234567 o https://wa.me/18091234567"
                    : undefined
                }
                onChange={(e) => onConfigChange(field.key, e.target.value)}
                className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
              {field.key === "logoUrl" && (
                <>
                  <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-medium cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <span>
                      {uploadingLogo ? "Subiendo..." : "Subir / Cambiar"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFile}
                      className="hidden"
                      disabled={uploadingLogo}
                    />
                  </label>
                  {config?.logoUrl && (
                    <img
                      src={resolvePreviewUrl(config.logoUrl)}
                      alt="Vista previa del logo"
                      className="h-10 w-16 rounded-lg bg-white border border-zinc-200 object-contain p-1"
                    />
                  )}
                </>
              )}
            </div>
            {field.key === "logoUrl" && logoUploadError && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {logoUploadError}
              </p>
            )}
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={saving || uploadingLogo}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Save className="w-4 h-4" /> {saving ? "Guardando..." : "Guardar Cambios"}
      </button>
      {saveError && (
        <p role="alert" className="text-xs text-red-600">
          {saveError}
        </p>
      )}
    </form>
  );
}