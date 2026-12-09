# Personalización de colores e identidad visual

Guía paso a paso para adaptar el sistema (tienda ecommerce pública y panel administrativo `/portal`) a la paleta de marca de cualquier cliente, ya sea desde el selector integrado en `/portal/ajustes` o editando el CSS manualmente.

---

## Selector integrado en `/portal/ajustes` (Multi-tienda, recomendado)

Sin tocar código ni mantener ramas separadas por cliente, el sistema incluye un selector visual con **12 paletas curadas** en **Ajustes → Apariencia** (`/portal/ajustes`):

- **Acceso restringido:** la pestaña **Apariencia** solo es visible y editable para usuarios con rol **`admin`**.
- **12 paletas disponibles:**
  - *Principales:* `Petróleo Lima` (`kano`, por defecto), `Índigo`, `Azul`, `Verde`, `Naranja`, `Rojo`, `Fucsia`, `Guindo` y `Morado`.
  - *Tendencia:* `Amarillo Solar`, `Turquesa` y `Grafito Noir`.
- **Previsualización en vivo y persistencia SSR:** al elegir una paleta se previsualiza al instante; al guardar en `store_settings.theme_palette`, `src/app/layout.tsx` la inyecta en servidor (`<html data-palette="...">`) para toda la tienda web y el panel (modo claro y oscuro) sin parpadeo visual.
- **Bloqueo definitivo (`LOCK_THEME_SETTINGS`):** una vez que dejas elegida la paleta del negocio en `/portal/ajustes`, agrega `LOCK_THEME_SETTINGS="true"` en el `.env` (o variables de entorno de Vercel/VPS) del cliente. Con eso la pestaña **Apariencia** se oculta y la API rechaza cualquier cambio de paleta desde el panel, manteniendo un solo código base (`main`) para todos tus clientes.

---

## Arquitectura de temas (personalización avanzada por CSS)

Toda la apariencia del sistema se controla desde **dos archivos de tema independientes** y un mapeo compartido en Tailwind:

| Archivo | Qué controla | Cuándo editarlo |
| --- | --- | --- |
| `src/app/store-theme.css` | Tienda pública (`/`, `/catalogo`, `/producto/[slug]`, `/carrito`, `/deseos`, `/nosotros`, `/contacto`) | Siempre que cambien los colores del ecommerce |
| `src/app/admin-theme.css` | Panel administrativo y POS (`/portal/*`) en modo claro y modo oscuro (`.dark`) | Siempre que cambien los colores del panel |
| `src/app/globals.css` | Bloque `@theme inline` que expone `--store-*` y `--admin-*` como utilidades Tailwind | **No agregar utilidades nuevas aquí** al cambiar solo colores; así Turbopack HMR aplica todo al instante sin reiniciar `next dev` |

> **Regla importante:** Al personalizar colores existentes, modifica los valores de las variables CSS ya definidas (`--store-*` y `--admin-*`) en lugar de inventar clases o tokens nuevos en `@theme inline`.

---

## Paso 1: Reunir la paleta del cliente (regla 60 / 30 / 10)

Antes de tocar archivos, define **6 roles de color** (con contraste mínimo WCAG `4.5:1` para texto normal y `3:1` para bordes/iconos). Como referencia exacta, esta es la paleta actual de **Kano Dev**:

| Rol | Uso en el sistema | Referencia Kano Dev |
| --- | --- | --- |
| **Primario (`ink`)** | Barra de navegación de tienda, bloques principales y hover de botones neutros | `#0C4651` |
| **Oscuro profundo (`ink-deep`)** | Sidebar del panel, marco exterior de `.ticket-book`, footer de tienda y bloques oscuros | `#08343D` |
| **Medio / Interactivo (`pigment`)** | Hover en bloques oscuros, botones principales de marca e inicio del degradado de tarjetas | `#145C6A` |
| **Luminoso (`hero-end` / `brand-bright`)** | Fin del degradado del ítem activo del sidebar, fila seleccionada y tarjeta `.ticket-detail` | `#1D798A` |
| **Acento CTA + texto de contraste** | Botones principales (**Cobrar en POS**, **Imprimir ticket**, CTAs de tienda), logo `K` y pestaña activa de transacciones | `#E6FF2A` / texto `#08343D` |
| **Hover del acento CTA** | Estado `:hover` del botón CTA principal en tienda y `.admin-cta-highlight:hover` en el panel | `#D8F219` |

---

## Paso 2: Cambiar colores de la tienda ecommerce (`src/app/store-theme.css`)

Edita únicamente las variables maestras en `:root` dentro de `src/app/store-theme.css`:

1. **Bloques y tinta de marca:**
   - `--store-ink-base` (Primario)
   - `--store-ink-deep-base` (Oscuro profundo / footer)
   - `--store-ink-soft-base` (Medio / Hover)
2. **Acento de marca:**
   - `--store-accent` (Color principal de CTAs y destacados)
   - `--store-accent-hover` (Hover del acento)
   - `--store-on-accent` (Color del texto encima del acento, con contraste `>= 4.5:1`)
3. **Lo que NO debes tocar en la tienda:**
   - Textos y bordes neutros (`--store-text-base: #111827`, `--store-muted-base: #525d6b`, `--store-border-base: #e2e8f0`) para mantener legibilidad limpia sobre fondo `#ffffff` / `#f4f6f6`.
   - `--store-whatsapp` / `--store-whatsapp-hover` (`#16a34a` / `#15803d`), reservados exclusivamente para botones de WhatsApp.
   - Tokens fijos de estado (`--store-success`, `--store-warning`, `--store-danger`).

---

## Paso 3: Cambiar colores del panel admin (`src/app/admin-theme.css`)

El panel separa el **modo claro** (`:root`) del **modo oscuro** (`.dark`) para evitar fondos saturados en modo nocturno.

### A. Modo claro (`:root`)

1. **Variables maestras:**
   - `--admin-pigment` (color interactivo medio)
   - `--admin-ink` (primario)
   - `--admin-ink-deep` (oscuro profundo)
   - `--admin-highlight` (acento CTA / logo `K` / botón **Imprimir ticket**)
   - `--admin-on-highlight` (texto legible encima de `--admin-highlight`)
2. **Degradado luminoso de activos y `.ticket-detail`:**
   - `--admin-brand-bright`
   - `--admin-hero-start`, `--admin-hero-mid`, `--admin-hero-end` (verifica que el texto `#ffffff` encima cumpla `>= 4.5:1` en los tres puntos del degradado)
3. **Marco oscuro del sidebar y `.ticket-book`:**
   - `--admin-sidebar-bg` (parte superior del sidebar y de **Últimas transacciones**)
   - `--admin-sidebar-bg-deep` (parte inferior más profunda; mantén contraste claro respecto a `--admin-hero-start`/`--admin-hero-end` para que el ítem activo y `.ticket-detail` resalten)
4. **Hover del CTA principal (`Cobrar en POS`):**
   - Ajusta `.admin-cta-highlight:hover` en `src/app/admin-theme.css` para que coincida con el hover de `--admin-highlight` (el botón está conectado en `src/app/portal/(dashboard)/page.tsx`).

### B. Modo oscuro (`.dark`)

1. **Conservar intactas las superficies neutras y tipografía:**
   - Superficies carbón: `--admin-workspace-bg: #0c0e14`, `--admin-card-bg: #131620`, `--admin-raised: #1c2130`, `--admin-card-border: rgba(255, 255, 255, 0.09)`.
   - Tipografía: `--admin-text: #f4f6fb`, `--admin-secondary: #e4e7f2`, `--admin-muted: #96a0ba`.
   - Sidebar nocturno matizado: `--admin-sidebar-bg` y `--admin-sidebar-bg-deep` en base `#161723` / `#11121c` mezclada con `--admin-pigment`.
2. **Actualizar los acentos de marca para `.dark`:**
   - `--admin-brand`, `--admin-brand-hover`, `--admin-brand-bright`, `--admin-brand-soft`.
   - `--admin-hero-start`, `--admin-hero-mid`, `--admin-hero-end`.
   - `--admin-brand-text` (asegura contraste `>= 4.5:1` sobre `#131620`), `--admin-brand-light` y `--admin-brand-subtle`.

### C. Reglas técnicas que NO debes romper en `src/app/admin-theme.css`

- **Scrollbar al colapsar el sidebar:** Conserva intactas las reglas sin `@layer` de `.admin-rail[data-collapsed="true"]` (`scrollbar-width: none !important;` y `::-webkit-scrollbar { display: none !important; }`) para que el `* { scrollbar-width: thin; }` global no deforme los iconos cuando el rail se contrae a `76px`.
- **Forma del sidebar:** Mantén `border-radius: 12px` en `.admin-rail-link` (rectángulo con esquinas redondeadas).
- **Muesca de Últimas transacciones:** Conserva `.ticket-tabs::before` y `.ticket-tabs::after` usando `var(--admin-workspace-bg)` para mantener la muesca cóncava alineada con el fondo en claro y oscuro.
- **Accesibilidad en alto contraste:** Mantén el bloque `@media (forced-colors: active)` al final del archivo.

---

## Paso 4: Datos de marca sin tocar código (`/portal/ajustes`)

Una vez aplicados los colores, configura los datos propios del negocio desde **Ajustes** (`/portal/ajustes`) en el panel:

- Nombre de la tienda (reemplaza la marca en header, login y tickets)
- Dirección física y teléfono / WhatsApp de contacto
- Pie de página del ticket térmico
- Enlaces de redes sociales

---

## Paso 5: Checklist de verificación

1. **Contraste visual:**
   - Texto blanco legible (`>= 4.5:1`) sobre sidebar, `.ticket-book`, fila seleccionada y `.ticket-detail`.
   - Texto oscuro legible encima del color acento (`Cobrar en POS`, **Imprimir ticket**, botones principales de la tienda y pestaña activa en `.ticket-tabs`).
   - Enlaces, iconos KPI y botones activos legibles en modo oscuro sobre `#131620`.
2. **Revisión en navegador:**
   - Tienda pública: `/`, `/catalogo` y detalle `/producto/[slug]`.
   - Panel admin: `/portal` en modo claro, modo oscuro, desktop y móvil, incluyendo sidebar colapsado (`76px`).
3. **Compilación final:**
   - Ejecuta `pnpm build` (y `npx eslint` sobre cualquier `.tsx` editado) y confirma código de salida `0`.

---

## Prompt listo para copiar en un chat nuevo

Si abres un chat nuevo para personalizar el sistema para otro cliente, puedes pegar esta plantilla:

```text
Necesito personalizar la paleta de colores de este proyecto (tienda ecommerce y panel admin) siguiendo PERSONALIZACION_COLORES.md:
- Primario: #______
- Oscuro profundo: #______
- Medio / Hover: #______
- Luminoso (activos / detalle): #______
- Acento CTA (y color de texto encima): #______ / #______
- Hover del acento CTA: #______

Reglas:
1. Actualiza src/app/store-theme.css manteniendo neutros los textos/bordes de productos y sin cambiar el verde de WhatsApp.
2. Actualiza src/app/admin-theme.css manteniendo las superficies oscuras de .dark (#0c0e14, #131620, #1c2130), el sidebar en rectángulo redondeado (12px), las reglas de scrollbar en colapso y contraste WCAG >= 4.5:1 en claro y oscuro.
3. No inventes tokens nuevos en globals.css para que Turbopack HMR aplique los cambios al instante.
4. Verifica con pnpm build al terminar.
```
