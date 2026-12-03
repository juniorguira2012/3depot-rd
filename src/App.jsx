import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import HeroVideo from "./components/sections/HeroVideo";
import Catalogo from "./components/sections/Catalogo";
import CustomOrders from "./components/sections/CustomOrders";
import OrderTracker from "./components/sections/OrderTracker";
import ReferringCompanies from "./components/sections/ReferringCompanies";
import AdminDashboard from "./components/admin/AdminDashboard";
import ShoppingCartPanel from "./components/ui/ShoppingCart";
import { fetchCatalog } from "../src/services/catalogApi";
import { SITE_CONFIG, CATEGORIAS, PRODUCTOS } from "./data/productos";

export default function App() {
  const isAdminSubdomain =
    window.location.hostname.startsWith("admin.") ||
    window.location.pathname.startsWith("/admin");

  const [catalogData, setCatalogData] = useState({
    SITE_CONFIG,
    CATEGORIAS,
    PRODUCTOS,
  });
  const [carrito, setCarrito] = useState([]);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [avisoCarrito, setAvisoCarrito] = useState(null);
  const activeAnnouncements = (
    Array.isArray(catalogData.SITE_CONFIG.anuncios)
      ? catalogData.SITE_CONFIG.anuncios
      : []
  ).filter(
    (announcement) =>
      announcement?.activo === true &&
      typeof announcement.texto === "string" &&
      announcement.texto.trim()
  );

  useEffect(() => {
    if (!avisoCarrito) return undefined;

    const timeoutId = window.setTimeout(() => setAvisoCarrito(null), 2600);
    return () => window.clearTimeout(timeoutId);
  }, [avisoCarrito]);

  function obtenerCantidadEnCarrito(productoId, color) {
    return (
      carrito.find(
        (item) => item.producto.id === productoId && item.color === color
      )?.cantidad || 0
    );
  }

  function agregarAlCarrito(producto, colors) {
    const productoActual =
      catalogData.PRODUCTOS.find((item) => item.id === producto.id) || producto;
    const colores = [...new Set(Array.isArray(colors) ? colors : [colors])];
    const colorSinStock = colores.find((color) => {
      const existencias = productoActual.inventario?.[color] ?? 0;
      return (
        !color ||
        !Number.isSafeInteger(existencias) ||
        existencias <= obtenerCantidadEnCarrito(producto.id, color)
      );
    });

    if (colores.length === 0 || colorSinStock) {
      setAvisoCarrito({
        nombre: `${producto.nombre} · ${colorSinStock || "selecciona un color"}`,
        error: true,
      });
      return;
    }

    setCarrito((actual) => {
      return colores.reduce((updated, color) => {
        const existente = updated.find(
          (item) => item.producto.id === producto.id && item.color === color
        );
        if (existente) {
          return updated.map((item) =>
            item.producto.id === producto.id && item.color === color
              ? { ...item, cantidad: item.cantidad + 1 }
              : item
          );
        }
        return [...updated, { producto: productoActual, color, cantidad: 1 }];
      }, actual);
    });
    setAvisoCarrito({ nombre: `${producto.nombre} · ${colores.join(", ")}` });
  }

  function cambiarCantidad(productoId, color, cantidad) {
    if (cantidad <= 0) {
      setCarrito((actual) =>
        actual.filter(
          (item) => item.producto.id !== productoId || item.color !== color
        )
      );
      return;
    }

    const productoActual =
      catalogData.PRODUCTOS.find((item) => item.id === productoId) ||
      carrito.find((item) => item.producto.id === productoId)?.producto;
    const existencias = productoActual?.inventario?.[color] ?? 0;
    if (cantidad > existencias) return;

    setCarrito((actual) =>
      actual.map((item) =>
        item.producto.id === productoId && item.color === color
          ? { ...item, producto: productoActual, cantidad }
          : item
      )
    );
  }

  const cantidadEnCarrito = carrito.reduce(
    (total, item) => total + item.cantidad,
    0
  );

  function abrirCarrito() {
    setAvisoCarrito(null);
    setCarritoAbierto(true);
  }

  useEffect(() => {
    if (!isAdminSubdomain) {
      let active = true;

      async function refreshCatalog() {
        try {
          const data = await fetchCatalog({ fallback: false });
          if (active) {
            setCatalogData(data);
            setCarrito((current) =>
              current.map((item) => ({
                ...item,
                producto:
                  data.PRODUCTOS.find(
                    (producto) => producto.id === item.producto.id
                  ) || item.producto,
              }))
            );
          }
        } catch (error) {
          console.error("No se pudo actualizar el catálogo desde el servidor:", error);
        }
      }

      refreshCatalog();
      const intervalId = window.setInterval(refreshCatalog, 10_000);

      return () => {
        active = false;
        window.clearInterval(intervalId);
      };
    }
  }, [isAdminSubdomain]);

  if (isAdminSubdomain) {
    return <AdminDashboard />;
  }

  return (
    <div className="min-h-screen bg-white text-zinc-700 font-sans selection:bg-blue-600 selection:text-white">
      <Navbar
        config={catalogData.SITE_CONFIG}
        announcements={activeAnnouncements}
        cartCount={cantidadEnCarrito}
        onOpenCart={abrirCarrito}
      />
      <main>
        <HeroVideo
          config={catalogData.SITE_CONFIG}
          hasAnnouncements={activeAnnouncements.length > 0}
        />
        <Catalogo
          categorias={catalogData.CATEGORIAS}
          productos={catalogData.PRODUCTOS}
          config={catalogData.SITE_CONFIG}
          onAddToCart={agregarAlCarrito}
          getCartQuantity={obtenerCantidadEnCarrito}
        />
        <OrderTracker />
        <CustomOrders config={catalogData.SITE_CONFIG} />
        <ReferringCompanies
          companies={catalogData.SITE_CONFIG.empresasReferidas}
        />
      </main>
      <Footer config={catalogData.SITE_CONFIG} />
      {carritoAbierto && (
        <ShoppingCartPanel
          items={carrito}
          whatsappUrl={catalogData.SITE_CONFIG.whatsappUrl}
          onClose={() => setCarritoAbierto(false)}
          onQuantityChange={cambiarCantidad}
          onOrderCreated={() => setCarrito([])}
          onRemove={(productoId, color) =>
            setCarrito((actual) =>
              actual.filter(
                (item) =>
                  item.producto.id !== productoId || item.color !== color
              )
            )
          }
        />
      )}
      {avisoCarrito && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-500/30 bg-white px-4 py-3 text-zinc-700 shadow-2xl animate-[cart-toast-in_220ms_ease-out]"
        >
          {avisoCarrito.error ? (
            <CircleAlert className="h-5 w-5 shrink-0 text-amber-600" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {avisoCarrito.error ? "Existencias insuficientes" : "Agregado al carrito"}
            </p>
            <p className="truncate text-xs text-zinc-500">
              {avisoCarrito.nombre}
            </p>
          </div>
          <button
            type="button"
            onClick={abrirCarrito}
            className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/10 hover:text-emerald-200"
          >
            Ver carrito
          </button>
        </div>
      )}
    </div>
  );
}