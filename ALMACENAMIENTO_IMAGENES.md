# Almacenamiento de imágenes y despliegue multi-cliente

Guía para configurar dónde se guardan las fotos de productos y categorías (`.webp` de hasta 1 MB) usando **un solo repositorio y código base**, eligiendo el almacenamiento por variables de entorno según el servidor de cada cliente (Vercel o VPS).

---

## Cómo funciona la detección automática (`STORAGE_PROVIDER`)

El cargador central en `src/lib/storage.ts` (usado por `src/app/admin/actions/upload.ts`) revisa `STORAGE_PROVIDER`:

- **`STORAGE_PROVIDER="auto"`** *(por defecto si se omite)* detecta automáticamente en este orden:
  1. **Vercel Blob** si existe `BLOB_READ_WRITE_TOKEN`
  2. **S3 / Cloudflare R2 / MinIO** si existen `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` y `S3_PUBLIC_URL`
  3. **Cloudinary** si existen `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`
  4. **Disco local / VPS** si no hay credenciales cloud (bloqueado explícitamente cuando `VERCEL=1` para evitar perder fotos en disco efímero)
- También puedes forzar un proveedor exacto con: `vercel-blob`, `s3` (acepta alias `r2` / `minio`), `cloudinary` o `local` (alias `vps`).

> Las imágenes locales de `public/uploads/` están ignoradas en `.gitignore` para mantener el repositorio limpio y liviano.

---

## Opciones más usadas y cuándo elegir cada una

| Proveedor | `STORAGE_PROVIDER` | Ideal para | Costo / Ventaja principal |
| --- | --- | --- | --- |
| **Vercel Blob** | `vercel-blob` | Proyectos alojados en Vercel | Integración nativa en 1 clic, CDN global y cero mantenimiento |
| **Cloudflare R2** | `s3` | Multi-cliente en Vercel o VPS | 10 GB gratis/mes y **$0 de cobro por tráfico (egress)**; ideal para compartir 1 bucket usando `S3_PREFIX` por negocio |
| **MinIO (en tu VPS)** | `s3` | VPS propio con control total | Open source autoalojado compatible 100% con S3; sin límites de terceros |
| **AWS S3 / DO Spaces / Backblaze B2** | `s3` | Infraestructura corporativa | Estándar empresarial con el mismo SDK S3 |
| **Cloudinary** | `cloudinary` | Catálogos con mucha foto | Capa gratuita generosa y CDN de imágenes lista para usar |
| **Disco del VPS** | `local` | VPS único con Docker / Coolify / PM2 | Cero cuentas externas; guarda en `LOCAL_UPLOAD_DIR` y se sirve vía `/uploads/[folder]/[filename]` |

---

## Configuración paso a paso por proveedor

Copia únicamente el bloque del proveedor que usará ese negocio en su archivo `.env` (o en las variables del proyecto en Vercel / Coolify).

### 1. Vercel Blob (Vercel o VPS con token)

Crea un Blob Store público en Vercel (`Storage > Create > Blob > Public`) y vincula el proyecto (Vercel crea `BLOB_READ_WRITE_TOKEN` solo):

```env
STORAGE_PROVIDER="vercel-blob"
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_xxxxxxxxxxxxxxxx"
# Opcional: subcarpeta si reutilizas un Blob Store
# BLOB_PREFIX="cliente-nombre"
```

### 2. Cloudflare R2 (recomendado para escalar muchos clientes)

1. Crea un bucket en **Cloudflare R2** y habilita acceso público con dominio personalizado o URL pública `r2.dev` (`https://...`).
2. Crea un API Token S3 con permisos de lectura/escritura sobre ese bucket.
3. Configura:

```env
STORAGE_PROVIDER="s3"
S3_BUCKET="mi-bucket-tiendas"
S3_ENDPOINT="https://<TU_ACCOUNT_ID>.r2.cloudflarestorage.com"
S3_REGION="auto"
S3_ACCESS_KEY_ID="tu_access_key_id"
S3_SECRET_ACCESS_KEY="tu_secret_access_key"
S3_PUBLIC_URL="https://cdn.tudominio.com"
# Recomendado si compartes un mismo bucket entre varios negocios:
S3_PREFIX="negocio-a"
```

### 3. MinIO autoalojado en tu VPS (compatible con S3)

MinIO requiere `S3_FORCE_PATH_STYLE="true"` y un dominio/subdominio `https://` público apuntando al bucket de lectura pública:

```env
STORAGE_PROVIDER="s3"
S3_BUCKET="tienda-media"
S3_ENDPOINT="https://minio-api.tudominio.com"
S3_REGION="us-east-1"
S3_ACCESS_KEY_ID="tu_minio_key"
S3_SECRET_ACCESS_KEY="tu_minio_secret"
S3_PUBLIC_URL="https://minio-api.tudominio.com/tienda-media"
S3_FORCE_PATH_STYLE="true"
S3_PREFIX="cliente-1"
```

### 4. AWS S3 / DigitalOcean Spaces / Backblaze B2

- **AWS S3:** puedes omitir `S3_ENDPOINT` y definir `S3_REGION="us-east-1"` (o tu región) junto a `S3_PUBLIC_URL="https://tu-bucket.s3.amazonaws.com"`.
- **DigitalOcean Spaces / Backblaze B2:** define su `S3_ENDPOINT` (`https://nyc3.digitaloceanspaces.com` o `https://s3.us-west-004.backblazeb2.com`), su `S3_REGION` y su `S3_PUBLIC_URL` HTTPS.

### 5. Cloudinary

```env
STORAGE_PROVIDER="cloudinary"
CLOUDINARY_CLOUD_NAME="tu_cloud_name"
CLOUDINARY_API_KEY="tu_api_key"
CLOUDINARY_API_SECRET="tu_api_secret"
# Carpeta base en Cloudinary (se crean subcarpetas products/ y categories/)
CLOUDINARY_FOLDER="kano-tienda-1"
```

### 6. Disco persistente en VPS (Docker / Coolify / Easypanel / PM2)

Si no quieres usar servicios externos en un VPS:

1. Monta un **volumen persistente** en el contenedor, por ejemplo `/data/uploads` en tu VPS/Coolify (si no montas volumen persistente, las fotos se perderán al recrear el contenedor).
2. Configura las variables:

```env
STORAGE_PROVIDER="local"
LOCAL_UPLOAD_DIR="/data/uploads"
```

3. Las imágenes se guardarán como `/data/uploads/products/<uuid>.webp` y Next.js las servirá automáticamente en tiempo de ejecución mediante la ruta `src/app/uploads/[folder]/[filename]/route.ts` (`/uploads/products/<uuid>.webp`) sin reconstruir la app.
   - Si ejecutas el proyecto directamente con `pm2` / Node sin Docker, puedes omitir `LOCAL_UPLOAD_DIR` y se usará `public/uploads/` dentro del servidor (asegúrate de conservar esa carpeta fuera del borrado entre deploys).

---

## Cómo mantener un solo sistema para varios negocios

1. **Un solo repositorio base (`main`):** todos los despliegues (Vercel y VPS) apuntan al mismo código. Un arreglo en POS, Cajas, Inventario o Seguridad se corrige **una única vez** en `main`.
2. **Aislamiento total por `.env`:** cada negocio tiene su propia `DATABASE_URL` (su base PostgreSQL), su `SESSION_SECRET`, sus credenciales de almacenamiento (`STORAGE_PROVIDER` + claves o `S3_PREFIX`) y sus datos comerciales en `/portal/ajustes`.
3. **Al desplegar una actualización nueva:**
   - Si no cambió la base de datos (`src/db/schema.ts`), basta re-desplegar cada proyecto desde `main`.
   - Si agregaste tablas o columnas nuevas, ejecuta `pnpm exec drizzle-kit migrate` contra la base de datos de cada negocio antes o durante el arranque.

---

## Checklist rápido al dar de alta un cliente nuevo

- [ ] Definir `DATABASE_URL` y `SESSION_SECRET` únicos del cliente.
- [ ] Configurar `STORAGE_PROVIDER` y las credenciales de su almacenamiento (`vercel-blob`, `s3`, `cloudinary` o volumen `local`).
- [ ] Verificar que `S3_PUBLIC_URL` (si usa S3/R2/MinIO) sea `https://` y accesible desde el navegador sin bloqueo CORS/403.
- [ ] Abrir `/portal/inventario`, subir 1 producto con imagen WebP y confirmar que se guarda en el proveedor elegido y se visualiza tanto en `/portal/inventario` como en `/catalogo`.
