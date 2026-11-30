import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import multer from "multer";
import pg from "pg";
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
let siteConfigSchemaPromise;
let adminSchemaPromise;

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
    precio: p.precio,
    descuento: p.descuento ?? 0,
    imagen: p.imagen,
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

    await Promise.all([ensureInventorySchema(), ensureProductDiscountSchema()]);
    const colores = Array.isArray(req.body.colores) ? req.body.colores : [];
    const inventario = Object.fromEntries(colores.map((color) => [color, 0]));
    const { rows } = await pool.query(
      `INSERT INTO productos (nombre, categoria, material, precio, descuento, imagen, descripcion, dimensiones, colores, inventario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
       RETURNING *`,
      [
        req.body.nombre || "",
        req.body.categoria || "Tech & Setup",
        req.body.material || "PLA",
        req.body.precio || "RD$ 0",
        descuento,
        req.body.imagen || "",
        req.body.descripcion || "",
        req.body.dimensiones || "",
        JSON.stringify(colores),
        JSON.stringify(inventario),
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

    await Promise.all([ensureInventorySchema(), ensureProductDiscountSchema()]);
    const id = Number(req.params.id);
    const colores = Array.isArray(req.body.colores) ? req.body.colores : [];
    const currentRes = await pool.query(
      "SELECT inventario FROM productos WHERE id = $1",
      [id]
    );
    if (!currentRes.rows[0]) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    const currentInventory = currentRes.rows[0].inventario || {};
    const inventario = Object.fromEntries(
      colores.map((color) => {
        const quantity = currentInventory[color];
        return [
          color,
          Number.isSafeInteger(quantity) && quantity >= 0 ? quantity : 0,
        ];
      })
    );
    const { rows } = await pool.query(
      `UPDATE productos
       SET nombre = $1,
           categoria = $2,
           material = $3,
           precio = $4,
           descuento = $5,
           imagen = $6,
           descripcion = $7,
           dimensiones = $8,
           colores = $9::jsonb,
           inventario = $10::jsonb
       WHERE id = $11
       RETURNING *`,
      [
        req.body.nombre || "",
        req.body.categoria || "Tech & Setup",
        req.body.material || "PLA",
        req.body.precio || "RD$ 0",
        descuento,
        req.body.imagen || "",
        req.body.descripcion || "",
        req.body.dimensiones || "",
        JSON.stringify(colores),
        JSON.stringify(inventario),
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