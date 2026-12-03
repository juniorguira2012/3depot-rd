import { useEffect, useState } from "react";
import { LoaderCircle, Mail, Save, Send } from "lucide-react";
import {
  fetchAdminSmtpSettings,
  saveAdminSmtpSettings,
  sendAdminSmtpTest,
} from "../../services/catalogApi";

const EMPTY_SETTINGS = {
  host: "",
  port: 587,
  secure: false,
  username: "",
  from: "",
  passwordConfigured: false,
};

export default function AdminSmtpSettings() {
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [password, setPassword] = useState("");
  const [testRecipient, setTestRecipient] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminSmtpSettings()
      .then((data) => {
        if (active) setSettings({ ...EMPTY_SETTINGS, ...data });
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || "No se pudo cargar la configuración SMTP.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
    setError("");
    setNotice("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveAdminSmtpSettings({
        host: settings.host,
        port: Number(settings.port),
        secure: settings.secure,
        username: settings.username,
        from: settings.from,
        password,
      });
      setSettings((current) => ({ ...current, ...saved }));
      setPassword("");
      setNotice("Configuración SMTP guardada. Puedes enviar un correo de prueba.");
    } catch (saveError) {
      setError(saveError.message || "No se pudo guardar la configuración SMTP.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setError("");
    setNotice("");
    try {
      await sendAdminSmtpTest(testRecipient);
      setNotice(`Correo de prueba enviado a ${testRecipient}.`);
    } catch (testError) {
      setError(testError.message || "No se pudo enviar el correo de prueba.");
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-zinc-500">Cargando configuración de correo...</p>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h2 className="flex items-center gap-2 text-xl font-bold text-zinc-900">
          <Mail className="h-5 w-5 text-blue-600" />
          Servidor de correo SMTP
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Configura desde aquí el correo que enviará las actualizaciones de estado de los pedidos.
        </p>
      </header>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Servidor SMTP
            <input
              type="text"
              required
              maxLength={253}
              autoComplete="url"
              value={settings.host}
              onChange={(event) => updateField("host", event.target.value)}
              placeholder="smtp.ejemplo.com"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Puerto
            <input
              type="number"
              required
              min={1}
              max={65535}
              value={settings.port}
              onChange={(event) =>
                updateField("port", Number(event.target.value))
              }
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Usuario SMTP
            <input
              type="text"
              required
              maxLength={254}
              autoComplete="username"
              value={settings.username}
              onChange={(event) => updateField("username", event.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700">
            Correo remitente
            <input
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={settings.from}
              onChange={(event) => updateField("from", event.target.value)}
              placeholder="pedidos@tudominio.com"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-sm font-medium text-zinc-700 sm:col-span-2">
            Contraseña SMTP
            <input
              type="password"
              maxLength={512}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
                setNotice("");
              }}
              placeholder={
                settings.passwordConfigured
                  ? "Deja vacío para conservar la contraseña actual"
                  : "Ingresa la contraseña del servidor SMTP"
              }
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
            />
            <span className="block text-xs font-normal text-zinc-500">
              La contraseña se cifra al guardarse y nunca se muestra nuevamente.
            </span>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={settings.secure}
            onChange={(event) => updateField("secure", event.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          Usar conexión TLS implícita (normalmente puerto 465)
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Guardando..." : "Guardar configuración"}
          </button>
          <span className="text-xs text-zinc-500">
            Estado: {settings.passwordConfigured ? "credenciales guardadas" : "sin configurar"}
          </span>
        </div>
      </form>

      <section className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
        <div>
          <h3 className="font-semibold text-zinc-800">Probar el servidor</h3>
          <p className="mt-1 text-sm text-zinc-500">
            Guarda primero la configuración; luego envía un mensaje de prueba a tu correo.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="smtp-test-recipient">
            Correo para la prueba SMTP
          </label>
          <input
            id="smtp-test-recipient"
            type="email"
            required
            value={testRecipient}
            onChange={(event) => setTestRecipient(event.target.value)}
            placeholder="tu-correo@ejemplo.com"
            className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleTest}
            disabled={
              testing ||
              !settings.passwordConfigured ||
              !testRecipient.trim()
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {testing ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {testing ? "Enviando..." : "Enviar prueba"}
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}
      <p className="text-xs leading-relaxed text-zinc-500">
        La contraseña se cifra en la base de datos. Para habilitar el cifrado,
        el servidor debe tener definida una clave privada{" "}
        <code className="rounded bg-zinc-100 px-1">SMTP_ENCRYPTION_KEY</code>;
        guárdala en las variables seguras del despliegue y no la compartas.
      </p>
    </div>
  );
}
