# Declaranet (nuevo)

Sistema de Declaraciones del Congreso del Estado de México. Angular + NestJS.

## Levantar con Docker

```bash
cp backend/.env.example backend/.env   # y captura los valores reales
docker compose up -d                   # desarrollo (hot reload)
docker compose -f docker-compose.prod.yml up -d --build   # producción
```

- Frontend desarrollo: http://localhost:4230
- API desarrollo: http://localhost:3075/api (salud: `/api/health`)
- Producción: frontend http://localhost:8095, API http://localhost:3076

La base de datos es el MySQL del equipo (`host.docker.internal`); no hay contenedor de BD.

## Variables (`backend/.env`)

| Variable | Descripción |
| --- | --- |
| `PORT` | Puerto del backend (3075) |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | Base `cddiputados` (solo lectura: usuarios, servidores_publicos, roles) |
| `DB_DECLARANET_HOST`, `DB_DECLARANET_PORT`, `DB_DECLARANET_USERNAME`, `DB_DECLARANET_PASSWORD`, `DB_DECLARANET_DATABASE` | Base propia `declaranet-v2` |
| `JWT_SECRET` | Secreto de firma del token |
| `JWT_EXPIRES_IN_SECONDS` | Segundos sin actividad para cerrar la sesión (7200 = 2 h) |
| `COOKIE_SEGURA` | Vacía: la cookie de sesión exige HTTPS en producción. `false` solo si se entra por http |
| `TRUST_PROXY_SALTOS`, `CORS_ORIGENES` | Proxy confiable y CORS |
| `LOGIN_MAX_INTENTOS`, `LOGIN_MAX_INTENTOS_IP`, `LOGIN_VENTANA_MINUTOS` | Límite de intentos de login |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | Solo desarrollo local (`true` si MySQL lo exige sin TLS) |
| `ARCHIVOS_DIR`, `ARCHIVOS_MAX_MB` | Carpeta y tamaño máximo de los archivos fiscales y de aclaraciones |
| `FRONTEND_URL` | Dirección del front para los enlaces de los correos |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`, `MAIL_SECURE` | Correo saliente (SMTP) |
| `ENVIOS_HABILITADOS`, `CORREO_CAPTURA_HOST` | Solo `true` envía correos; si no, se capturan en Mailpit o en el log |
| `CORREO_BIENVENIDA` | `true` manda el correo de bienvenida al registrarse (vacía = apagado) |
| `RESTABLECER_VIGENCIA_MINUTOS`, `CONTRASENA_ACTUALIZAR_USERS` | Enlace de "Olvidé mi contraseña" y permiso para escribir `users.password` (vacío = apagado) |
| `ENLACE_EN_RESPUESTA` | Solo para pruebas: `true` devuelve en la respuesta el enlace del correo (da acceso a la declaración o cuenta de otra persona). Vacío = apagado, el enlace se ve en Mailpit; en producción nunca se devuelve |
| `FECHA_LIMITE_MODIFICACION` | Fecha desde la que se envía una modificación y se ve su PDF (vacía = sin límite) |
| `PDF_MOTOR` | `pdfkit` = PDF sin navegador (recomendado); vacío = Chromium |
| `OAUTH_LLAVE_PRIVADA`, `OAUTH_LLAVE_PUBLICA` | Llaves de la API de la SESNA; en producción van en `backend/llaves` (`/app/llaves/...`) |
| `PDN_CONTACTO_CORREO`, `PDN_CONTACTO_NOMBRE` | Contacto que se entrega a la SESNA en cada declaración |
| `API_SERVICIO_TOKEN` | Token de la API que consultan servidores-publicos y SIMCG (vacío = apagada) |

## Pruebas y migraciones

```bash
npm test                      # frontend (vitest)
cd backend && npm test        # backend (jest)
cd backend && npm run migrate # migraciones de la BD declaranet
```
