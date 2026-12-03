import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { Buffer } from "node:buffer";
import fs from "fs";
import path from "path";
import multer from "multer";
import nodemailer from "nodemailer";
import pg from "pg";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomInt,
} from "crypto";
import { fileURLToPath } from "url";
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  isValidPassword,
  isValidUsername,
  normalizeUsername,
  verifyPassword,
} from "./adminAuth.js";

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 4000;
const BOOTSTRAP_ADMIN_USERNAME = normalizeUsername(
  process.env.ADMIN_USERNAME || "admin"
);
const BOOTSTRAP_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const BOOTSTRAP_ADMIN_NAME = process.env.ADMIN_DISPLAY_NAME || "Propietario";
const DUMMY_CREDENTIALS = await hashPassword("invalid-login-timing-placeholder");
const UPLOADS_DIR = path.join(__dirname, "uploads");
const ADMIN_LOCK_ID = 38472915;
const ORDER_STATUSES = [
  "Recibido",
  "Confirmado",
  "En preparación",
  "Listo para entrega",
  "En camino",
  "Entregado",
  "Cancelado",
];
const TRACKING_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/depot3d",
});

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(UPLOADS_DIR));

async function ensureAdminSchema() {
  if (!adminSchemaPromise) {
    adminSchemaPromise = (async () => {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS admin_users (
           id BIGSERIAL PRIMARY KEY,
           username TEXT NOT NULL UNIQUE,
           display_name TEXT NOT NULL DEFAULT 'Propietario',
           password_hash TEXT NOT NULL DEFAULT '',
           password_salt TEXT NOT NULL DEFAULT '',
           is_owner BOOLEAN NOT NULL DEFAULT FALSE,
           is_active BOOLEAN NOT NULL DEFAULT TRUE,
           created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`
      );

      // Migra columnas si admin_users ya existía con un esquema anterior
      await pool.query(`
        ALTER TABLE admin_users
          ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT 'Propietario',
          ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS password_salt TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS is_owner BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      `);

      // Si existía una columna "role" con 'owner', marca is_owner = TRUE
      await pool.query(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'admin_users'
              AND column_name = 'role'
          ) THEN
            UPDATE admin_users
            SET is_owner = TRUE
            WHERE role = 'owner' AND is_owner = FALSE;
          END IF;
        END
        $$;
      `);

      await pool.query(
        `CREATE TABLE IF NOT EXISTS admin_sessions (
           id BIGSERIAL PRIMARY KEY,
           user_id BIGINT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
           token_hash TEXT NOT NULL UNIQUE,
           expires_at TIMESTAMPTZ NOT NULL,
           created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`
      );
      await pool.query(
        "CREATE INDEX IF NOT EXISTS admin_sessions_user_id_idx ON admin_sessions (user_id)"
      );

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [
          ADMIN_LOCK_ID,
        ]);

        const users = await client.query("SELECT id FROM admin_users LIMIT 1");
        if (users.rowCount === 0) {
          if (!isValidUsername(BOOTSTRAP_ADMIN_USERNAME)) {
            throw new Error("ADMIN_USERNAME debe tener 3-32 caracteres válidos.");
          }
          if (!isValidPassword(BOOTSTRAP_ADMIN_PASSWORD)) {
            throw new Error(
              "Configura ADMIN_PASSWORD con al menos 12 caracteres para crear el propietario inicial."
            );
          }

          const { passwordHash, passwordSalt } = await hashPassword(
            BOOTSTRAP_ADMIN_PASSWORD
          );

          await client.query(
            `INSERT INTO admin_users
               (username, display_name, password_hash, password_salt, is_owner, is_active)
             VALUES ($1, $2, $3, $4, TRUE, TRUE)`,
            [
              BOOTSTRAP_ADMIN_USERNAME,
              BOOTSTRAP_ADMIN_NAME,
              passwordHash,
              passwordSalt,
            ]
          );
        }

        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    })().catch((error) => {
      adminSchemaPromise = null;
      throw error;
    });
  }
  return adminSchemaPromise;
}

function safeAdminUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    isOwner: user.is_owner,
    isActive: user.is_active,
  };
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  if (!token) {
    return res.status(401).json({ error: "No autorizado" });
  }

  try {
    await ensureAdminSchema();
    const tokenHash = hashSessionToken(token);
    const { rows } = await pool.query(
      `SELECT u.*
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = $1
         AND s.expires_at > NOW()
         AND u.is_active = TRUE`,
      [tokenHash]
    );
    if (!rows[0]) {
      return res.status(401).json({ error: "Sesión inválida o vencida" });
    }

    req.adminUser = rows[0];
    req.adminSessionTokenHash = tokenHash;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireOwner(req, res, next) {
  if (!req.adminUser?.is_owner) {
    return res.status(403).json({ error: "Se requiere una cuenta propietaria" });
  }
  return next();
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${file.originalname.replace(/\s+/g, "-")}`;
    cb(null, unique);
  },
});
const upload = multer({ storage });
let inventorySchemaPromise;
let productDiscountSchemaPromise;
let productAdminFieldsSchemaPromise;
let siteConfigSchemaPromise;
let adminSchemaPromise;
let orderTrackingSchemaPromise;
let smtpSettingsSchemaPromise;
let smtpTransporter;
let smtpTransporterConfig;

function ensureSmtpSettingsSchema() {
  if (!smtpSettingsSchemaPromise) {
    smtpSettingsSchemaPromise = pool
      .query(
        `CREATE TABLE IF NOT EXISTS smtp_settings (
           id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
           host TEXT NOT NULL,
           port INTEGER NOT NULL,
           secure BOOLEAN NOT NULL DEFAULT FALSE,
           username TEXT NOT NULL,
           sender_email TEXT NOT NULL,
           password_ciphertext TEXT NOT NULL,
           password_iv TEXT NOT NULL,
           password_auth_tag TEXT NOT NULL,
           updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`
      )
      .catch((error) => {
        smtpSettingsSchemaPromise = null;
        throw error;
      });
  }
  return smtpSettingsSchemaPromise;
}

function ensureOrderTrackingSchema() {
  if (!orderTrackingSchemaPromise) {
    orderTrackingSchemaPromise = pool
      .query(
        `CREATE TABLE IF NOT EXISTS tracked_orders (
           id BIGSERIAL PRIMARY KEY,
           tracking_code TEXT NOT NULL UNIQUE,
           customer_name TEXT NOT NULL DEFAULT '',
           customer_phone TEXT NOT NULL DEFAULT '',
           customer_email TEXT NOT NULL DEFAULT '',
           delivery_address TEXT NOT NULL DEFAULT '',
           order_summary TEXT NOT NULL,
           order_items JSONB NOT NULL DEFAULT '[]'::jsonb,
           total_cents BIGINT NOT NULL DEFAULT 0,
           status TEXT NOT NULL,
           inventory_committed_at TIMESTAMPTZ,
           created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
           updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         );
         ALTER TABLE tracked_orders
           ADD COLUMN IF NOT EXISTS customer_phone TEXT NOT NULL DEFAULT '',
           ADD COLUMN IF NOT EXISTS customer_email TEXT NOT NULL DEFAULT '',
           ADD COLUMN IF NOT EXISTS delivery_address TEXT NOT NULL DEFAULT '',
           ADD COLUMN IF NOT EXISTS order_items JSONB NOT NULL DEFAULT '[]'::jsonb,
           ADD COLUMN IF NOT EXISTS total_cents BIGINT NOT NULL DEFAULT 0,
           ADD COLUMN IF NOT EXISTS inventory_committed_at TIMESTAMPTZ;
         CREATE TABLE IF NOT EXISTS tracked_order_updates (
           id BIGSERIAL PRIMARY KEY,
           order_id BIGINT NOT NULL REFERENCES tracked_orders(id) ON DELETE CASCADE,
           status TEXT NOT NULL,
           message TEXT NOT NULL DEFAULT '',
           created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
         );
         CREATE INDEX IF NOT EXISTS tracked_order_updates_order_id_idx
           ON tracked_order_updates (order_id, created_at ASC);`
      )
      .catch((error) => {
        orderTrackingSchemaPromise = null;
        throw error;
      });
  }
  return orderTrackingSchemaPromise;
}

function createTrackingCode() {
  return Array.from({ length: 10 }, () =>
    TRACKING_CODE_ALPHABET[randomInt(TRACKING_CODE_ALPHABET.length)]
  ).join("");
}

function getSmtpEncryptionKey() {
  const encodedKey = process.env.SMTP_ENCRYPTION_KEY || "";
  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== 32) {
    throw new Error(
      "Configura SMTP_ENCRYPTION_KEY como una clave aleatoria de 32 bytes codificada en Base64."
    );
  }
  return key;
}

function encryptSmtpPassword(password) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getSmtpEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(password, "utf8"),
    cipher.final(),
  ]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}

function decryptSmtpPassword(settings) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getSmtpEncryptionKey(),
    Buffer.from(settings.password_iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(settings.password_auth_tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(settings.password_ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

async function getSmtpSettings({ includePassword = false } = {}) {
  await ensureSmtpSettingsSchema();
  const { rows } = await pool.query(
    "SELECT * FROM smtp_settings WHERE id = 1"
  );
  if (rows[0]) {
    return {
      host: rows[0].host,
      port: rows[0].port,
      secure: rows[0].secure,
      username: rows[0].username,
      from: rows[0].sender_email,
      passwordConfigured: Boolean(rows[0].password_ciphertext),
      ...(includePassword
        ? { password: decryptSmtpPassword(rows[0]) }
        : {}),
    };
  }

  const password = process.env.SMTP_PASSWORD || "";
  return {
    host: process.env.SMTP_HOST?.trim() || "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    username: process.env.SMTP_USER?.trim() || "",
    from:
      process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || "",
    passwordConfigured: Boolean(password),
    ...(includePassword ? { password } : {}),
  };
}

async function getSmtpTransporter() {
  const settings = await getSmtpSettings({ includePassword: true });
  const { host, port, username, password, secure, from } = settings;
  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !username ||
    !password ||
    !from
  ) {
    throw new Error(
      "Completa la configuración SMTP desde el panel de administración."
    );
  }

  const configKey = JSON.stringify({ host, port, username, password, secure });
  if (!smtpTransporter || smtpTransporterConfig !== configKey) {
    smtpTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: { user: username, pass: password },
    });
    smtpTransporterConfig = configKey;
  }
  return { transporter: smtpTransporter, from };
}

function parsePriceCents(value) {
  const normalized = String(value ?? "")
    .trim()
    .replace(/[^\d.,]/g, "")
    .replace(/,/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

function getDiscountedPriceCents(price, discount = 0) {
  const priceCents = parsePriceCents(price);
  if (priceCents === null) return null;
  return Math.round((priceCents * (100 - discount)) / 100);
}

function formatPriceCents(cents) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
  }).format(cents / 100);
}

async function applyTrackedOrderInventory(client, items, direction) {
  const requirements = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    const key = `${item.productId}:${item.color}`;
    requirements.set(key, (requirements.get(key) || 0) + item.quantity);
  }
  if (!requirements.size) return;

  const productIds = [
    ...new Set(
      [...requirements.keys()].map((key) => Number(key.slice(0, key.indexOf(":"))))
    ),
  ].sort((a, b) => a - b);
  const result = await client.query(
    `SELECT id, inventario, unidades_vendidas
     FROM productos
     WHERE id = ANY($1::bigint[])
     ORDER BY id ASC
     FOR UPDATE`,
    [productIds]
  );
  const products = new Map(result.rows.map((product) => [Number(product.id), product]));
  if (products.size !== productIds.length) {
    const error = new Error("Un producto del pedido ya no existe.");
    error.statusCode = 409;
    throw error;
  }

  const updates = new Map();
  for (const [key, quantity] of requirements) {
    const separator = key.indexOf(":");
    const productId = Number(key.slice(0, separator));
    const color = key.slice(separator + 1);
    const product = products.get(productId);
    const previous = updates.get(productId);
    const inventory =
      previous?.inventory ||
      (product.inventario && typeof product.inventario === "object"
        ? { ...product.inventario }
        : {});
    const rawStock = inventory[color];
    const stock =
      direction === 1 && !Number.isSafeInteger(rawStock) ? 0 : rawStock;
    if (
      !Number.isSafeInteger(stock) ||
      stock + direction * quantity < 0 ||
      !Number.isSafeInteger(stock + direction * quantity)
    ) {
      const error = new Error(
        `No hay suficientes existencias de ${color} para confirmar el pedido.`
      );
      error.statusCode = 409;
      throw error;
    }
    inventory[color] = stock + direction * quantity;
    updates.set(productId, {
      inventory,
      soldDelta:
        (previous?.soldDelta || 0) + (direction === -1 ? quantity : -quantity),
    });
  }

  for (const [productId, update] of updates) {
    await client.query(
      `UPDATE productos
       SET inventario = $1::jsonb,
           unidades_vendidas = GREATEST(0, unidades_vendidas + $2)
       WHERE id = $3`,
      [JSON.stringify(update.inventory), update.soldDelta, productId]
    );
  }
}

function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

async function sendOrderUpdateEmail(order, update) {
  if (!order.customer_email) {
    throw new Error("El pedido no tiene un correo electrónico de contacto.");
  }
  const { transporter, from } = await getSmtpTransporter();
  const siteUrl = (process.env.PUBLIC_SITE_URL || "https://3depotrd.com").replace(
    /\/+$/,
    ""
  );
  const trackingUrl = `${siteUrl}/?tracking=${encodeURIComponent(order.tracking_code)}#seguimiento-pedido`;
  const greeting = order.customer_name ? `Hola ${order.customer_name},` : "Hola,";
  const message = update.message
    ? `\n\nMensaje: ${update.message}`
    : "";
  const items = Array.isArray(order.order_items)
    ? order.order_items
        .map(
          (item) =>
            `${item.quantity} x ${item.name} (${item.color}) — ${formatPriceCents(item.subtotalCents)}`
        )
        .join("\n")
    : "";
  await transporter.sendMail({
    from,
    to: order.customer_email,
    subject: `Actualización de tu pedido ${order.tracking_code}: ${update.status}`,
    text: `${greeting}\n\nEl estado de tu pedido ${order.tracking_code} se actualizó a: ${update.status}.${message}\n\n${items ? `Detalle del pedido:\n${items}\n\nTotal: ${formatPriceCents(Number(order.total_cents) || 0)}\n\n` : ""}Consulta el historial aquí: ${trackingUrl}`,
  });
}

function ensureInventorySchema() {
  if (!inventorySchemaPromise) {
    inventorySchemaPromise = pool
      .query(
        "ALTER TABLE productos ADD COLUMN IF NOT EXISTS inventario JSONB NOT NULL DEFAULT '{}'::jsonb"
      )
      .catch((error) => {
        inventorySchemaPromise = null;
        throw error;
      });
  }
  return inventorySchemaPromise;
}

function ensureProductDiscountSchema() {
  if (!productDiscountSchemaPromise) {
    productDiscountSchemaPromise = pool
      .query(
        "ALTER TABLE productos ADD COLUMN IF NOT EXISTS descuento INTEGER NOT NULL DEFAULT 0"
      )
      .catch((error) => {
        productDiscountSchemaPromise = null;
        throw error;
      });
  }
  return productDiscountSchemaPromise;
}

function ensureProductAdminFieldsSchema() {
  if (!productAdminFieldsSchemaPromise) {
    productAdminFieldsSchemaPromise = pool
      .query(
        `ALTER TABLE productos
         ADD COLUMN IF NOT EXISTS etiqueta TEXT NOT NULL DEFAULT '',
         ADD COLUMN IF NOT EXISTS unidades_vendidas INTEGER NOT NULL DEFAULT 0,
         ADD COLUMN IF NOT EXISTS imagenes JSONB NOT NULL DEFAULT '[]'::jsonb`
      )
      .catch((error) => {
        productAdminFieldsSchemaPromise = null;
        throw error;
      });
  }
  return productAdminFieldsSchemaPromise;
}

function ensureSiteConfigSchema() {
  if (!siteConfigSchemaPromise) {
    siteConfigSchemaPromise = pool
      .query(
        `ALTER TABLE site_config
         ADD COLUMN IF NOT EXISTS referring_companies JSONB NOT NULL
         DEFAULT '[{"nombre":"Habitat","logoUrl":"/uploads/1795613857012-logohabita.png"}]'::jsonb,
         ADD COLUMN IF NOT EXISTS announcements JSONB NOT NULL DEFAULT '[]'::jsonb`
      )
      .catch((error) => {
        siteConfigSchemaPromise = null;
        throw error;
      });
  }
  return siteConfigSchemaPromise;
}

function mapConfigRow(row) {
  const rawCompanies = Array.isArray(row.referring_companies)
    ? row.referring_companies
    : [];
  const rawAnnouncements = Array.isArray(row.announcements)
    ? row.announcements
    : [];

  return {
    nombre: row.nombre,
    instagramUser: row.instagram_user,
    instagramUrl: row.instagram_url,
    instagramDmUrl: row.instagram_dm_url,
    whatsappUrl: row.whatsapp_url || "",
    videoHeroUrl: row.video_hero_url,
    posterHeroUrl: row.poster_hero_url,
    logoUrl: row.logo_url || "/logo-3depot.png",
    empresasReferidas: rawCompanies
      .filter(
        (item) =>
          item &&
          typeof item.nombre === "string" &&
          typeof item.logoUrl === "string"
      )
      .map((item) => ({
        nombre: item.nombre,
        logoUrl: item.logoUrl,
      })),
    anuncios: rawAnnouncements
      .filter(
        (item) =>
          item &&
          typeof item.texto === "string" &&
          typeof item.activo === "boolean"
      )
      .map((item) => ({
        texto: item.texto,
        activo: item.activo,
      })),
  };
}

async function getFullCatalog() {
  await Promise.all([
    ensureInventorySchema(),
    ensureProductDiscountSchema(),
    ensureProductAdminFieldsSchema(),
    ensureSiteConfigSchema(),
  ]);
  const [cfgRes, catRes, prodRes] = await Promise.all([
    pool.query("SELECT * FROM site_config WHERE id = 1"),
    pool.query("SELECT nombre FROM categorias ORDER BY orden ASC, id ASC"),
    pool.query("SELECT * FROM productos ORDER BY id DESC"),
  ]);

  const SITE_CONFIG = cfgRes.rows[0]
    ? mapConfigRow(cfgRes.rows[0])
    : {
        nombre: "3depot_rd",
        logoUrl: "/logo-3depot.png",
        instagramUser: "@3depot_rd",
        instagramUrl: "https://www.instagram.com/3depot_rd",
        instagramDmUrl: "https://ig.me/m/3depot_rd",
        whatsappUrl: "",
        videoHeroUrl: "/promo.mp4",
        posterHeroUrl: "",
        anuncios: [],
        empresasReferidas: [
          {
            nombre: "Habitat",
            logoUrl: "/uploads/1795613857012-logohabita.png",
          },
        ],
      };

  const CATEGORIAS = catRes.rows.map((r) => r.nombre);
  const PRODUCTOS = prodRes.rows.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    categoria: p.categoria,
    material: p.material,
    etiqueta: p.etiqueta || "",
    precio: p.precio,
    descuento: p.descuento ?? 0,
    unidadesVendidas: p.unidades_vendidas ?? 0,
    imagen: p.imagen,
    imagenes: Array.isArray(p.imagenes)
      ? p.imagenes.filter((image) => typeof image === "string" && image.trim())
      : [],
    descripcion: p.descripcion,
    dimensiones: p.dimensiones,
    colores: Array.isArray(p.colores) ? p.colores : [],
    inventario:
      p.inventario && typeof p.inventario === "object" && !Array.isArray(p.inventario)
        ? p.inventario
        : {},
  }));

  return { SITE_CONFIG, CATEGORIAS, PRODUCTOS };
}

// --- RUTAS PÚBLICAS ---
app.get("/api/catalog", async (_req, res) => {
  try {
    const catalog = await getFullCatalog();
    res.json(catalog);
  } catch (err) {
    console.error("Error GET /api/catalog:", err);
    res.status(500).json({ error: "Error consultando PostgreSQL" });
  }
});

app.post("/api/orders", async (req, res) => {
  const customerName =
    typeof req.body?.customerName === "string" ? req.body.customerName.trim() : "";
  const customerPhone =
    typeof req.body?.customerPhone === "string" ? req.body.customerPhone.trim() : "";
  const customerEmail =
    typeof req.body?.customerEmail === "string"
      ? req.body.customerEmail.trim().toLowerCase()
      : "";
  const deliveryAddress =
    typeof req.body?.deliveryAddress === "string"
      ? req.body.deliveryAddress.trim()
      : "";
  const submittedItems = req.body?.items;

  if (!customerName || customerName.length > 100) {
    return res.status(400).json({ error: "Indica tu nombre (máximo 100 caracteres)." });
  }
  if (
    customerPhone.length < 7 ||
    customerPhone.length > 40 ||
    customerPhone.replace(/\D/g, "").length < 7
  ) {
    return res.status(400).json({ error: "Indica un teléfono válido." });
  }
  if (!isValidEmail(customerEmail)) {
    return res.status(400).json({ error: "Indica un correo electrónico válido." });
  }
  if (!deliveryAddress || deliveryAddress.length > 300) {
    return res.status(400).json({ error: "Indica la dirección o modalidad de entrega (máximo 300 caracteres)." });
  }
  if (
    !Array.isArray(submittedItems) ||
    submittedItems.length < 1 ||
    submittedItems.length > 50 ||
    submittedItems.some(
      (item) =>
        !Number.isSafeInteger(item?.productId) ||
        item.productId < 1 ||
        typeof item.color !== "string" ||
        !item.color.trim() ||
        item.color.length > 80 ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
    )
  ) {
    return res.status(400).json({ error: "Los productos o cantidades del pedido no son válidos." });
  }

  try {
    await Promise.all([
      ensureOrderTrackingSchema(),
      ensureInventorySchema(),
      ensureProductDiscountSchema(),
    ]);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const productIds = [...new Set(submittedItems.map((item) => item.productId))].sort(
        (a, b) => a - b
      );
      const productsResult = await client.query(
        `SELECT id, nombre, categoria, precio, descuento, colores, inventario
         FROM productos
         WHERE id = ANY($1::bigint[])
         ORDER BY id ASC
         FOR UPDATE`,
        [productIds]
      );
      const products = new Map(
        productsResult.rows.map((product) => [Number(product.id), product])
      );
      if (products.size !== productIds.length) {
        await client.query("ROLLBACK");
        return res.status(400).json({ error: "Uno o más productos ya no están disponibles." });
      }

      const quantities = new Map();
      for (const item of submittedItems) {
        const key = `${item.productId}:${item.color.trim()}`;
        quantities.set(key, (quantities.get(key) || 0) + item.quantity);
      }
      if ([...quantities.values()].some((quantity) => quantity > 99)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          error: "La cantidad máxima por producto y color es 99 unidades.",
        });
      }

      const orderItems = [];
      let totalCents = 0;
      for (const [key, quantity] of quantities) {
        const separator = key.indexOf(":");
        const productId = Number(key.slice(0, separator));
        const color = key.slice(separator + 1);
        const product = products.get(productId);
        const colors = Array.isArray(product.colores) ? product.colores : [];
        const inventory =
          product.inventario && typeof product.inventario === "object"
            ? product.inventario
            : {};
        const stock = inventory[color];
        if (!colors.includes(color) || !Number.isSafeInteger(stock) || stock < quantity) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            error: `No hay suficientes existencias de ${product.nombre} (${color}).`,
          });
        }

        const unitPriceCents = getDiscountedPriceCents(
          product.precio,
          Number(product.descuento) || 0
        );
        if (unitPriceCents === null || !Number.isSafeInteger(unitPriceCents)) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            error: `El precio de ${product.nombre} no está disponible.`,
          });
        }
        const subtotalCents = unitPriceCents * quantity;
        totalCents += subtotalCents;
        if (
          !Number.isSafeInteger(subtotalCents) ||
          !Number.isSafeInteger(totalCents)
        ) {
          await client.query("ROLLBACK");
          return res.status(400).json({ error: "El total del pedido es demasiado alto." });
        }
        orderItems.push({
          productId,
          name: product.nombre,
          category: product.categoria,
          color,
          quantity,
          unitPriceCents,
          subtotalCents,
        });
      }

      const summary = orderItems
        .map((item) => `${item.quantity} x ${item.name} (${item.color})`)
        .join("\n");
      let order;
      for (let attempt = 0; attempt < 3 && !order; attempt += 1) {
        const inserted = await client.query(
          `INSERT INTO tracked_orders
             (tracking_code, customer_name, customer_phone, customer_email,
              delivery_address, order_summary, order_items, total_cents, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, 'Recibido')
           ON CONFLICT (tracking_code) DO NOTHING
           RETURNING id, tracking_code, status, created_at`,
          [
            createTrackingCode(),
            customerName,
            customerPhone,
            customerEmail,
            deliveryAddress,
            summary,
            JSON.stringify(orderItems),
            totalCents,
          ]
        );
        order = inserted.rows[0];
      }
      if (!order) {
        await client.query("ROLLBACK");
        return res.status(503).json({ error: "No se pudo generar el código del pedido. Inténtalo nuevamente." });
      }
      await client.query(
        `INSERT INTO tracked_order_updates (order_id, status, message)
         VALUES ($1, 'Recibido', $2)`,
        [order.id, "Recibimos tu pedido. Te avisaremos cuando cambie su estado."]
      );
      await client.query("COMMIT");
      res.status(201).json({
        code: order.tracking_code,
        status: order.status,
        createdAt: order.created_at,
        totalCents,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Error POST /api/orders:", error);
    res.status(500).json({ error: "No se pudo registrar el pedido. Inténtalo nuevamente." });
  }
});

app.get("/api/orders/track/:code", async (req, res) => {
  const code = String(req.params.code || "").trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{10}$/.test(code)) {
    return res.status(400).json({ error: "El código debe tener 10 caracteres alfanuméricos." });
  }

  try {
    await ensureOrderTrackingSchema();
    const { rows } = await pool.query(
      `SELECT id, tracking_code, status, created_at, updated_at
       FROM tracked_orders
       WHERE tracking_code = $1`,
      [code]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: "No encontramos un pedido con ese código." });
    }

    const updates = await pool.query(
      `SELECT status, message, created_at
       FROM tracked_order_updates
       WHERE order_id = $1
       ORDER BY created_at ASC, id ASC`,
      [rows[0].id]
    );
    res.json({
      code: rows[0].tracking_code,
      status: rows[0].status,
      createdAt: rows[0].created_at,
      updatedAt: rows[0].updated_at,
      updates: updates.rows.map((update) => ({
        status: update.status,
        message: update.message,
        createdAt: update.created_at,
      })),
    });
  } catch (error) {
    console.error("Error GET /api/orders/track/:code:", error);
    res.status(500).json({ error: "No se pudo consultar el estado del pedido." });
  }
});

app.post("/api/login", async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const password = req.body?.password;
  if (
    !isValidUsername(username) ||
    typeof password !== "string" ||
    password.length > 1024
  ) {
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }

  try {
    await ensureAdminSchema();
    const { rows } = await pool.query(
      `SELECT * FROM admin_users WHERE username = $1`,
      [username]
    );
    const user = rows[0];
    const credentials = user || (await DUMMY_CREDENTIALS);
    const passwordMatches = await verifyPassword(
      password,
      credentials.password_hash,
      credentials.password_salt
    );
    if (
      !user ||
      !user.is_active ||
      !passwordMatches
    ) {
      return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
    }

    const token = createSessionToken();
    await pool.query(
      `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '12 hours')`,
      [user.id, hashSessionToken(token)]
    );
    res.json({ token, user: safeAdminUser(user) });
  } catch (error) {
    console.error("Error POST /api/login:", error);
    res.status(503).json({
      error: "No se pudo iniciar sesión. Revisa la conexión y configuración del servidor.",
    });
  }
});

// --- RUTAS PROTEGIDAS ---
app.get("/api/admin/me", requireAuth, (req, res) => {
  res.json({ user: safeAdminUser(req.adminUser) });
});

app.get(
  "/api/admin/smtp-settings",
  requireAuth,
  requireOwner,
  async (_req, res) => {
    try {
      const settings = await getSmtpSettings();
      res.json({
        host: settings.host,
        port: settings.port,
        secure: settings.secure,
        username: settings.username,
        from: settings.from,
        passwordConfigured: settings.passwordConfigured,
      });
    } catch (error) {
      console.error("Error GET /api/admin/smtp-settings:", error);
      res.status(500).json({ error: "No se pudo cargar la configuración SMTP." });
    }
  }
);

app.put(
  "/api/admin/smtp-settings",
  requireAuth,
  requireOwner,
  async (req, res) => {
    const host =
      typeof req.body?.host === "string" ? req.body.host.trim() : "";
    const port = Number(req.body?.port);
    const secure = req.body?.secure;
    const username =
      typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const from =
      typeof req.body?.from === "string" ? req.body.from.trim() : "";
    const submittedPassword =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (
      !host ||
      host.length > 253 ||
      /\s|[/\\]/.test(host) ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      typeof secure !== "boolean" ||
      !username ||
      username.length > 254 ||
      !isValidEmail(from) ||
      submittedPassword.length > 512
    ) {
      return res.status(400).json({ error: "Revisa los datos del servidor SMTP." });
    }

    try {
      await ensureSmtpSettingsSchema();
      const password =
        submittedPassword ||
        (await getSmtpSettings({ includePassword: true })).password;
      if (!password) {
        return res.status(400).json({
          error: "Indica la contraseña SMTP para guardar la configuración por primera vez.",
        });
      }

      const encryptedPassword = encryptSmtpPassword(password);
      await pool.query(
        `INSERT INTO smtp_settings
           (id, host, port, secure, username, sender_email,
            password_ciphertext, password_iv, password_auth_tag)
         VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE
         SET host = EXCLUDED.host,
             port = EXCLUDED.port,
             secure = EXCLUDED.secure,
             username = EXCLUDED.username,
             sender_email = EXCLUDED.sender_email,
             password_ciphertext = EXCLUDED.password_ciphertext,
             password_iv = EXCLUDED.password_iv,
             password_auth_tag = EXCLUDED.password_auth_tag,
             updated_at = NOW()`,
        [
          host,
          port,
          secure,
          username,
          from,
          encryptedPassword.ciphertext,
          encryptedPassword.iv,
          encryptedPassword.authTag,
        ]
      );
      res.json({
        host,
        port,
        secure,
        username,
        from,
        passwordConfigured: true,
      });
    } catch (error) {
      console.error("Error PUT /api/admin/smtp-settings:", error);
      res.status(500).json({
        error: error.message || "No se pudo guardar la configuración SMTP.",
      });
    }
  }
);

app.post(
  "/api/admin/smtp-settings/test",
  requireAuth,
  requireOwner,
  async (req, res) => {
    const recipient =
      typeof req.body?.recipient === "string"
        ? req.body.recipient.trim().toLowerCase()
        : "";
    if (!isValidEmail(recipient)) {
      return res.status(400).json({ error: "Indica un correo válido para la prueba." });
    }

    try {
      const { transporter, from } = await getSmtpTransporter();
      await transporter.sendMail({
        from,
        to: recipient,
        subject: "Prueba de correo SMTP - 3Depot RD",
        text: "La configuración SMTP de 3Depot RD funciona correctamente.",
      });
      res.json({ ok: true });
    } catch (error) {
      console.error(
        "Error POST /api/admin/smtp-settings/test:",
        error.code || "error SMTP"
      );
      res.status(502).json({
        error: error.message || "No se pudo enviar el correo de prueba.",
      });
    }
  }
);

app.get("/api/admin/orders", requireAuth, async (_req, res) => {
  try {
    await ensureOrderTrackingSchema();
    const { rows } = await pool.query(
      `SELECT o.id, o.tracking_code, o.customer_name, o.customer_phone,
              o.customer_email, o.delivery_address, o.order_summary,
              o.order_items, o.total_cents, o.status, o.created_at, o.updated_at,
              COALESCE(
                json_agg(
                  json_build_object(
                    'status', u.status,
                    'message', u.message,
                    'createdAt', u.created_at
                  ) ORDER BY u.created_at ASC, u.id ASC
                ) FILTER (WHERE u.id IS NOT NULL),
                '[]'::json
              ) AS updates
       FROM tracked_orders o
       LEFT JOIN tracked_order_updates u ON u.order_id = o.id
       GROUP BY o.id
       ORDER BY o.created_at DESC, o.id DESC`
    );
    res.json(
      rows.map((order) => ({
        id: order.id,
        code: order.tracking_code,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        customerEmail: order.customer_email,
        deliveryAddress: order.delivery_address,
        summary: order.order_summary,
        items: order.order_items,
        totalCents: Number(order.total_cents),
        status: order.status,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        updates: order.updates,
      }))
    );
  } catch (error) {
    console.error("Error GET /api/admin/orders:", error);
    res.status(500).json({ error: "No se pudieron cargar los pedidos." });
  }
});

app.post("/api/admin/orders", requireAuth, async (req, res) => {
  const customerName =
    typeof req.body?.customerName === "string" ? req.body.customerName.trim() : "";
  const customerPhone =
    typeof req.body?.customerPhone === "string" ? req.body.customerPhone.trim() : "";
  const customerEmail =
    typeof req.body?.customerEmail === "string"
      ? req.body.customerEmail.trim().toLowerCase()
      : "";
  const deliveryAddress =
    typeof req.body?.deliveryAddress === "string"
      ? req.body.deliveryAddress.trim()
      : "";
  const summary =
    typeof req.body?.summary === "string" ? req.body.summary.trim() : "";
  const status = req.body?.status || "Recibido";
  const message =
    typeof req.body?.message === "string"
      ? req.body.message.trim()
      : "Pedido registrado. Consulta aquí las próximas actualizaciones.";

  if (customerName.length > 100) {
    return res.status(400).json({ error: "El nombre no puede superar 100 caracteres." });
  }
  if (customerPhone.length > 40 || customerEmail.length > 254 || !isValidEmail(customerEmail)) {
    return res.status(400).json({ error: "Indica un correo válido y un teléfono de hasta 40 caracteres." });
  }
  if (deliveryAddress.length > 300) {
    return res.status(400).json({ error: "La dirección no puede superar 300 caracteres." });
  }
  if (summary.length < 2 || summary.length > 500) {
    return res.status(400).json({ error: "El detalle del pedido debe tener entre 2 y 500 caracteres." });
  }
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Selecciona un estado válido." });
  }
  if (message.length > 500) {
    return res.status(400).json({ error: "La actualización no puede superar 500 caracteres." });
  }

  try {
    await ensureOrderTrackingSchema();
    let order;
    for (let attempt = 0; attempt < 3 && !order; attempt += 1) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const inserted = await client.query(
          `INSERT INTO tracked_orders
             (tracking_code, customer_name, customer_phone, customer_email,
              delivery_address, order_summary, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (tracking_code) DO NOTHING
           RETURNING id, tracking_code, status, created_at, updated_at`,
          [
            createTrackingCode(),
            customerName,
            customerPhone,
            customerEmail,
            deliveryAddress,
            summary,
            status,
          ]
        );
        if (!inserted.rows[0]) {
          await client.query("ROLLBACK");
          continue;
        }

        await client.query(
          `INSERT INTO tracked_order_updates (order_id, status, message)
           VALUES ($1, $2, $3)`,
          [inserted.rows[0].id, status, message]
        );
        await client.query("COMMIT");
        order = inserted.rows[0];
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (!order) {
      return res.status(503).json({ error: "No se pudo generar un código. Inténtalo nuevamente." });
    }
    res.status(201).json({
      id: order.id,
      code: order.tracking_code,
      status: order.status,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
    });
  } catch (error) {
    console.error("Error POST /api/admin/orders:", error);
    res.status(500).json({ error: "No se pudo registrar el pedido." });
  }
});

app.put("/api/admin/orders/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  const message =
    typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: "El pedido indicado no es válido." });
  }
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Selecciona un estado válido." });
  }
  if (message.length > 500) {
    return res.status(400).json({ error: "La actualización no puede superar 500 caracteres." });
  }

  let client;
  let transactionOpen = false;
  try {
    await Promise.all([
      ensureOrderTrackingSchema(),
      ensureInventorySchema(),
      ensureProductAdminFieldsSchema(),
    ]);
    client = await pool.connect();
    await client.query("BEGIN");
    transactionOpen = true;
    const current = await client.query(
      `SELECT id, tracking_code, customer_name, customer_email, order_items,
              status, inventory_committed_at
       FROM tracked_orders WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (!current.rows[0]) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return res.status(404).json({ error: "No se encontró el pedido." });
    }

    const order = current.rows[0];
    if (
      status !== "Recibido" &&
      status !== "Cancelado" &&
      !order.inventory_committed_at &&
      Array.isArray(order.order_items) &&
      order.order_items.length > 0
    ) {
      await applyTrackedOrderInventory(client, order.order_items, -1);
    } else if (status === "Cancelado" && order.inventory_committed_at) {
      await applyTrackedOrderInventory(client, order.order_items, 1);
    }

    await client.query(
      `UPDATE tracked_orders
       SET status = $1,
           inventory_committed_at = CASE
             WHEN $1 NOT IN ('Recibido', 'Cancelado')
               AND inventory_committed_at IS NULL
               AND jsonb_array_length(order_items) > 0 THEN NOW()
             WHEN $1 = 'Cancelado' THEN NULL
             ELSE inventory_committed_at
           END,
           updated_at = NOW()
       WHERE id = $2`,
      [status, id]
    );
    const statusChanged = status !== order.status;
    const shouldNotify = statusChanged || Boolean(message);
    if (shouldNotify) {
      await client.query(
        `INSERT INTO tracked_order_updates (order_id, status, message)
         VALUES ($1, $2, $3)`,
        [id, status, message]
      );
    }
    await client.query("COMMIT");
    transactionOpen = false;
    if (!shouldNotify) {
      return res.json({ ok: true, emailSent: null });
    }

    try {
      await sendOrderUpdateEmail(order, { status, message });
      return res.json({ ok: true, emailSent: true });
    } catch (emailError) {
      console.error(
        "No se pudo enviar la actualización por correo:",
        emailError.code || "error SMTP"
      );
      return res.json({
        ok: true,
        emailSent: false,
        emailError: emailError.message || "No se pudo enviar el correo.",
      });
    }
  } catch (error) {
    if (client && transactionOpen) await client.query("ROLLBACK");
    console.error("Error PUT /api/admin/orders/:id:", error);
    res.status(error.statusCode || 500).json({
      error: error.statusCode ? error.message : "No se pudo actualizar el pedido.",
    });
  } finally {
    client?.release();
  }
});

app.post("/api/logout", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM admin_sessions WHERE token_hash = $1", [
      req.adminSessionTokenHash,
    ]);
    res.json({ ok: true });
  } catch (error) {
    console.error("Error POST /api/logout:", error);
    res.status(500).json({ error: "No se pudo cerrar la sesión" });
  }
});

app.put("/api/admin/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string") {
    return res.status(400).json({ error: "Indica la contraseña actual" });
  }
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({
      error: "La nueva contraseña debe tener al menos 12 caracteres",
    });
  }

  try {
    const valid = await verifyPassword(
      currentPassword || "",
      req.adminUser.password_hash,
      req.adminUser.password_salt
    );
    if (!valid) {
      return res.status(400).json({ error: "La contraseña actual es incorrecta" });
    }

    const { passwordHash, passwordSalt } = await hashPassword(newPassword);
    const token = createSessionToken();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE admin_users
         SET password_hash = $1, password_salt = $2, updated_at = NOW()
         WHERE id = $3`,
        [passwordHash, passwordSalt, req.adminUser.id]
      );
      await client.query("DELETE FROM admin_sessions WHERE user_id = $1", [
        req.adminUser.id,
      ]);
      await client.query(
        `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '12 hours')`,
        [req.adminUser.id, hashSessionToken(token)]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    res.json({ ok: true, token });
  } catch (error) {
    console.error("Error PUT /api/admin/password:", error);
    res.status(500).json({ error: "No se pudo cambiar la contraseña" });
  }
});

app.get("/api/admin/users", requireAuth, requireOwner, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, username, display_name, is_owner, is_active
       FROM admin_users ORDER BY id ASC`
    );
    res.json(rows.map(safeAdminUser));
  } catch (error) {
    console.error("Error GET /api/admin/users:", error);
    res.status(500).json({ error: "No se pudo cargar la lista de usuarios" });
  }
});

app.post("/api/admin/users", requireAuth, requireOwner, async (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const displayName =
    typeof req.body?.displayName === "string" ? req.body.displayName.trim() : "";
  const password = req.body?.password;
  const isOwner = req.body?.isOwner === true;

  if (!isValidUsername(username)) {
    return res.status(400).json({
      error: "El usuario debe tener 3-32 caracteres: letras, números, punto, guion o guion bajo",
    });
  }
  if (!displayName || displayName.length > 80) {
    return res.status(400).json({ error: "Indica un nombre de hasta 80 caracteres" });
  }
  if (typeof req.body?.isOwner !== "boolean") {
    return res.status(400).json({ error: "Rol del usuario inválido" });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({
      error: "La contraseña debe tener al menos 12 caracteres",
    });
  }

  try {
    const { passwordHash, passwordSalt } = await hashPassword(password);
    const { rows } = await pool.query(
      `INSERT INTO admin_users
         (username, display_name, password_hash, password_salt, is_owner)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, display_name, is_owner, is_active`,
      [username, displayName, passwordHash, passwordSalt, isOwner]
    );
    res.status(201).json(safeAdminUser(rows[0]));
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "Ese nombre de usuario ya existe" });
    }
    console.error("Error POST /api/admin/users:", error);
    res.status(500).json({ error: "No se pudo crear el usuario" });
  }
});

app.put(
  "/api/admin/users/:id",
  requireAuth,
  requireOwner,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: "Identificador de usuario inválido" });
    }

    const username = normalizeUsername(req.body?.username);
    const displayName =
      typeof req.body?.displayName === "string" ? req.body.displayName.trim() : "";
    const password = req.body?.password;
    const isOwner = req.body?.isOwner === true;
    const isActive = req.body?.isActive === true;

    if (!isValidUsername(username)) {
      return res.status(400).json({ error: "Nombre de usuario inválido" });
    }
    if (!displayName || displayName.length > 80) {
      return res.status(400).json({ error: "Indica un nombre de hasta 80 caracteres" });
    }
    if (
      typeof req.body?.isOwner !== "boolean" ||
      typeof req.body?.isActive !== "boolean"
    ) {
      return res.status(400).json({ error: "Estado o rol del usuario inválido" });
    }
    if (password && !isValidPassword(password)) {
      return res.status(400).json({
        error: "La contraseña debe tener al menos 12 caracteres",
      });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [
        ADMIN_LOCK_ID,
      ]);
      const currentRes = await client.query(
        "SELECT id FROM admin_users WHERE id = $1 FOR UPDATE",
        [id]
      );
      if (!currentRes.rows[0]) {
        await client.query("ROLLBACK");
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      let passwordHash = null;
      let passwordSalt = null;
      if (password) {
        ({ passwordHash, passwordSalt } = await hashPassword(password));
      }

      const { rows } = await client.query(
        `UPDATE admin_users
         SET username = $1,
             display_name = $2,
             is_owner = $3,
             is_active = $4,
             password_hash = COALESCE($5, password_hash),
             password_salt = COALESCE($6, password_salt),
             updated_at = NOW()
         WHERE id = $7
         RETURNING id, username, display_name, is_owner, is_active`,
        [
          username,
          displayName,
          isOwner,
          isActive,
          passwordHash,
          passwordSalt,
          id,
        ]
      );
      const sessionToken =
        password && isActive && String(id) === String(req.adminUser.id)
          ? createSessionToken()
          : null;
      if (password) {
        await client.query("DELETE FROM admin_sessions WHERE user_id = $1", [id]);
      }
      if (sessionToken) {
        await client.query(
          `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
           VALUES ($1, $2, NOW() + INTERVAL '12 hours')`,
          [id, hashSessionToken(sessionToken)]
        );
      }
      const activeOwnerRes = await client.query(
        "SELECT 1 FROM admin_users WHERE is_owner = TRUE AND is_active = TRUE LIMIT 1"
      );
      if (!activeOwnerRes.rows[0]) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          error: "Debe quedar al menos un propietario activo",
        });
      }

      if (!isActive) {
        await client.query("DELETE FROM admin_sessions WHERE user_id = $1", [id]);
      }
      await client.query("COMMIT");
      res.json({
        ...safeAdminUser(rows[0]),
        ...(sessionToken ? { token: sessionToken } : {}),
      });
    } catch (error) {
      await client.query("ROLLBACK");
      if (error.code === "23505") {
        return res.status(409).json({ error: "Ese nombre de usuario ya existe" });
      }
      console.error("Error PUT /api/admin/users/:id:", error);
      res.status(500).json({ error: "No se pudo actualizar el usuario" });
    } finally {
      client.release();
    }
  }
);

app.put("/api/config", requireAuth, async (req, res) => {
  try {
    await ensureSiteConfigSchema();
    const currentRes = await pool.query("SELECT * FROM site_config WHERE id = 1");
    const cur = currentRes.rows[0] ? mapConfigRow(currentRes.rows[0]) : {};
    const merged = { ...cur, ...req.body };
    const empresasReferidas = merged.empresasReferidas;
    if (
      !Array.isArray(empresasReferidas) ||
      empresasReferidas.some(
        (empresa) =>
          !empresa ||
          typeof empresa.nombre !== "string" ||
          !empresa.nombre.trim() ||
          typeof empresa.logoUrl !== "string" ||
          !empresa.logoUrl.trim()
      )
    ) {
      return res.status(400).json({ error: "La lista de empresas es inválida" });
    }
    const anuncios = merged.anuncios;
    if (
      !Array.isArray(anuncios) ||
      anuncios.some(
        (anuncio) =>
          !anuncio ||
          typeof anuncio.texto !== "string" ||
          !anuncio.texto.trim() ||
          anuncio.texto.trim().length > 180 ||
          typeof anuncio.activo !== "boolean"
      )
    ) {
      return res.status(400).json({ error: "La lista de anuncios es inválida" });
    }

    const { rows } = await pool.query(
      `INSERT INTO site_config (
         id, nombre, instagram_user, instagram_url, instagram_dm_url,
         whatsapp_url, video_hero_url, poster_hero_url, logo_url,
         referring_companies, announcements
       )
       VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
       ON CONFLICT (id) DO UPDATE
       SET nombre = EXCLUDED.nombre,
           instagram_user = EXCLUDED.instagram_user,
           instagram_url = EXCLUDED.instagram_url,
           instagram_dm_url = EXCLUDED.instagram_dm_url,
           whatsapp_url = EXCLUDED.whatsapp_url,
           video_hero_url = EXCLUDED.video_hero_url,
           poster_hero_url = EXCLUDED.poster_hero_url,
           logo_url = COALESCE(EXCLUDED.logo_url, site_config.logo_url),
           referring_companies = EXCLUDED.referring_companies,
           announcements = EXCLUDED.announcements
       RETURNING *`,
      [
        merged.nombre,
        merged.instagramUser,
        merged.instagramUrl,
        merged.instagramDmUrl,
        merged.whatsappUrl,
        merged.videoHeroUrl,
        merged.posterHeroUrl,
        merged.logoUrl,
        JSON.stringify(
          empresasReferidas.map((empresa) => ({
            nombre: empresa.nombre.trim(),
            logoUrl: empresa.logoUrl.trim(),
          }))
        ),
        JSON.stringify(
          anuncios.map((anuncio) => ({
            texto: anuncio.texto.trim(),
            activo: anuncio.activo,
          }))
        ),
      ]
    );

    res.json(mapConfigRow(rows[0]));
  } catch (err) {
    console.error("Error PUT /api/config:", err);
    res.status(500).json({ error: "Error actualizando configuración" });
  }
});

app.post("/api/categorias", requireAuth, async (req, res) => {
  try {
    const nombre = req.body.nombre?.trim();
    if (!nombre) return res.status(400).json({ error: "Nombre requerido" });

    await pool.query(
      "INSERT INTO categorias (nombre, orden) VALUES ($1, 50) ON CONFLICT (nombre) DO NOTHING",
      [nombre]
    );
    const { rows } = await pool.query(
      "SELECT nombre FROM categorias ORDER BY orden ASC, id ASC"
    );
    res.json(rows.map((r) => r.nombre));
  } catch (err) {
    console.error("Error POST /api/categorias:", err);
    res.status(500).json({ error: "Error creando categoría" });
  }
});

app.delete("/api/categorias/:nombre", requireAuth, async (req, res) => {
  try {
    const nombre = decodeURIComponent(req.params.nombre);
    if (nombre === "Todos") {
      return res.status(400).json({ error: "No se puede eliminar 'Todos'" });
    }

    await pool.query("DELETE FROM categorias WHERE nombre = $1", [nombre]);
    const { rows } = await pool.query(
      "SELECT nombre FROM categorias ORDER BY orden ASC, id ASC"
    );
    res.json(rows.map((r) => r.nombre));
  } catch (err) {
    console.error("Error DELETE /api/categorias:", err);
    res.status(500).json({ error: "Error eliminando categoría" });
  }
});

app.post("/api/productos", requireAuth, async (req, res) => {
  try {
    const descuento = req.body.descuento ?? 0;
    if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100) {
      return res.status(400).json({ error: "El descuento debe ser un porcentaje entero entre 0 y 100" });
    }
    const etiqueta = req.body.etiqueta ?? "";
    if (typeof etiqueta !== "string" || etiqueta.length > 100) {
      return res.status(400).json({ error: "La etiqueta no es válida" });
    }
    const unidadesVendidas = req.body.unidadesVendidas ?? 0;
    if (!Number.isSafeInteger(unidadesVendidas) || unidadesVendidas < 0) {
      return res.status(400).json({ error: "Las unidades vendidas deben ser un entero no negativo" });
    }
    const imagenes = req.body.imagenes ?? [];
    if (
      !Array.isArray(imagenes) ||
      imagenes.length > 10 ||
      imagenes.some(
        (image) =>
          typeof image !== "string" ||
          !image.trim() ||
          image.length > 2048
      )
    ) {
      return res.status(400).json({ error: "La galería de imágenes no es válida" });
    }

    await Promise.all([
      ensureInventorySchema(),
      ensureProductDiscountSchema(),
      ensureProductAdminFieldsSchema(),
    ]);
    const colores = Array.isArray(req.body.colores) ? req.body.colores : [];
    const submittedInventory = req.body.inventario;
    if (
      submittedInventory !== undefined &&
      (!submittedInventory ||
        typeof submittedInventory !== "object" ||
        Array.isArray(submittedInventory) ||
        Object.keys(submittedInventory).some((color) => !colores.includes(color)))
    ) {
      return res.status(400).json({ error: "El inventario es inválido" });
    }
    const inventario = Object.fromEntries(
      colores.map((color) => [
        color,
        submittedInventory?.[color] ?? 0,
      ])
    );
    if (
      Object.values(inventario).some(
        (quantity) => !Number.isSafeInteger(quantity) || quantity < 0
      )
    ) {
      return res.status(400).json({
        error: "Las existencias deben ser enteros no negativos",
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO productos (
         nombre, categoria, material, etiqueta, precio, descuento, imagen,
         descripcion, dimensiones, colores, inventario, unidades_vendidas,
         imagenes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, $12, $13::jsonb)
       RETURNING *`,
      [
        req.body.nombre || "",
        req.body.categoria || "Tech & Setup",
        req.body.material || "PLA",
        etiqueta.trim(),
        req.body.precio || "RD$ 0",
        descuento,
        req.body.imagen || "",
        req.body.descripcion || "",
        req.body.dimensiones || "",
        JSON.stringify(colores),
        JSON.stringify(inventario),
        unidadesVendidas,
        JSON.stringify(imagenes.map((image) => image.trim())),
      ]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error("Error POST /api/productos:", err);
    res.status(500).json({ error: "Error creando producto" });
  }
});

app.put("/api/productos/:id", requireAuth, async (req, res) => {
  try {
    const descuento = req.body.descuento ?? 0;
    if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100) {
      return res.status(400).json({ error: "El descuento debe ser un porcentaje entero entre 0 y 100" });
    }
    if (
      req.body.etiqueta !== undefined &&
      (typeof req.body.etiqueta !== "string" || req.body.etiqueta.length > 100)
    ) {
      return res.status(400).json({ error: "La etiqueta no es válida" });
    }
    if (
      req.body.unidadesVendidas !== undefined &&
      (!Number.isSafeInteger(req.body.unidadesVendidas) ||
        req.body.unidadesVendidas < 0)
    ) {
      return res.status(400).json({
        error: "Las unidades vendidas deben ser un entero no negativo",
      });
    }
    if (
      req.body.imagenes !== undefined &&
      (!Array.isArray(req.body.imagenes) ||
        req.body.imagenes.length > 10 ||
        req.body.imagenes.some(
          (image) =>
            typeof image !== "string" ||
            !image.trim() ||
            image.length > 2048
        ))
    ) {
      return res.status(400).json({ error: "La galería de imágenes no es válida" });
    }

    await Promise.all([
      ensureInventorySchema(),
      ensureProductDiscountSchema(),
      ensureProductAdminFieldsSchema(),
    ]);
    const id = Number(req.params.id);
    const colores = Array.isArray(req.body.colores) ? req.body.colores : [];
    const currentRes = await pool.query(
      "SELECT inventario, etiqueta, unidades_vendidas, imagenes FROM productos WHERE id = $1",
      [id]
    );
    if (!currentRes.rows[0]) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    const currentInventory = currentRes.rows[0].inventario || {};
    const currentImages = Array.isArray(currentRes.rows[0].imagenes)
      ? currentRes.rows[0].imagenes.filter(
          (image) => typeof image === "string" && image.trim()
        )
      : [];
    const submittedInventory = req.body.inventario;
    if (
      submittedInventory !== undefined &&
      (!submittedInventory ||
        typeof submittedInventory !== "object" ||
        Array.isArray(submittedInventory) ||
        Object.keys(submittedInventory).some((color) => !colores.includes(color)))
    ) {
      return res.status(400).json({ error: "El inventario es inválido" });
    }
    const inventario = Object.fromEntries(
      colores.map((color) => {
        const quantity =
          submittedInventory?.[color] ?? currentInventory[color] ?? 0;
        return [
          color,
          quantity,
        ];
      })
    );
    if (
      Object.values(inventario).some(
        (quantity) => !Number.isSafeInteger(quantity) || quantity < 0
      )
    ) {
      return res.status(400).json({
        error: "Las existencias deben ser enteros no negativos",
      });
    }
    const { rows } = await pool.query(
      `UPDATE productos
       SET nombre = $1,
           categoria = $2,
           material = $3,
           etiqueta = $4,
           precio = $5,
           descuento = $6,
           imagen = $7,
           descripcion = $8,
           dimensiones = $9,
           colores = $10::jsonb,
           inventario = $11::jsonb,
           unidades_vendidas = $12,
           imagenes = $13::jsonb
       WHERE id = $14
       RETURNING *`,
      [
        req.body.nombre || "",
        req.body.categoria || "Tech & Setup",
        req.body.material || "PLA",
        req.body.etiqueta?.trim() ?? currentRes.rows[0].etiqueta,
        req.body.precio || "RD$ 0",
        descuento,
        req.body.imagen || "",
        req.body.descripcion || "",
        req.body.dimensiones || "",
        JSON.stringify(colores),
        JSON.stringify(inventario),
        req.body.unidadesVendidas ?? currentRes.rows[0].unidades_vendidas,
        JSON.stringify(
          (req.body.imagenes ?? currentImages).map((image) => image.trim())
        ),
        id,
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: "Producto no encontrado" });
    res.json(rows[0]);
  } catch (err) {
    console.error("Error PUT /api/productos/:id:", err);
    res.status(500).json({ error: "Error actualizando producto" });
  }
});

app.put("/api/productos/:id/inventario", requireAuth, async (req, res) => {
  try {
    await ensureInventorySchema();
    const id = Number(req.params.id);
    const submittedInventory = req.body.inventario;

    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      !submittedInventory ||
      typeof submittedInventory !== "object" ||
      Array.isArray(submittedInventory)
    ) {
      return res.status(400).json({ error: "Inventario inválido" });
    }

    const productRes = await pool.query(
      "SELECT colores FROM productos WHERE id = $1",
      [id]
    );
    if (!productRes.rows[0]) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    const colores = Array.isArray(productRes.rows[0].colores)
      ? productRes.rows[0].colores
      : [];
    const submittedColors = Object.keys(submittedInventory);
    if (submittedColors.some((color) => !colores.includes(color))) {
      return res.status(400).json({ error: "El inventario incluye un color inválido" });
    }

    for (const color of submittedColors) {
      if (
        !Number.isSafeInteger(submittedInventory[color]) ||
        submittedInventory[color] < 0
      ) {
        return res.status(400).json({
          error: `La cantidad para ${color} debe ser un entero no negativo`,
        });
      }
    }

    const inventario = Object.fromEntries(
      colores.map((color) => [color, submittedInventory[color] ?? 0])
    );
    const { rows } = await pool.query(
      `UPDATE productos
       SET inventario = $1::jsonb
       WHERE id = $2
       RETURNING inventario`,
      [JSON.stringify(inventario), id]
    );

    res.json({ inventario: rows[0].inventario });
  } catch (err) {
    console.error("Error PUT /api/productos/:id/inventario:", err);
    res.status(500).json({ error: "Error actualizando inventario" });
  }
});

app.post(
  "/api/productos/:id/inventario/ventas",
  requireAuth,
  async (req, res) => {
    try {
      await ensureInventorySchema();
      const id = Number(req.params.id);
      const { color, cantidad } = req.body;

      if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        typeof color !== "string" ||
        !color.trim() ||
        !Number.isSafeInteger(cantidad) ||
        cantidad < 1
      ) {
        return res.status(400).json({ error: "Datos de venta inválidos" });
      }

      const { rows } = await pool.query(
        `UPDATE productos
         SET inventario = jsonb_set(
           COALESCE(inventario, '{}'::jsonb),
           ARRAY[$2::text],
           to_jsonb(COALESCE((inventario ->> $2)::integer, 0) - $3),
           true
         )
         WHERE id = $1
           AND colores ? $2
           AND COALESCE((inventario ->> $2)::integer, 0) >= $3
         RETURNING inventario`,
        [id, color.trim(), cantidad]
      );

      if (!rows[0]) {
        const productRes = await pool.query(
          "SELECT id FROM productos WHERE id = $1",
          [id]
        );
        if (!productRes.rows[0]) {
          return res.status(404).json({ error: "Producto no encontrado" });
        }
        return res.status(409).json({
          error: "No hay suficientes unidades de ese color para confirmar la venta",
        });
      }

      res.json({ inventario: rows[0].inventario });
    } catch (err) {
      console.error("Error POST /api/productos/:id/inventario/ventas:", err);
      res.status(500).json({ error: "Error registrando la venta" });
    }
  }
);

app.delete("/api/productos/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query("DELETE FROM productos WHERE id = $1", [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error("Error DELETE /api/productos/:id:", err);
    res.status(500).json({ error: "Error eliminando producto" });
  }
});

app.post("/api/upload", requireAuth, upload.single("imagen"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No se recibió archivo" });
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  res.json({ url: `${baseUrl}/uploads/${req.file.filename}` });
});

app.use((error, _req, res, next) => {
  console.error("Error no controlado en la API:", error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(PORT, () => {
  console.log(`3Depot API + PostgreSQL corriendo en http://localhost:${PORT}`);
});