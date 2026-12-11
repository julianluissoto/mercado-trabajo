---
name: ui-mercado-trabajo
description: Guía de UX/UI de Mercado Trabajo. Usala siempre que crees o modifiques una pantalla, un componente, un formulario, estilos o textos visibles del sitio (páginas en src/app, componentes en src/components, src/app/globals.css), y cuando pidan revisar diseño, contraste, accesibilidad o la vista mobile.
---

# UX/UI de Mercado Trabajo

Directorio de oficios con el estilo visual de Mercado Libre: franja amarilla, fondo gris y tarjetas blancas.
El color de acción es el **violeta**. Todo lo nuevo tiene que verse como si siempre hubiera estado ahí.

## 1. Antes de diseñar

1. Buscá en `src/components/` y en las páginas un patrón parecido al que necesitás y **reutilizalo**. Si no hay uno, copiá su estructura.
2. Pensá primero en **mobile** (360–390 px). Después, en escritorio (`.wrap` mide 1100 px como máximo).
3. Definí los estados: cargando (skeleton), vacío (con un mensaje y una acción), error y éxito.

## 2. Tokens (no uses colores sueltos)

Los tokens están en `@theme` de `src/app/globals.css`. Usá las utilidades, nunca hex sueltos en el JSX.

| Token | Valor | Uso |
| --- | --- | --- |
| `bg-header` / `text-header-ink` | `#ffe600` / `#333` | Franja superior, banner, cabecera del menú mobile |
| `header-soft` | `#fff7b3` | Fin del degradé del banner |
| `bg-page` | `#ededed` | Fondo general |
| `bg-card` | `#fff` | Tarjetas y paneles |
| `text-ink` / `text-muted` | `#333` / `#737373` | Texto principal / secundario |
| `border-line` | `#e6e6e6` | Bordes y separadores |
| `bg-brand` / `hover:bg-brand-hover` | `#6d28d9` / `#5b21b6` | Botones primarios y links |
| `bg-brand-soft` | `#f3effe` | Fondos suaves, botón secundario, hover de listas |
| `text-accent` | `#7c3aed` | Estrellas y "Destacado" |
| `text-success` | `#00a650` | "Certificado verificado" y confirmaciones |
| `text-danger` | `#f23d4f` | Errores, borrar, urgencias |
| `rounded-card`, `shadow-card`, `hover:shadow-card-hover` | 6 px / sombra ML | Tarjetas |
| `max-nav:` | < 760 px | Breakpoint de navegación mobile |

Para un color nuevo, agregá un token en `@theme`. **No uses violeta en la franja superior**: ahí va el amarillo, por contraste.

## 3. Componentes base

- **Botones**:
  - `.btn`: neutro, blanco.
  - `.btn-primary`: la acción principal. **Una sola por bloque**.
  - `.btn-soft`: secundaria.
  - `.btn-ghost`: terciaria, o junto con `text-danger` para borrar.
  - `.btn-sm`: listas y barras.
  - Destructivo: `btn btn-ghost btn-sm text-danger`, con confirmación (`ConfirmButton` de `src/components/AdminTools.tsx`, o `confirm()`).
- **Campos**: `.field` (input y textarea) y `.field-select` (select). Cada campo lleva su `<label>`. La ayuda va debajo, en
  `mt-1 text-[.8rem] text-muted`, y el error en `mt-1 text-[.8rem] text-danger`, en el mismo lugar que la ayuda.
- **Contenedor de página**: `<main className="wrap py-6">`.
- **Panel**: `rounded-lg bg-white p-4 shadow-card`. **Formulario largo**: `mx-auto max-w-180`, con secciones en `<fieldset>` (ver `Section` en `ProfileForm.tsx`).
- **Aviso de éxito**: `rounded-card bg-success/10 px-4 py-3 text-success` con `role="status"`. **Error**: `bg-danger/10 text-danger` con `role="alert"`.
- **Badge**: `rounded-[3px] bg-brand px-2 py-0.5 text-[.72rem] font-bold uppercase text-white` (oficio). Los destacados usan `bg-accent`.
- **Para reutilizar**:
  - `Stars` para la calificación.
  - `Avatar` para personas.
  - `ProfileCard` y `ProfileGrid` para listar profesionales.
  - `LocationPicker` para la ubicación.
  - `PhotoPicker` para fotos.
- **Íconos**: emoji delante del texto ("📍 Córdoba", "✏️ Editar"), como en el resto del sitio. Si el ícono va solo, ponele `aria-label` al botón.
  Para el resto, usá SVG inline con `aria-hidden="true"`.

## 4. Patrones de Mercado Libre que se mantienen

- **Header**: sticky y amarillo, con el logo, un buscador blanco al centro y las acciones a la derecha, más una subnav de links.
  En mobile, el buscador baja a la segunda línea y las acciones pasan al **menú hamburguesa** (`MobileMenu`).
- **Home**: banner con degradé amarillo, la tarjeta de filtros superpuesta (`-mt-12.5`) y los oficios como íconos circulares en grilla.
- **Tarjetas**: blancas, con la foto arriba, el badge del oficio, estrellas, la descripción en 2 líneas (`line-clamp-2`) y la línea verde de verificado.
- **Densidad**: texto base de unos 15 px; los secundarios, entre `.8rem` y `.9rem`. Espaciado compacto (`gap-2` a `gap-4`): la estética es de marketplace, no de landing.

## 5. Accesibilidad (obligatoria)

- **Contraste**: al menos **4.5:1** en texto normal y 3:1 en texto grande (≥ 24 px, o ≥ 19 px en negrita) y en bordes de controles.
  Verificalo con `node .claude/skills/ui-mercado-trabajo/contrast.mjs "#texto" "#fondo"` cada vez que combines colores nuevos.
  Combinaciones aprobadas: `#333` sobre amarillo (10:1), blanco sobre `brand` (7:1), `brand` sobre amarillo (5.6:1) y `muted` sobre blanco (4.7:1).
  **No pongas `text-muted` sobre amarillo ni sobre `bg-page`** para textos importantes.
- Usá HTML semántico: `<button>` para acciones y `<Link>`/`<a>` para navegar, nunca un `div` con `onClick`. Los menús y diálogos van en `<dialog>` o `<details>`.
- Cada input tiene su label. Los errores se anuncian (`role="alert"`) y aparecen junto al campo.
- El foco tiene que quedar visible (`focus-visible:outline-2 focus-visible:outline-brand`). El orden de tabulación sigue el visual.
- La zona táctil mide **44×44 px como mínimo** en mobile (por ejemplo `size-10` más el padding).
- Las imágenes decorativas llevan `alt=""`, y las que aportan información un alt descriptivo.
- Las animaciones van entre .15s y .25s. No uses animaciones que bloqueen ni autoplay.

## 6. Textos (voz del sitio)

- Español rioplatense con **voseo**: "Publicá tu perfil", "Elegí tu localidad", "Ingresá".
- Botones con un verbo y lo que hacen: "Guardar cambios", "Pedir presupuesto". No uses "OK" ni "Enviar" a secas.
- Los errores dicen qué pasó y cómo arreglarlo ("Ingresá código de área y número (ej. 351 555-1234)"), sin culpar al usuario.
- Los estados vacíos sugieren el próximo paso ("No hay resultados… Pedí un presupuesto y te responden").

## 7. Reglas técnicas del proyecto que afectan la UI

- Tailwind v4: utilidades en el JSX, y las clases reutilizables en `@layer components` de `globals.css`.
- Todo lo que depende de la sesión o de `searchParams` va dentro de `<Suspense>` con un **skeleton del mismo tamaño**
  (`animate-pulse rounded-card bg-white shadow-card`), para que la página no salte al cargar.
- Los componentes `"use client"` no importan `db` ni `src/lib/profiles.ts`. Los datos llegan como props.
- Las imágenes se muestran con `next/image` (Supabase ya está permitido en `next.config.ts`).

## 8. Checklist antes de terminar

- [ ] Se ve bien a 390 px y a 1280 px (no hay scroll horizontal y los botones no se cortan).
- [ ] Solo usa tokens y clases base, sin hex sueltos.
- [ ] El contraste está verificado en cada combinación nueva.
- [ ] Tiene estados de carga, vacío, error y éxito.
- [ ] Se puede usar con teclado y el foco queda visible.
- [ ] Los textos están en voseo y los botones llevan verbo.
- [ ] `npx tsc --noEmit` y `npx eslint .` pasan.
- [ ] Si se puede, sacá una captura (Edge headless con CDP) y revisala.
