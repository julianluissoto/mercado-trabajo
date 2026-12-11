# Mercado Trabajo — Directorio de oficios

> Proyecto para conectar personas con trabajadores de oficios
> (electricista, plomero, gasista, aire acondicionado, masajista, albañil, pintor, carpintero, etc.).
> Se va a anexar a la web de Mercado Libre, por eso la estética sigue el estilo visual de ML pero en tonos violeta.
> (El boceto usaba el nombre provisorio "Manos a la Obra".)

## Punto de partida

- `docs/boceto.html` es el **boceto navegable** (HTML + CSS + JS vanilla, estado en memoria).
  Es la referencia de UI, flujos y paleta. **No** es código de producción: hay que portarlo a componentes.
- Abrirlo en el navegador para ver: listado con filtros, detalle de perfil, publicar perfil, reseñas y login simulado.

## Estado actual / cómo correrlo

- Hechos: pasos 1 a 7 del roadmap, más los extras de la sección "Funcionalidades extra" (abajo). Falta el deploy (paso 8) y lo que figura en "Pendientes".
- `cp .env.example .env` (también sirve `.env.local`: Next, Prisma, el seed y `storage:setup` leen el que exista), completar `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `DATABASE_URL` y `DIRECT_URL`, y correr `npm run dev`.
  En Google Cloud Console, el redirect URI es `http://localhost:3000/api/auth/callback/google`.
- Fotos: cargar `SUPABASE_SERVICE_ROLE_KEY` y correr **una vez** `npm run storage:setup` (crea el bucket público `media`). Sin la key, la app
  funciona pero los selectores de fotos aparecen deshabilitados.
- Opcionales: `ADMIN_EMAILS` (emails separados por coma, acceso a `/admin`), `SITE_URL`, `RESEND_API_KEY` + `EMAIL_FROM` (sin key, los emails solo se loguean).
- Tests: `npm test` (Vitest, en `tests/`). **En Windows hay que correrlo desde una ruta con la unidad en mayúscula** (`C:\proyectos\...`):
  si la terminal está en `c:\...`, Vitest carga su módulo dos veces y falla con "Vitest failed to find the current suite".
- Marca: `public/brand/logo-full.jpg` (original), `public/brand/logo-mark.png` (óvalo recortado con
  fondo transparente, se usa en el header) y `src/app/icon.png` (favicon). El componente es `src/components/Logo.tsx`.

## Base de datos (Supabase + Prisma 7)

- Variables en `.env.local`: `DATABASE_URL` (pooler en modo transacción, puerto 6543, la usa la app en `src/lib/db.ts`)
  y `DIRECT_URL` (puerto 5432, la usan las migraciones y el seed vía `prisma.config.ts`). Si la contraseña tiene símbolos
  (`@`, `#`, `/`…), hay que codificarlos en la URL (por ejemplo, `@` pasa a `%40`).
- Prisma 7: el cliente se genera en `src/generated/prisma` (no se versiona) y se importa desde `@/generated/prisma/client`.
  Usa el driver adapter `@prisma/adapter-pg`. `postinstall` corre `prisma generate`.
- Scripts: `npm run db:migrate -- --name <cambio>`, `db:deploy` (producción), `db:seed` (idempotente: recrea los usuarios `@example.com`)
  y `db:studio`.
- **RLS**: Supabase publica el esquema `public` en su Data API. Todas las tablas tienen RLS activado **sin políticas**,
  así que la API pública no puede leer ni escribir; la app entra como dueña de las tablas y no la afecta.
  **Cada migración que cree una tabla tiene que incluir `ALTER TABLE "X" ENABLE ROW LEVEL SECURITY;`**.
- Los CHECK (estrellas de 1 a 5, comentario de 5 a 1000 caracteres, `ratingAvg` de 0 a 5) se agregan a mano en el SQL de la migración
  (`migrate dev --create-only`, editar, `migrate dev`). Prisma no los genera.
- Auth.js usa `@auth/prisma-adapter` con **sesión JWT**: crea User y Account en el primer login, y `session.user.id` es el `User.id`.
- `db` (`src/lib/db.ts`) se crea en el primer uso, así que importarlo no rompe las páginas si falta `DATABASE_URL`.

## Particularidades de esta versión de Next.js (16.5) — leer antes de codear

- **Leer `AGENTS.md`** y la documentación local en `node_modules/next/dist/docs/`, porque las APIs cambiaron respecto a versiones anteriores.
- `middleware.ts` se llama ahora **`src/proxy.ts`** (envuelto en `auth()` de Auth.js). Hace dos cosas:
  1) redirige a `/ingresar` si falta sesión en las rutas privadas (`/publicar`, `/mi-panel`, `/favoritos`, `/pedidos`, `/cuenta`, `/admin`);
  igual, cada página privada valida la sesión en el servidor con `requireUserId()` de `src/lib/session.ts`.
  2) devuelve un **404 real** para URLs con formato inválido (primer segmento desconocido, id de perfil mal formado). Hace falta porque con
  cacheComponents la página empieza a enviarse con 200 antes de saber si el recurso existe. Si agregás una ruta nueva de primer nivel,
  **sumala a `PRIVATE` o `PUBLIC` en `src/proxy.ts`**, porque si no responde 404.
- Los componentes que consultan la base sin depender de la sesión (listados) llaman a `await connection()` antes, porque si no
  la validación de prerender se queja de `Date.now()` o `crypto`.
- En los archivos `"use server"`, **toda función exportada es una Server Action pública**: los helpers de solo lectura van en `src/lib/`
  (por ejemplo `hasContacted` en `src/lib/events.ts`).
- **`cacheComponents: true`**: todo lo que lee datos del request (cookies, sesión, `searchParams`) va
  dentro de un `<Suspense>`. Para la sesión usar **`getSession()`** de `src/lib/session.ts`, que hace `connection()` y después `auth()`,
  y no `auth()` directo en Server Components, porque eso tira el error "unstable value crypto.getRandomValues()".
- Tailwind v4 se carga con el loader `@tailwindcss/turbopack` (configurado en `next.config.ts`), sin PostCSS.
- Los tipos de rutas (`PageProps<"/ruta">` y `LayoutProps`) se generan al correr `next dev` o `next build`.
- `next start` fuera de Vercel requiere `AUTH_TRUST_HOST=true`.

## Funcionalidades (MVP)

1. **Login con Google** (único método de autenticación).
2. **Publicar perfil profesional** (requiere login, 1 perfil por usuario):
   - Nombre, teléfono de contacto, oficio, zona y descripción.
   - Subir **fotos de certificados u obras de referencia** (tipo: `Certificado` | `Obra`, con descripción breve; JPG/PNG de hasta 5 MB).
   - **Referencias**: lista de nombre + teléfono de personas que pueden dar referencias.
   - Editar y eliminar el perfil propio.
3. **Listado público** con búsqueda por texto, filtro por oficio (íconos tipo categorías ML) y zona, y orden por calificación, cantidad de reseñas o nombre.
4. **Detalle del perfil**: botón de WhatsApp (`wa.me`, sin mostrar el número), galería, referencias, resumen de calificación con distribución 5→1 y lista de comentarios.
5. **Reseñas**: calificación de 1 a 5 estrellas más comentario. Requiere login.
   - Una reseña por usuario por perfil (si vuelve a opinar, se actualiza).
   - No se puede reseñar el perfil propio.
6. Insignia **"Certificado verificado"** (verde): en el boceto aparece si el perfil subió una imagen de tipo Certificado. En producción, conviene que la otorgue un admin tras revisar.

## Stack sugerido

- **Next.js (App Router) + TypeScript**
- **Auth.js (NextAuth v5)** con el proveedor Google (variables `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET`).
- **Postgres** (Neon o Supabase) con **Prisma** o Drizzle.
- **Almacenamiento de imágenes**: Vercel Blob o Supabase Storage. Validar tipo y tamaño en el servidor.
- Validación con **Zod** y mutaciones con Server Actions.
- Estilos: **Tailwind v4**. Los tokens están en `@theme` dentro de `src/app/globals.css`, y las clases de componente
  (`.btn`, `.btn-primary`, `.btn-soft`, `.btn-ghost`, `.btn-sm`, `.field`, `.field-select`, `.wrap`) van en `@layer components`.
- Tests: **Vitest** + Testing Library.
- Deploy: **Vercel**.

## Modelo de datos

La fuente de verdad es `prisma/schema.prisma` (comentado). Resumen:

```
User          id, name, email (unique), image, notifyEmail, createdAt
Profile       id, userId (unique), name, phone ("+54 9 NNNNNNNNNN"), trades[] (1–3, el primero es el principal), description,
              ubicación Georef (provinciaId/Nombre, localidadId/Nombre, departamento, lat, lon), coverageKm (1–200),
              experienceYears?, urgent24h, schedule, visitFee? (null = no informa, 0 = sin cargo), paymentMethods[],
              verificationStatus (NONE | PENDING | APPROVED | REJECTED), verificationNote, featuredUntil?,
              ratingAvg, ratingCount, ratingScore (bayesiano), refsConsent
ProfileMedia  type (CERTIFICADO | OBRA), url, storagePath?, caption
Reference     name, phone
Review        stars, text, photos[] (≤3), contacted, reply?, repliedAt?   UNIQUE(profileId, authorId)
ProfileEvent  type (VIEW | CONTACT), userId?            → estadísticas y habilitación de reseñas
Favorite      PK(userId, profileId)
Report        reporterId, reviewId?, reason, details, status (OPEN | RESOLVED | DISMISSED)   UNIQUE(reporterId, reviewId)
JobRequest    authorId, trade, description, photos[], status (OPEN | CLOSED), ubicación Georef
JobResponse   requestId, profileId, message             UNIQUE(requestId, profileId)
Trade         id (slug), label, plural, icon             → rubros oficiales creados por un admin
```
Los medios de pago y los motivos de denuncia son catálogos fijos en `src/lib/catalog.ts`.

**Oficios (rubros)**, tres clases, todas guardadas en `Profile.trades` / `JobRequest.trade`:
- **Clásicos**: 8 fijos en `TRADES` (`src/lib/catalog.ts`).
- **Oficiales**: los crea un admin en `/admin#rubros` (tabla `Trade`, id = slug en minúscula como "maestro"). Igual que los clásicos: ícono, grilla de categorías, menú,
  formularios, página SEO `/maestro` y sitemap. Se leen con `getOfficialTrades()` / `getMainTrades()` / `getTradeOf()` de `src/lib/trades.ts` (solo servidor);
  a los componentes cliente les llegan como props. **No uses `tradeOf(id)` sin la lista de oficiales en el servidor: usá `await getTradeOf()`.**
  `src/proxy.ts` los reconoce con `isOfficialTradeId` (`src/lib/trade-ids.ts`, caché en memoria de 1 minuto). Un id no puede ser una ruta del sitio (`RESERVED_SLUGS`).
  Se borran solo si ningún perfil ni pedido abierto los usa. "Hacer oficial" un oficio propio mueve los perfiles y pedidos que lo usaban.
- **Propios**: los escribe cada profesional ("Maestra/o particular").
Los propios se guardan con su nombre tal cual en `Profile.trades` / `JobRequest.trade` (empiezan con mayúscula, así nunca chocan con los ids clásicos, que van en minúscula).
- El servidor siempre pasa lo que escribió el usuario por `canonicalTrade()`: un clásico escrito a mano vuelve a su id, y uno propio que ya existe se reutiliza (sin importar mayúsculas ni tildes).
- `getCustomTrades()` (`src/lib/trades.ts`, `"use cache"` con tag `TRADES_TAG`) lista los propios en uso. **Toda acción que cambie los oficios de un perfil tiene que llamar a `updateTag(TRADES_TAG)`**,
  y la que cambie rubros oficiales, a `updateTag(OFFICIAL_TRADES_TAG)`.
- Los oficios propios no tienen página SEO ni entran en el sitemap. Un oficio propio desaparece cuando ningún perfil lo usa.

### Ubicación: API Georef (reemplaza el catálogo fijo de "zonas" del boceto)

- Provincias y localidades salen de la **API Georef** de datos.gob.ar (`https://apis.datos.gob.ar/georef/api`),
  que es oficial, gratuita y no pide key. Hay 24 provincias y alrededor de 4000 localidades; en CABA son barrios.
- `src/lib/georef.ts` consulta con `"use cache"` y `cacheLife("weeks")`. El navegador nunca habla con Georef directo:
  usa `GET /api/geo/provincias` y `GET /api/geo/provincias/[id]/localidades`.
- Georef a veces repite una localidad (por ejemplo "Córdoba", como componente y como entidad), así que se deduplica por nombre + departamento.
- El usuario **elige de la lista** con `<LocationPicker>` (select de provincia + buscador de localidad, que ignora tildes).
  El form envía `provinciaId` y `localidadId`.
- **En el servidor**, siempre se valida con `resolveUbicacion(provinciaId, localidadId)`, que devuelve `null` si la localidad no existe
  o no pertenece a la provincia. Se guarda el snapshot completo (nombres, departamento, lat y lon) para no depender de Georef al leer.
- Listado (home): filtros por URL (`q`, `trade`, `provincia`, `localidad`, `lat`/`lon` para "Cerca de mí", `verified`, `urgent`, `sort`),
  parseados en `src/lib/filters.ts` (sin dependencias de servidor, porque lo usa también `FiltersForm`, que es cliente). Las queries están
  en `src/lib/profiles.ts`. **No importar `src/lib/profiles.ts` ni `db` desde componentes "use client"**, porque eso mete Prisma en el bundle del navegador.
  - Con un punto de referencia (la geolocalización del navegador, redondeada a unos 100 m, o el centroide de la localidad elegida), muestra los
    perfiles cuya **zona de cobertura** (`coverageKm` desde su localidad) lo incluye: prefiltra por caja de 200 km en SQL y calcula la distancia exacta (haversine, `src/lib/geo.ts`) en JS.
  - Orden "Mejor calificados" = `ratingScore` (promedio bayesiano, C=3 y m=4.0, en `src/lib/ranking.ts`). Los destacados van primero en "calificados" y "más reseñas".
- Detalle (`/profesional/[id]`): `getProfile` usa `cache()` de React, así que metadata y página comparten la consulta.
  El contacto es **solo por WhatsApp**: el botón apunta a `/api/contacto/[id]`, que registra un evento CONTACT y redirige a `wa.me`.
  El número nunca viaja en el HTML. `src/lib/phone.ts` normaliza los teléfonos (incluido quitar el "15").
  Los teléfonos de las referencias solo se muestran con sesión. Incluye JSON-LD (LocalBusiness + AggregateRating).
  Las visitas se cuentan con un beacon (`<ViewBeacon>` → `POST /api/perfil/[id]/vista`), una vez por sesión del navegador. No cuentan las del dueño ni las de bots.
- Reseñas (`src/app/profesional/[id]/actions.ts`, schemas en `src/lib/reviews.ts`):
  - **Solo puede opinar quien tocó "Contactar por WhatsApp"** (tiene un evento CONTACT); la reseña queda con `contacted` y la insignia "Contactó por la plataforma".
  - Hacen upsert por (profileId, authorId) y, en la misma transacción, `lockProfile` + `recomputeRatings` (`src/lib/ratings.ts`: `SELECT … FOR UPDATE`, avg/count/score).
    **Cualquier código que cree o borre reseñas tiene que usar esos dos helpers.**
  - Hasta 3 fotos. El profesional puede responder. Cualquier usuario puede denunciar una reseña (una denuncia por reseña). Rate limit: 5 reseñas cada 10 minutos.

## Funcionalidades extra (implementadas)

- **Publicar/editar perfil** (`/publicar`, `src/components/ProfileForm.tsx`, `src/app/publicar/actions.ts`, schema en `src/lib/profile-schema.ts`):
  hasta 3 oficios, datos del servicio, radio de cobertura, fotos y referencias con consentimiento, aceptación de términos y pedido de verificación.
- **Fotos** (`src/lib/storage.ts`, `src/components/PhotoPicker.tsx`): el navegador comprime a WebP (máx. 1600 px) y sube directo a Supabase Storage
  con una URL firmada (`prepareUploads`), porque Vercel limita el body a 4,5 MB. Las rutas son `<kind>/<userId>/<uuid>.<ext>`, y el servidor
  verifica con `ownsPath` + `verifyUploads` (tamaño y tipo) antes de guardarlas.
- **Administración** (`/admin`, emails en `ADMIN_EMAILS`): aprueba o rechaza (con motivo) los perfiles PENDING, modera denuncias, destaca perfiles por 30 días,
  busca publicaciones por nombre o email, **edita cualquier perfil** (`/admin/perfil/[id]`, reutiliza `ProfileForm` con `adminProfileId`), **elimina perfiles, reseñas y pedidos**
  y administra los rubros (crear, editar, borrar y hacer oficiales los que escribieron los profesionales). En el detalle de un perfil, el admin ve una barra con Editar / Eliminar y un botón para borrar cada reseña.
- **Pedidos de presupuesto**: `/pedidos/nuevo` y `/pedidos` (los míos, con las respuestas). Los profesionales del oficio con cobertura sobre
  el lugar los ven y responden en `/mi-panel#pedidos` (`src/lib/jobs.ts`). Duran 30 días y hay un límite de 5 por día.
- **Mi panel** (`/mi-panel`): visitas y contactos de los últimos 7 y 30 días, favoritos, reseñas sin responder, estado de verificación y pedidos.
- **Favoritos** (`/favoritos`) y botón Compartir (Web Share API, o copia el link).
- **SEO**: `/[oficio]`, `/[oficio]/[provincia]` y `/[oficio]/[provincia]/[localidad]` (slugs de Georef, `src/lib/seo.ts` y `src/lib/slug.ts`),
  `sitemap.xml` (solo zonas con perfiles) y `robots.txt`.
- **Emails** (`src/lib/email.ts`, Resend, con `after()`): reseña nueva, respuesta a tu reseña, pedido nuevo en tu zona, respuesta a tu pedido y resultado de la verificación.
- **Legal y cuenta**: `/terminos` y `/privacidad` (**borradores que tiene que revisar un abogado**, con los datos del responsable entre corchetes),
  y `/cuenta` (avisos por email, descarga de datos en JSON y baja de la cuenta, según la Ley 25.326).

## Pendientes

- Deploy en Vercel (con las variables de `.env.example`, `SITE_URL` real y el redirect URI de producción en Google).
- Pago de destacados con Mercado Pago (hoy los activa un admin a mano).
- Búsqueda sin tildes (`unaccent`), paginación (hoy muestra como máximo 60 resultados) y tests de componentes con Testing Library.
- Las páginas con id válido pero inexistente y las zonas SEO inexistentes siguen siendo un "soft 404" (HTTP 200 con `noindex`).

## Reglas de negocio

- Solo los usuarios logueados publican perfiles y reseñas. La lectura es pública.
- `Review.authorId` ≠ `Profile.userId`, y la regla se valida en el servidor.
- `stars` es un entero entre 1 y 5, y el comentario tiene entre 5 y 1000 caracteres.
- Los teléfonos se normalizan a dígitos para armar los links `tel:` y `wa.me`.
- **Privacidad**: los teléfonos de las referencias son datos de terceros. Conviene pedir al profesional que confirme que tiene el consentimiento de esas personas, y evaluar mostrarlos solo a usuarios logueados.
- Antispam: solo opina quien contactó desde la plataforma, rate limit en reseñas (5 cada 10 min), en pedidos (5 por día) y en denuncias (10 por hora), y moderación de denuncias en `/admin`.

## Rutas

```
/                                   listado + búsqueda/filtros
/[oficio]/[provincia]/[localidad]   páginas SEO (los dos últimos segmentos son opcionales)
/profesional/[id]                   detalle del perfil + reseñas
/ingresar, /terminos, /privacidad
/publicar                           crear/editar mi perfil        (privada)
/mi-panel, /favoritos, /cuenta      (privadas)
/pedidos, /pedidos/nuevo            pedidos de presupuesto        (privadas)
/admin, /admin/perfil/[id]          verificación, denuncias, destacados, editar/eliminar publicaciones (ADMIN_EMAILS)
/api/auth/[...nextauth], /api/geo/..., /api/contacto/[id], /api/perfil/[id]/vista, /api/cuenta/datos
```

## Estilo visual (estilo Mercado Libre en violeta)

Tokens tomados del boceto. En Tailwind (`src/app/globals.css`) se llaman `--color-*` y generan utilidades como
`bg-header`, `text-header-ink`, `bg-page` (por `--bg`), `bg-card`, `text-ink`, `text-muted`, `border-line`,
`bg-brand`, `hover:bg-brand-hover`, `bg-brand-soft` (por `--brand-2`), `text-accent`, `text-success`, `text-danger`,
`rounded-card`, `shadow-card` y el breakpoint `max-nav:` (por debajo de 760px).

```css
--header:#ffe600;      /* franja superior: amarillo ML (el violeta #a78bfa tenía poco contraste) */
--header-ink:#333333;
--bg:#ededed;          /* fondo gris ML */
--card:#ffffff;
--ink:#333333; --muted:#737373; --line:#e6e6e6;
--brand:#6d28d9;       /* botones primarios/links (equivalente al azul de ML) */
--brand-hover:#5b21b6;
--brand-2:#f3effe;     /* fondos suaves, botón secundario */
--accent:#7c3aed;      /* estrellas */
--success:#00a650;     /* "Certificado verificado" */
--danger:#f23d4f;
--radius:6px; --shadow:0 1px 2px rgba(0,0,0,.12);
font-family: "Proxima Nova", -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
```

Patrones de la interfaz:
- Header sticky con logo, buscador central blanco y acciones a la derecha, más una subnav con ubicación y categorías.
- Banner con degradé violeta y tarjeta de filtros superpuesta.
- Oficios como íconos circulares en grilla.
- Tarjetas blancas con badge violeta del oficio, estrellas, descripción en dos líneas y la línea verde de verificado.
- Detalle en página: botón "Contactar por WhatsApp" y bloques de Galería, Referencias y Calificaciones.
- Mobile first: el buscador baja a una segunda línea por debajo de 760px.

No usar el logo, el nombre ni assets de Mercado Libre salvo que provengan del design system oficial en el marco de la integración.

## Roadmap sugerido

1. Scaffold Next.js + TS, tokens CSS y layout (header y subnav).
2. Auth.js con Google y sesión en el header.
3. Prisma + Postgres: esquema, migraciones y seed con los perfiles de ejemplo del boceto.
4. Listado con filtros server-side.
5. Página de detalle.
6. Formulario de publicación con subida de imágenes y referencias dinámicas.
7. Reseñas con upsert y recálculo del promedio.
8. Tests (reglas de reseñas, validaciones Zod) y deploy en Vercel.
9. Después del MVP: verificación por admin, reportes, paginación y SEO por oficio y zona.
