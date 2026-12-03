import { SITE_CONFIG, CATEGORIAS, PRODUCTOS } from "../../src/data/productos";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function getNormalizedValue(value, key) {
  if (!value || typeof value !== "object") return undefined;

  const normalizedKey = key.toLowerCase().replace(/_/g, "");
  const matchingKey = Object.keys(value).find(
    (candidate) => candidate.toLowerCase().replace(/_/g, "") === normalizedKey
  );
  return matchingKey === undefined ? undefined : value[matchingKey];
}

function normalizeCatalog(data) {
  const siteConfig = getNormalizedValue(data, "SITE_CONFIG");
  const categorias = getNormalizedValue(data, "CATEGORIAS");
  const productos = getNormalizedValue(data, "PRODUCTOS");

  return {
    SITE_CONFIG: Object.fromEntries(
      Object.keys(SITE_CONFIG).map((key) => [
        key,
        getNormalizedValue(siteConfig, key) ?? SITE_CONFIG[key],
      ])
    ),
    CATEGORIAS: Array.isArray(categorias) ? categorias : CATEGORIAS,
    PRODUCTOS: Array.isArray(productos)
      ? productos.map((producto) => ({
          ...producto,
          etiqueta: getNormalizedValue(producto, "etiqueta") || "",
          imagenes: Array.isArray(getNormalizedValue(producto, "imagenes"))
            ? getNormalizedValue(producto, "imagenes").filter(
                (image) => typeof image === "string" && image.trim()
              )
            : [],
        }))
      : PRODUCTOS,
  };
}

function getAuthHeaders() {
  const token = localStorage.getItem("3depot_admin_token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token || ""}`,
  };
}

export async function fetchCatalog({ fallback = true } = {}) {
  try {
    const res = await fetch(`${API_URL}/api/catalog`, { cache: "no-store" });
    if (!res.ok) throw new Error("Error cargando catálogo");
    return normalizeCatalog(await res.json());
  } catch (error) {
    if (!fallback) throw error;
    console.error("Error cargando catálogo; se usará el catálogo local:", error);
    // Fallback local si el server está apagado
    return { SITE_CONFIG, CATEGORIAS, PRODUCTOS };
  }
}

export async function loginAdmin(username, password) {
  const res = await fetch(`${API_URL}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Usuario o contraseña incorrectos");
  }
  return await res.json();
}

// En catalogApi.js dentro de adminRequest:
async function adminRequest(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    cache: "no-store",
    headers: getAuthHeaders(),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Error en la solicitud de administración");
  return data;
}

export async function getCurrentAdmin() {
  return await adminRequest("/api/admin/me");
}

export async function fetchAdminOrders() {
  return await adminRequest("/api/admin/orders");
}

export async function fetchAdminSmtpSettings() {
  return await adminRequest("/api/admin/smtp-settings");
}

export async function saveAdminSmtpSettings(settings) {
  return await adminRequest("/api/admin/smtp-settings", {
    method: "PUT",
    body: settings,
  });
}

export async function sendAdminSmtpTest(recipient) {
  return await adminRequest("/api/admin/smtp-settings/test", {
    method: "POST",
    body: { recipient },
  });
}

export async function createAdminOrder(order) {
  return await adminRequest("/api/admin/orders", {
    method: "POST",
    body: order,
  });
}

export async function updateAdminOrder(id, update) {
  return await adminRequest(`/api/admin/orders/${id}`, {
    method: "PUT",
    body: update,
  });
}

export async function fetchOrderTracking(code) {
  const res = await fetch(
    `${API_URL}/api/orders/track/${encodeURIComponent(code)}`,
    { cache: "no-store" }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "No se pudo consultar el pedido.");
  }
  return data;
}

export async function createCustomerOrder(order) {
  const res = await fetch(`${API_URL}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "No se pudo enviar el pedido.");
  }
  return data;
}

export async function logoutAdmin() {
  return await adminRequest("/api/logout", { method: "POST" });
}

export async function changeAdminPassword(currentPassword, newPassword) {
  return await adminRequest("/api/admin/password", {
    method: "PUT",
    body: { currentPassword, newPassword },
  });
}

export async function fetchAdminUsers() {
  return await adminRequest("/api/admin/users");
}

export async function createAdminUser(user) {
  return await adminRequest("/api/admin/users", {
    method: "POST",
    body: user,
  });
}

export async function updateAdminUser(id, user) {
  return await adminRequest(`/api/admin/users/${id}`, {
    method: "PUT",
    body: user,
  });
}

export async function updateConfig(config) {
  const res = await fetch(`${API_URL}/api/config`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Error guardando configuración");
  }
  return await res.json();
}

export async function addCategoria(nombre) {
  const res = await fetch(`${API_URL}/api/categorias`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ nombre }),
  });
  if (!res.ok) throw new Error("Error creando categoría");
  return await res.json();
}

export async function deleteCategoria(nombre) {
  const res = await fetch(
    `${API_URL}/api/categorias/${encodeURIComponent(nombre)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );
  if (!res.ok) throw new Error("Error eliminando categoría");
  return await res.json();
}

export async function saveProducto(producto) {
  const isEdit = Boolean(producto.id);
  const url = isEdit
    ? `${API_URL}/api/productos/${producto.id}`
    : `${API_URL}/api/productos`;

  const res = await fetch(url, {
    method: isEdit ? "PUT" : "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(producto),
  });
  const savedProduct = await res.json();
  if (!res.ok) {
    throw new Error(savedProduct.error || "Error guardando producto");
  }

  const expectedLabel = String(producto.etiqueta || "").trim();
  if (expectedLabel && savedProduct.etiqueta !== expectedLabel) {
    throw new Error(
      "El servidor no confirmó la etiqueta. Actualiza la API para guardar este campo."
    );
  }

  const expectedImages = (producto.imagenes || []).map((image) =>
    image.trim()
  );
  if (
    JSON.stringify(savedProduct.imagenes || []) !==
    JSON.stringify(expectedImages)
  ) {
    throw new Error(
      "El servidor no confirmó la galería. Actualiza la API para guardar varias imágenes."
    );
  }

  return savedProduct;
}

export async function saveProductInventory(id, inventario) {
  const res = await fetch(`${API_URL}/api/productos/${id}/inventario`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ inventario }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Error guardando inventario");
  }
  return await res.json();
}

export async function registerProductSale(id, color, cantidad) {
  const res = await fetch(`${API_URL}/api/productos/${id}/inventario/ventas`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ color, cantidad }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Error registrando la venta");
  }
  return await res.json();
}

export async function deleteProducto(id) {
  const res = await fetch(`${API_URL}/api/productos/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error("Error eliminando producto");
  return await res.json();
}

export async function uploadImagen(file) {
  const token = localStorage.getItem("3depot_admin_token");
  const formData = new FormData();
  formData.append("imagen", file);

  const res = await fetch(`${API_URL}/api/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token || ""}` },
    body: formData,
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Error subiendo imagen");
  }
  return await res.json();
}