# 3Depot RD

## Configuración del acceso administrativo

1. Copia `server/.env.example` a `server/.env`.
2. Configura `DATABASE_URL` para PostgreSQL y define `ADMIN_USERNAME`,
   `ADMIN_PASSWORD` y `ADMIN_DISPLAY_NAME`. La contraseña inicial debe tener
   al menos 12 caracteres y ser única. Rota cualquier contraseña administrativa
   anterior y no reutilices una contraseña publicada o compartida.
3. Instala las dependencias con `npm install` en la raíz y en `server/`.
4. Inicia el servidor desde `server/` con `node index.js`. Al primer inicio de
   sesión, el servidor crea las tablas de usuarios y sesiones; si no existe
   ningún usuario, registra las credenciales de entorno como propietario
   inicial. La cuenta de base de datos debe poder crear tablas e índices.
5. Copia `.env.example` a `.env` en la raíz y configura `VITE_API_URL` para el
   servidor de la API. Inicia el frontend desde la raíz con `npm run dev`.

No publiques los archivos `.env`. La contraseña se guarda en PostgreSQL como
hash; cada usuario tiene una sesión individual que vence después de 12 horas.
Los propietarios pueden crear, editar, restablecer contraseñas y desactivar
usuarios desde la pestaña **Usuarios**. Todos los usuarios pueden cambiar su
propia contraseña en **Mi cuenta**. Debe quedar al menos un propietario activo.

Las variables `ADMIN_USERNAME` y `ADMIN_PASSWORD` solo se usan para crear el
primer propietario cuando la tabla de usuarios está vacía. Cambiarlas después
no restablece una cuenta existente; usa la administración del panel para
cambiar contraseñas. Las sesiones del antiguo token compartido dejan de ser
válidas al activar este sistema; `ADMIN_TOKEN` ya no se utiliza.
