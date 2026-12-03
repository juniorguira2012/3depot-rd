import { useEffect, useState } from "react";
import {
  addCategoria,
  deleteCategoria,
  deleteProducto,
  fetchCatalog,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  registerProductSale,
  saveProducto,
  updateConfig,
  uploadImagen,
} from "../../services/catalogApi";
import AdminCategories from "./AdminCategories";
import AdminAccount from "./AdminAccount";
import AdminAnnouncements from "./AdminAnnouncements";
import AdminHeader from "./AdminHeader";
import AdminInventory from "./AdminInventory";
import AdminLogin from "./AdminLogin";
import AdminOverview from "./AdminOverview";
import AdminOrders from "./AdminOrders";
import AdminSmtpSettings from "./AdminSmtpSettings";
import AdminProductModal from "./AdminProductModal";
import AdminProducts from "./AdminProducts";
import AdminReferringCompanies from "./AdminReferringCompanies";
import AdminSiteConfig from "./AdminSiteConfig";
import AdminTabs from "./AdminTabs";
import AdminUsers from "./AdminUsers";

const EMPTY_PRODUCT = {
  id: null,
  nombre: "",
  categoria: "Tech & Setup",
  material: "",
  etiqueta: "",
  precio: "RD$ ",
  descuento: 0,
  unidadesVendidas: 0,
  imagen: "",
  imagenes: [],
  descripcion: "",
  dimensiones: "",
  colores: ["Negro Matte", "Blanco"],
};

export default function AdminDashboard() {
  const [token, setToken] = useState(() =>
    localStorage.getItem("3depot_admin_token")
  );
  const [adminUser, setAdminUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(localStorage.getItem("3depot_admin_token"))
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [tab, setTab] = useState("inicio");
  const [config, setConfig] = useState({});
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);

  const [nuevaCat, setNuevaCat] = useState("");
  const [formProd, setFormProd] = useState(EMPTY_PRODUCT);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function cargarDatos() {
    const data = await fetchCatalog({ fallback: false });
    setConfig(data.SITE_CONFIG || {});
    setCategorias(data.CATEGORIAS || []);
    setProductos(data.PRODUCTOS || []);
    return data;
  }

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let active = true;

    fetchCatalog().then((data) => {
      if (!active) return;
      setConfig(data.SITE_CONFIG || {});
      setCategorias(data.CATEGORIAS || []);
      setProductos(data.PRODUCTOS || []);
    });

    getCurrentAdmin()
      .then((data) => {
        if (!active) return;
        const resolvedUser = data?.user ?? data;
        setAdminUser(resolvedUser);
        setAuthLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        console.error("No se pudo validar la sesión administrativa:", error);
        localStorage.removeItem("3depot_admin_token");
        setToken(null);
        setAdminUser(null);
        setAuthLoading(false);
        setLoginError("La sesión venció. Inicia sesión nuevamente.");
      });

    return () => {
      active = false;
    };
  }, [token]);

  function notificar(texto) {
    setMensaje(texto);
    setTimeout(() => setMensaje(""), 3000);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    try {
      const res = await loginAdmin(username, password);
      localStorage.setItem("3depot_admin_token", res.token);
      setToken(res.token);
      setAdminUser(res.user);
      setAuthLoading(false);
      setPassword("");
    } catch (err) {
      setLoginError(err.message);
    }
  }

  async function handleLogout() {
    try {
      await logoutAdmin();
    } catch (error) {
      console.error("No se pudo invalidar la sesión en el servidor:", error);
    } finally {
      localStorage.removeItem("3depot_admin_token");
      setToken(null);
      setAdminUser(null);
      setAuthLoading(false);
    }
  }

  function handlePasswordChanged(newToken) {
    localStorage.setItem("3depot_admin_token", newToken);
    setToken(newToken);
    notificar("Contraseña actualizada; se cerraron las demás sesiones.");
  }

  function handleAdminUserUpdated(updatedUser) {
    if (String(updatedUser.id) !== String(adminUser?.id)) return;
    if (!updatedUser.isActive) {
      localStorage.removeItem("3depot_admin_token");
      setToken(null);
      setAdminUser(null);
      setTab("inicio");
      return;
    }
    if (updatedUser.token) {
      localStorage.setItem("3depot_admin_token", updatedUser.token);
      setToken(updatedUser.token);
    }
    const user = { ...updatedUser };
    delete user.token;
    setAdminUser(user);
    if (!updatedUser.isOwner && ["usuarios", "correo"].includes(tab)) {
      setTab("productos");
    }
  }

  function abrirNuevoProducto() {
    setFormProd({
      ...EMPTY_PRODUCT,
      categoria: categorias.find((c) => c !== "Todos") || "Tech & Setup",
    });
    setModalAbierto(true);
  }

  function abrirEditarProducto(prod) {
    setFormProd({
      ...prod,
      colores: Array.isArray(prod.colores) ? prod.colores : [],
      imagenes: Array.isArray(prod.imagenes) ? prod.imagenes : [],
    });
    setModalAbierto(true);
  }

  async function handleGuardarProducto(e) {
    e.preventDefault();
    const unidadesVendidas = Number(formProd.unidadesVendidas ?? 0);
    if (!Number.isSafeInteger(unidadesVendidas) || unidadesVendidas < 0) {
      notificar("Las unidades vendidas deben ser un entero no negativo.");
      return;
    }

    const inventario = Object.fromEntries(
      (formProd.colores || []).map((color) => [
        color,
        formProd.inventario?.[color] ?? 0,
      ])
    );
    if (
      Object.values(inventario).some(
        (cantidad) => !Number.isSafeInteger(cantidad) || cantidad < 0
      )
    ) {
      notificar("Las existencias deben ser enteros no negativos.");
      return;
    }

    const etiqueta = String(formProd.etiqueta || "").trim();
    const imagenes = (formProd.imagenes || [])
      .filter((image) => typeof image === "string")
      .map((image) => image.trim())
      .filter(Boolean);
    const payload = {
      id: formProd.id,
      nombre: formProd.nombre,
      categoria: formProd.categoria,
      material: formProd.material,
      etiqueta,
      precio: formProd.precio,
      descuento: Number(formProd.descuento || 0),
      unidadesVendidas,
      imagen: formProd.imagen,
      imagenes,
      descripcion: formProd.descripcion,
      dimensiones: formProd.dimensiones,
      colores: formProd.colores,
      inventario,
    };

    const savedProduct = await saveProducto(payload);
    const refreshedCatalog = await cargarDatos();
    const savedProductId = formProd.id ?? savedProduct.id;
    const refreshedProduct = refreshedCatalog.PRODUCTOS.find(
      (product) => String(product.id) === String(savedProductId)
    );
    if (refreshedProduct?.etiqueta !== etiqueta) {
      throw new Error(
        "El producto se guardó, pero el catálogo no devolvió la etiqueta actualizada."
      );
    }
    if (
      JSON.stringify(refreshedProduct.imagenes || []) !==
      JSON.stringify(imagenes)
    ) {
      throw new Error(
        "El producto se guardó, pero la galería no se actualizó en el catálogo."
      );
    }
    setModalAbierto(false);
    notificar("Producto guardado correctamente");
  }

  async function handleEliminarProducto(id) {
    if (!confirm("¿Eliminar este producto del catálogo?")) return;
    await deleteProducto(id);
    await cargarDatos();
    notificar("Producto eliminado");
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const { url } = await uploadImagen(file);
    setFormProd((prev) => ({ ...prev, imagen: url }));
  }

  async function handleAgregarCategoria(e) {
    e.preventDefault();
    if (!nuevaCat.trim()) return;
    const updated = await addCategoria(nuevaCat.trim());
    setCategorias(updated);
    setNuevaCat("");
    notificar("Categoría agregada");
  }

  async function handleEliminarCategoria(cat) {
    const updated = await deleteCategoria(cat);
    setCategorias(updated);
    notificar("Categoría eliminada");
  }

  async function handleGuardarConfig(e) {
    e.preventDefault();
    const updatedConfig = await updateConfig(config);
    setConfig(updatedConfig);
    notificar("Configuración del sitio actualizada");
  }

  async function handleGuardarEmpresas(empresasReferidas) {
    const updatedConfig = await updateConfig({ ...config, empresasReferidas });
    setConfig(updatedConfig);
    notificar("Empresas actualizadas");
  }

  async function handleGuardarAnuncios(anuncios) {
    const updatedConfig = await updateConfig({ ...config, anuncios });
    setConfig(updatedConfig);
    notificar("Anuncios actualizados");
  }

  async function handleConfirmarVenta(id, color, cantidad) {
    const result = await registerProductSale(id, color, cantidad);
    setProductos((current) =>
      current.map((producto) =>
        producto.id === id
          ? { ...producto, inventario: result.inventario }
          : producto
      )
    );
    notificar("Venta confirmada e inventario actualizado");
    return result.inventario;
  }

  if (!token) {
    return (
      <AdminLogin
        username={username}
        onUsernameChange={setUsername}
        password={password}
        onPasswordChange={setPassword}
        error={loginError}
        onSubmit={handleLogin}
      />
    );
  }

  if (authLoading || !adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-zinc-500">
        Validando sesión administrativa...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-zinc-800">
      <AdminHeader user={adminUser} onLogout={handleLogout} />

      <main className="w-full px-3 py-6 sm:px-5 lg:px-6 2xl:px-8">
        {mensaje && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-700 text-sm">
            {mensaje}
          </div>
        )}

        <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
          <AdminTabs
            tab={tab}
            onTabChange={setTab}
            productosCount={productos.length}
            categoriasCount={categorias.length}
            isOwner={adminUser?.isOwner}
          />

          <section
            id="admin-section-panel"
            role="tabpanel"
            aria-labelledby={`admin-tab-${tab}`}
            aria-label="Contenido de la sección seleccionada"
            className="min-h-96 min-w-0 flex-1 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6"
          >
            {tab === "inicio" && (
              <AdminOverview
                productos={productos}
                categorias={categorias}
                adminUser={adminUser}
                onNavigate={setTab}
                onCreateProduct={abrirNuevoProducto}
              />
            )}
            {tab === "productos" && (
              <AdminProducts
                productos={productos}
                onCreate={abrirNuevoProducto}
                onEdit={abrirEditarProducto}
                onDelete={handleEliminarProducto}
              />
            )}
            {tab === "inventario" && (
              <AdminInventory
                onEditProduct={abrirEditarProducto}
                productos={productos}
                onRegisterSale={handleConfirmarVenta}
              />
            )}
            {tab === "pedidos" && <AdminOrders />}
            {tab === "categorias" && (
              <AdminCategories
                categorias={categorias}
                nuevaCat={nuevaCat}
                onNuevaCatChange={setNuevaCat}
                onAdd={handleAgregarCategoria}
                onDelete={handleEliminarCategoria}
              />
            )}
            {tab === "empresas" && (
              <AdminReferringCompanies
                key={JSON.stringify(config.empresasReferidas || [])}
                initialCompanies={config.empresasReferidas || []}
                onSave={handleGuardarEmpresas}
              />
            )}
            {tab === "anuncios" && (
              <AdminAnnouncements
                key={JSON.stringify(config.anuncios || [])}
                initialAnnouncements={config.anuncios || []}
                onSave={handleGuardarAnuncios}
              />
            )}
            {tab === "config" && (
              <AdminSiteConfig
                config={config}
                onConfigChange={(key, value) =>
                  setConfig((current) => ({ ...current, [key]: value }))
                }
                onSave={handleGuardarConfig}
              />
            )}
            {tab === "correo" && adminUser?.isOwner && <AdminSmtpSettings />}
            {tab === "cuenta" && (
              <AdminAccount onPasswordChanged={handlePasswordChanged} />
            )}
            {tab === "usuarios" && adminUser?.isOwner && (
              <AdminUsers
                currentUser={adminUser}
                onUserUpdated={handleAdminUserUpdated}
              />
            )}
          </section>
        </div>
      </main>

      {modalAbierto && (
        <AdminProductModal
          formProd={formProd}
          categorias={categorias}
          onChange={(key, value) =>
            setFormProd((current) => ({ ...current, [key]: value }))
          }
          onFileUpload={handleFileUpload}
          onClose={() => setModalAbierto(false)}
          onSubmit={handleGuardarProducto}
        />
      )}
    </div>
  );
}
