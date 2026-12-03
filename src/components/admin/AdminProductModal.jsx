import { useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { COLOR_OPTIONS, resolveColorSwatch } from "../../utils/colors";
import { uploadImagen } from "../../services/catalogApi";
import { resolveMediaUrl } from "../../utils/media";

export default function AdminProductModal({
  formProd,
  categorias,
  onChange,
  onFileUpload,
  onClose,
  onSubmit,
}) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryError, setGalleryError] = useState("");

  function addGalleryUrl() {
    onChange("imagenes", [...(formProd.imagenes || []), ""]);
  }

  function updateGalleryImage(index, value) {
    onChange(
      "imagenes",
      (formProd.imagenes || []).map((image, imageIndex) =>
        imageIndex === index ? value : image
      )
    );
  }

  async function handleGalleryUpload(event) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) return;

    const currentCount = (formProd.imagenes || []).filter((image) =>
      typeof image === "string" && image.trim()
    ).length;
    if (files.length + currentCount > 10) {
      setGalleryError("Puedes agregar hasta 10 imágenes a la galería.");
      input.value = "";
      return;
    }

    setGalleryError("");
    setUploadingGallery(true);
    try {
      const uploadedImages = await Promise.all(files.map(uploadImagen));
      onChange("imagenes", [
        ...(formProd.imagenes || []),
        ...uploadedImages.map(({ url }) => url),
      ]);
    } catch (error) {
      setGalleryError(
        error instanceof Error ? error.message : "No se pudieron subir las imágenes."
      );
    } finally {
      setUploadingGallery(false);
      input.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      await onSubmit(event);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "No se pudo guardar el producto."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-3">
          <h3 className="text-lg font-bold text-zinc-900">
            {formProd.id ? "Editar Producto" : "Nuevo Producto"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            title="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100 text-zinc-600 transition-all hover:border-zinc-300 hover:bg-zinc-200 hover:text-zinc-900 active:scale-95 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Nombre</label>
            <input
              type="text"
              required
              value={formProd.nombre}
              onChange={(e) => onChange("nombre", e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Categoría
            </label>
            <select
              value={formProd.categoria}
              onChange={(e) => onChange("categoria", e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            >
              {categorias
                .filter((c) => c !== "Todos")
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Filamento
            </label>
            <input
              type="text"
              required
              placeholder="PLA Matte Negro"
              value={formProd.material}
              onChange={(e) => onChange("material", e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Etiqueta
            </label>
            <input
              type="text"
              maxLength={100}
              value={formProd.etiqueta || ""}
              onChange={(e) => onChange("etiqueta", e.target.value)}
              placeholder="Ej. Más vendido"
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-500 block mb-1">Precio</label>
            <input
              type="text"
              required
              placeholder="RD$ 850"
              value={formProd.precio}
              onChange={(e) => onChange("precio", e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Descuento (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              required
              value={formProd.descuento ?? 0}
              onChange={(e) =>
                onChange(
                  "descuento",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-zinc-500">
              Usa 0 para quitar el descuento.
            </p>
          </div>

          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Unidades vendidas
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={formProd.unidadesVendidas ?? 0}
              onChange={(e) =>
                onChange(
                  "unidadesVendidas",
                  e.target.value === "" ? "" : Number(e.target.value)
                )
              }
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-500 block mb-1">
            Imagen (URL o subir archivo)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              placeholder="https://..."
              value={formProd.imagen}
              onChange={(e) => onChange("imagen", e.target.value)}
              className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
            <label className="cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-medium">
              <Upload className="w-4 h-4" /> Subir
              <input
                type="file"
                accept="image/*"
                onChange={onFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <section className="space-y-3 rounded-xl border border-zinc-200 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-zinc-800">
                Galería de imágenes
              </h4>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                La imagen principal se muestra primero. Agrega hasta 10 adicionales.
              </p>
            </div>
            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 ${
                uploadingGallery ? "pointer-events-none opacity-60" : ""
              }`}
            >
              <Upload className="h-4 w-4" />
              {uploadingGallery ? "Subiendo..." : "Subir imágenes"}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                className="hidden"
                disabled={uploadingGallery}
              />
            </label>
          </div>

          {(formProd.imagenes || []).length > 0 && (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {(formProd.imagenes || []).map((image, index) => (
                <div
                  key={`gallery-image-${index}`}
                  className="flex min-w-0 items-center gap-2 rounded-lg bg-zinc-50 p-2"
                >
                  {image ? (
                    <img
                      src={resolveMediaUrl(image)}
                      alt={`Vista previa de imagen ${index + 1}`}
                      className="h-10 w-10 shrink-0 rounded-md border border-zinc-200 bg-white object-cover"
                    />
                  ) : (
                    <span className="h-10 w-10 shrink-0 rounded-md border border-dashed border-zinc-300 bg-white" />
                  )}
                  <input
                    type="text"
                    value={image}
                    maxLength={2048}
                    onChange={(event) =>
                      updateGalleryImage(index, event.target.value)
                    }
                    placeholder="URL de imagen adicional"
                    aria-label={`URL de imagen adicional ${index + 1}`}
                    className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-800 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        "imagenes",
                        (formProd.imagenes || []).filter(
                          (_, imageIndex) => imageIndex !== index
                        )
                      )
                    }
                    aria-label={`Eliminar imagen adicional ${index + 1}`}
                    className="shrink-0 rounded-lg p-2 text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={addGalleryUrl}
            disabled={(formProd.imagenes || []).length >= 10}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar URL
          </button>
          {galleryError && (
            <p role="alert" className="text-xs text-red-600">
              {galleryError}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Dimensiones
            </label>
            <input
              type="text"
              placeholder="22cm x 11cm x 10cm"
              value={formProd.dimensiones}
              onChange={(e) => onChange("dimensiones", e.target.value)}
              className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-1 text-xs font-medium text-zinc-600">
            Colores y existencias
          </legend>
          <p className="mb-2 text-[11px] text-zinc-500">
            Selecciona las variantes y define cuántas unidades hay de cada una.
          </p>
          <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-2">
            {[
              ...COLOR_OPTIONS,
              ...formProd.colores
                .filter(
                  (color) =>
                    !COLOR_OPTIONS.some((option) => option.name === color)
                )
                .map((name) => ({
                  name,
                  swatch: resolveColorSwatch(name),
                })),
            ].map(({ name, swatch }, index) => {
              const checked = formProd.colores.includes(name);
              const colorInputId = `product-color-${index}`;
              return (
                <div
                  key={name}
                  className={`grid grid-cols-[auto_auto_minmax(0,1fr)_6.5rem] items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                    checked
                      ? "border-blue-200 bg-blue-50/70"
                      : "border-transparent bg-white hover:border-zinc-200"
                  }`}
                >
                  <input
                    id={colorInputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const colores = checked
                        ? formProd.colores.filter((color) => color !== name)
                        : [...formProd.colores, name];
                      const inventario = { ...formProd.inventario };
                      if (checked) {
                        delete inventario[name];
                      } else {
                        inventario[name] = 0;
                      }
                      onChange("colores", colores);
                      onChange("inventario", inventario);
                    }}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <label
                    htmlFor={colorInputId}
                    className="flex min-w-0 cursor-pointer items-center gap-2"
                  >
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                      style={{ background: swatch }}
                    />
                    <span className="truncate text-xs font-medium text-zinc-700">
                      {name}
                    </span>
                  </label>
                  <label
                    htmlFor={`product-stock-${index}`}
                    className="text-[10px] text-zinc-500"
                  >
                    Cantidad
                  </label>
                  <input
                    id={`product-stock-${index}`}
                    type="number"
                    min="0"
                    step="1"
                    value={formProd.inventario?.[name] ?? 0}
                    disabled={!checked}
                    onChange={(e) =>
                      onChange("inventario", {
                        ...formProd.inventario,
                        [name]:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    aria-label={`Existencias de ${name}`}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-900 focus:border-blue-500 focus:outline-none disabled:bg-zinc-100 disabled:text-zinc-400"
                  />
                </div>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label className="text-xs text-zinc-500 block mb-1">
            Descripción
          </label>
          <textarea
            rows={3}
            value={formProd.descripcion}
            onChange={(e) => onChange("descripcion", e.target.value)}
            className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-sm"
          />
        </div>

        {saveError && (
          <p role="alert" className="text-sm text-red-600">
            {saveError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-zinc-100 text-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar Producto"}
          </button>
        </div>
      </form>
    </div>
  );
}
