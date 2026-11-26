import { useEffect, useState } from "react";
import {
  createAdminUser,
  fetchAdminUsers,
  updateAdminUser,
} from "../../services/catalogApi";

const EMPTY_USER = {
  username: "",
  displayName: "",
  password: "",
  isOwner: false,
};

function createDraft(user) {
  return {
    username: user.username,
    displayName: user.displayName,
    password: "",
    isOwner: user.isOwner,
    isActive: user.isActive,
  };
}

export default function AdminUsers({ currentUser, onUserUpdated }) {
  const [users, setUsers] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [newUser, setNewUser] = useState(EMPTY_USER);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [savingNew, setSavingNew] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadUsers() {
    const result = await fetchAdminUsers();
    setUsers(result);
    setDrafts(
      Object.fromEntries(result.map((user) => [user.id, createDraft(user)]))
    );
  }

  useEffect(() => {
    let active = true;
    fetchAdminUsers()
      .then((result) => {
        if (!active) return;
        setUsers(result);
        setDrafts(
          Object.fromEntries(result.map((user) => [user.id, createDraft(user)]))
        );
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar los usuarios."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateDraft(id, key, value) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], [key]: value },
    }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingNew(true);
    try {
      await createAdminUser(newUser);
      setNewUser(EMPTY_USER);
      await loadUsers();
      setNotice("Usuario creado.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo crear el usuario."
      );
    } finally {
      setSavingNew(false);
    }
  }

  async function handleSave(user) {
    const draft = drafts[user.id];
    setError("");
    setNotice("");
    setSavingId(user.id);
    try {
      const updatedUser = await updateAdminUser(user.id, draft);
      onUserUpdated(updatedUser);
      await loadUsers();
      setNotice(`Se guardaron los cambios de ${updatedUser.username}.`);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo actualizar el usuario."
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
        <h2 className="text-lg font-bold">Crear usuario</h2>
        <p className="mt-1 text-sm text-zinc-400">
          El usuario podrá cambiar su propia contraseña desde «Mi cuenta».
        </p>
        <form
          onSubmit={handleCreate}
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <input
            value={newUser.username}
            onChange={(event) =>
              setNewUser((current) => ({
                ...current,
                username: event.target.value,
              }))
            }
            autoComplete="username"
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9._-]+"
            placeholder="Usuario"
            aria-label="Usuario nuevo"
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
          <input
            value={newUser.displayName}
            onChange={(event) =>
              setNewUser((current) => ({
                ...current,
                displayName: event.target.value,
              }))
            }
            maxLength={80}
            placeholder="Nombre para mostrar"
            aria-label="Nombre del usuario nuevo"
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
          <input
            type="password"
            value={newUser.password}
            onChange={(event) =>
              setNewUser((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            autoComplete="new-password"
            minLength={12}
            maxLength={1024}
            placeholder="Contraseña (mínimo 12 caracteres)"
            aria-label="Contraseña del usuario nuevo"
            required
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={newUser.isOwner}
              onChange={(event) =>
                setNewUser((current) => ({
                  ...current,
                  isOwner: event.target.checked,
                }))
              }
              className="accent-blue-500"
            />
            Propietario (puede gestionar usuarios)
          </label>
          <button
            type="submit"
            disabled={savingNew}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
          >
            {savingNew ? "Creando..." : "Crear usuario"}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Usuarios existentes</h2>
        {loading ? (
          <p className="text-sm text-zinc-400">Cargando usuarios...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-zinc-400">No hay usuarios registrados.</p>
        ) : (
          users.map((user) => {
            const draft = drafts[user.id] || createDraft(user);
            return (
              <form
                key={user.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSave(user);
                }}
                className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-2"
              >
                <input
                  value={draft.username}
                  onChange={(event) =>
                    updateDraft(user.id, "username", event.target.value)
                  }
                  autoComplete="username"
                  minLength={3}
                  maxLength={32}
                  pattern="[A-Za-z0-9._-]+"
                  aria-label={`Usuario de ${user.username}`}
                  required
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
                <input
                  value={draft.displayName}
                  onChange={(event) =>
                    updateDraft(user.id, "displayName", event.target.value)
                  }
                  maxLength={80}
                  aria-label={`Nombre de ${user.username}`}
                  required
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  value={draft.password}
                  onChange={(event) =>
                    updateDraft(user.id, "password", event.target.value)
                  }
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={1024}
                  placeholder="Nueva contraseña (opcional)"
                  aria-label={`Nueva contraseña de ${user.username}`}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-300">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.isOwner}
                      onChange={(event) =>
                        updateDraft(user.id, "isOwner", event.target.checked)
                      }
                      className="accent-blue-500"
                    />
                    Propietario
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.isActive}
                      onChange={(event) =>
                        updateDraft(user.id, "isActive", event.target.checked)
                      }
                      className="accent-blue-500"
                    />
                    Activo
                  </label>
                  {String(currentUser.id) === String(user.id) && (
                    <span className="text-xs text-zinc-500">Tu cuenta</span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingId === user.id}
                  className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
                >
                  {savingId === user.id ? "Guardando..." : "Guardar cambios"}
                </button>
              </form>
            );
          })
        )}
      </section>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-400">{notice}</p>}
    </div>
  );
}
