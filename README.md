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

## Pedidos y notificaciones por correo

El cliente envía el pedido desde el carrito con su nombre, teléfono, correo y
dirección o modalidad de entrega. El servidor genera el código de seguimiento.
El administrador confirma el pedido desde **Pedidos**; al pasar de **Recibido**
a un estado de preparación o posterior se descuentan las existencias. Si se
cancela un pedido confirmado, se restauran.

El propietario puede configurar SMTP desde **Administración → Correo SMTP** y
enviar un correo de prueba. Define `SMTP_ENCRYPTION_KEY` una sola vez en el
entorno seguro del servidor: debe ser una clave aleatoria de 32 bytes en
Base64, por ejemplo, generada con `openssl rand -base64 32`. Se usa para cifrar
la contraseña SMTP antes de guardarla en PostgreSQL. No la cambies ni la
compartas después de guardar la configuración, pues se necesitaría para
descifrarla. `PUBLIC_SITE_URL` se usa para formar el enlace del rastreador.

Como alternativa, el servidor conserva soporte para credenciales `SMTP_HOST`,
`SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` definidas
en el entorno. Si el correo de una actualización falla, el estado queda
guardado y el administrador recibe una advertencia en el panel.
