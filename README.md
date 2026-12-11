<p align="center">
  <img src="public/brand/logo-mark.png" alt="Mercado Trabajo" width="120" />
</p>

<h1 align="center">Mercado Trabajo</h1>

<p align="center">
  Directorio de profesionales de oficios de Argentina: encontrá electricistas, plomeros, gasistas, pintores y más cerca tuyo,
  con reseñas reales y contacto directo por WhatsApp.
</p>

---

## ¿De qué se trata?

Conseguir un buen plomero o electricista suele depender del boca a boca. **Mercado Trabajo** reúne en un solo lugar a los
trabajadores de oficios (electricistas, plomeros, gasistas, técnicos de aire acondicionado, masajistas, albañiles, pintores y carpinteros)
para que cualquier persona pueda **buscarlos por zona, comparar opiniones y contactarlos al instante**.

### Para quien busca un profesional

- **Búsqueda y filtros**: por texto, oficio (los 8 clásicos más los que crean los propios profesionales), provincia y localidad (con datos oficiales de la API Georef), o con **"Cerca de mí"** usando la ubicación del navegador.
- **Zona de cobertura real**: cada profesional define hasta cuántos km trabaja, y solo aparece si llega a tu ubicación.
- **Perfiles completos**: descripción, años de experiencia, horarios, costo de la visita, medios de pago, urgencias 24 h, fotos de obras, certificados y referencias.
- **Contacto por WhatsApp** con un solo toque. El número nunca se muestra en la página.
- **Reseñas confiables**: solo puede opinar quien contactó al profesional desde la plataforma, y sus reseñas llevan la marca "Contactó por la plataforma". Pueden incluir fotos y el profesional puede responderlas.
- **Pedidos de presupuesto**: describís lo que necesitás y les llega a los profesionales del oficio que trabajan en tu zona.
- **Favoritos** y botón para compartir perfiles.

### Para el profesional

- Publicar y editar su perfil (hasta 3 oficios). Si su oficio no está en la lista (por ejemplo, "Maestra/o particular"), lo escribe y se crea. Las fotos se comprimen en el navegador antes de subirse.
- **Panel** con las visitas y los contactos de los últimos 7 y 30 días, las reseñas sin responder y los pedidos de su zona.
- Pedido de **verificación de certificados o matrícula**, que revisa un administrador.
- Avisos por email: reseña nueva, pedido nuevo en su zona y resultado de la verificación.

### Administración

- Aprobar o rechazar verificaciones, moderar las reseñas denunciadas y destacar perfiles.
- Editar o eliminar cualquier perfil, reseña o pedido de presupuesto.
- Crear rubros nuevos (por ejemplo 📚 Maestro), con su ícono, categoría y página propia, y pasar a oficiales los que escribieron los profesionales.

### Además

- **Ranking justo**: el orden por calificación usa un promedio bayesiano, así un perfil con una sola reseña de 5 ★ no supera a uno con muchas reseñas buenas.
- **SEO**: páginas por oficio y zona (por ejemplo `/electricista/cordoba/mendiolaza`), sitemap, datos estructurados (JSON-LD) y URLs canónicas.
- **Antispam**: límites de reseñas, pedidos y denuncias por usuario.
- **Privacidad** (Ley 25.326): descarga de tus datos, baja de la cuenta y control de los avisos por email.
- **Diseño mobile first**, con menú hamburguesa en pantallas chicas.

## Tecnologías

| Área | Tecnología |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions, Cache Components) |
| Lenguaje | TypeScript + React 19 |
| Estilos | [Tailwind CSS v4](https://tailwindcss.com) (con tokens de diseño propios) |
| Autenticación | [Auth.js (NextAuth v5)](https://authjs.dev) con login de Google |
| Base de datos | PostgreSQL en [Supabase](https://supabase.com) con Row Level Security |
| ORM | [Prisma 7](https://www.prisma.io) con el driver adapter `pg` |
| Almacenamiento de fotos | Supabase Storage (subida directa desde el navegador con URLs firmadas) |
| Ubicaciones | [API Georef](https://datosgobar.github.io/georef-ar-api/) del Gobierno de Argentina (provincias y localidades) |
| Validación | [Zod 4](https://zod.dev) |
| Emails | [Resend](https://resend.com) (opcional) |
| Tests | [Vitest](https://vitest.dev) |
| Deploy | [Vercel](https://vercel.com) |

## Cómo correrlo en tu máquina

**Requisitos:** Node.js 20 o superior, un proyecto en Supabase y credenciales OAuth de Google.

```bash
# 1. Instalar dependencias (también genera el cliente de Prisma)
npm install

# 2. Configurar las variables de entorno
cp .env.example .env
#    y completar .env (ver la tabla de abajo)

# 3. Crear las tablas y cargar los datos de ejemplo
npm run db:deploy
npm run db:seed

# 4. (Opcional) Crear el bucket de fotos en Supabase Storage
npm run storage:setup

# 5. Levantar el servidor de desarrollo
npm run dev
```

Después, abrí [http://localhost:3000](http://localhost:3000).

### Variables de entorno

| Variable | Para qué sirve |
| --- | --- |
| `AUTH_SECRET` | Clave para firmar las sesiones |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Login con Google. El redirect URI es `http://localhost:3000/api/auth/callback/google` |
| `DATABASE_URL` | Conexión de la app a Postgres (pooler de Supabase, puerto 6543) |
| `DIRECT_URL` | Conexión para migraciones y seed (puerto 5432) |
| `SUPABASE_SERVICE_ROLE_KEY` | Subida de fotos. Sin ella, la app funciona pero sin fotos |
| `ADMIN_EMAILS` | Emails de los administradores (acceso a `/admin` y a editar o eliminar publicaciones), separados por coma |
| `SITE_URL` | URL pública del sitio (emails, sitemap, links canónicos) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envío de emails. Sin la key, los avisos solo se registran en la consola |

`.env.example` explica cada una con más detalle.

### Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | ESLint |
| `npm test` | Tests con Vitest |
| `npm run db:migrate -- --name <cambio>` | Crear y aplicar una migración nueva |
| `npm run db:deploy` | Aplicar las migraciones (producción) |
| `npm run db:seed` | Cargar los perfiles de ejemplo |
| `npm run db:studio` | Explorar la base con Prisma Studio |
| `npm run storage:setup` | Crear el bucket público `media` en Supabase |

> **Windows:** `npm test` tiene que correrse desde una ruta con la unidad en mayúscula (`C:\...`). Desde `c:\...`, Vitest falla con "failed to find the current suite".

## Estructura del proyecto

```
prisma/              esquema, migraciones y seed
scripts/             tareas de mantenimiento (setup de Storage)
src/
  app/               rutas (páginas, Server Actions y API)
  components/        componentes de UI
  lib/               lógica de negocio: consultas, validaciones, ranking, geolocalización, emails
  proxy.ts           protección de rutas privadas y 404 de URLs inválidas
tests/               tests unitarios
docs/boceto.html     boceto navegable original
```

## Estado del proyecto

El MVP y las funcionalidades extra están completos. Falta:

- [ ] Deploy en Vercel
- [ ] Pago de perfiles destacados con Mercado Pago (hoy los activa un administrador)
- [ ] Paginación del listado y búsqueda que ignore las tildes
- [ ] Tests de componentes con Testing Library

Los textos de `/terminos` y `/privacidad` son **borradores** y tiene que revisarlos un abogado antes del lanzamiento.
