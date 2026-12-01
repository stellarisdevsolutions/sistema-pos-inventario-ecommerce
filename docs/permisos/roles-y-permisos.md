# Roles, Permisos y Control de Acceso (RBAC)

Referencia técnica y operativa de los cuatro roles del panel administrativo (`/admin/*`), sus alcances por módulo, las acciones críticas restringidas y las capas de seguridad implementadas en servidor.

---

## 1. Arquitectura de Seguridad en 4 Capas

El sistema no depende únicamente de ocultar botones en la interfaz; cada permiso se verifica en servidor antes de acceder a la base de datos:

1. **Bloqueo de rutas en el proxy ([`src/proxy.ts`](../../src/proxy.ts)):**
   - Verifica la cookie firmada `aura_session` mediante `decodeSessionToken` en toda ruta `/admin/:path*`.
   - Si no hay sesión válida, redirige a `/portal?returnTo=...`.
   - Si el rol no coincide con `ROUTE_PERMISSIONS`, redirige a la pantalla inicial del rol con `?denied=1`:
     - `admin` / `manager` → `/admin`
     - `cashier` → `/admin/ventas`
     - `warehouse` → `/admin/inventario`
2. **Menú lateral filtrado ([`src/components/layout/nav-items.ts`](../../src/components/layout/nav-items.ts)):**
   - Filtra `navigationItems` según `allowedRoles`, coincidiendo con las reglas de `proxy.ts`.
3. **Autorización obligatoria en Server Actions (`requireRole`):**
   - Todas las Server Actions administrativas ejecutan `await requireRole([...])` como primera instrucción antes de consultar o modificar PostgreSQL.
4. **Aislamiento de registros y doble custodia por PIN:**
   - El rol `cashier` tiene sus consultas filtradas por `userId` y requiere PIN HMAC válido de `admin` o `manager` (con protección contra fuerza bruta mediante `checkRateLimit`) para procesar devoluciones en POS.

---

## 2. Matriz de Acceso por Módulo

| Módulo | Ruta | `admin` | `manager` | `cashier` | `warehouse` |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Resumen** | `/admin` | ✅ | ✅ | ❌ | ❌ |
| **Punto de venta** | `/admin/ventas` | ✅ Completo | ✅ Completo | ✅ Propio (con turno) *(Inicio)* | ❌ |
| **Cajas y turnos** | `/admin/cajas` | ✅ Completo | ✅ Completo | ✅ Solo su turno | ❌ |
| **Inventario** | `/admin/inventario` | ✅ Completo | ✅ Completo | ❌ | ✅ Completo *(Inicio)* |
| **Compras** | `/admin/compras` | ✅ Completo | ✅ Completo | ❌ | ✅ Completo |
| **Proveedores** | `/admin/proveedores` | ✅ Crear / editar / eliminar | ✅ Crear / editar / pausar | ❌ | ✅ Solo lectura |
| **Ventas del día** | `/admin/reportes` | ✅ | ✅ | ❌ | ❌ |
| **Ventas y ganancias** | `/admin/analitica` | ✅ | ✅ | ❌ | ❌ |
| **Compras y devoluciones** | `/admin/informe-compras` | ✅ | ✅ | ❌ | ❌ |
| **Ajustes** | `/admin/ajustes` | ✅ Global + Cajas físicas | ✅ Solo Cajas físicas *(Global solo lectura)* | ❌ | ❌ |
| **Usuarios y roles** | `/admin/usuarios` | ✅ Completo | ❌ | ❌ | ❌ |

> **Nota sobre la tienda pública (`/`, `/catalogo`, `/producto/[slug]`, `/carrito`, `/deseos`, `/nosotros`, `/contacto`):** No requiere sesión. Cuando `enableStorefront` está desactivado desde **Ajustes**, estas rutas muestran la pantalla de tienda pausada mientras `/portal` y `/admin/*` siguen disponibles.

---

## 3. Qué Puede y Qué NO Puede Hacer Cada Rol

### Administrador (`admin`)
- **Acceso total** a todos los módulos, reportes y acciones del sistema.
- **Acciones exclusivas de `admin`:**
  - Ver, crear, editar, activar/desactivar usuarios y asignar o limpiar el PIN de autorización ([`src/app/admin/actions/users.ts`](../../src/app/admin/actions/users.ts)).
  - Modificar la **configuración global del negocio** en **Ajustes** vía `updateStoreSettingsAction` (switches de variantes, tienda online, Tarjeta, Otros medios, identidad del negocio y pie de tickets térmicos).
  - **Eliminar proveedores** definitivamente mediante `deleteSupplierAction` ([`src/app/admin/actions/suppliers.ts`](../../src/app/admin/actions/suppliers.ts)).
- Puede configurar un **PIN de supervisor** para aprobar devoluciones en POS.

### Supervisor de Tienda (`manager`)
- **Operación y control financiero completo:**
  - Acceso al Resumen, los 3 Reportes, Inventario, Compras y Punto de Venta.
  - Puede emitir **ventas administrativas fuera de caja**, **anular ventas** (`cancelSaleAction`) y realizar devoluciones.
  - En **Cajas**: puede abrir turnos para cualquier operador habilitado (excepto `warehouse`), ver montos esperados, aprobar arqueos ciegos, cerrar turnos directamente (`closeShiftAction`) y solicitar reconteos (`requestCashRecountAction`).
  - Puede configurar un **PIN de supervisor** para autorizar devoluciones POS de cajeros.
  - En **Proveedores**: puede crear, editar y pausar/activar proveedores.
  - En **Ajustes**: puede crear, editar, archivar, restaurar y eliminar cajas físicas sin historial.
- **Restricciones:**
  - **No puede** acceder a **Usuarios y roles** (`/admin/usuarios`).
  - **No puede** modificar la configuración global en **Ajustes** (`updateStoreSettingsAction` exige `admin`; la UI muestra las pestañas globales en modo solo lectura).
  - **No puede** eliminar proveedores (`deleteSupplierAction` exige `admin`).

### Cajero (`cashier`)
- **Pantalla inicial:** `/admin/ventas`. Solo tiene acceso a **Punto de venta** y **Cajas**.
- **En Cajas y turnos ([`src/app/admin/actions/cash-shifts.ts`](../../src/app/admin/actions/cash-shifts.ts)):**
  - `openShiftAction`: puede abrir turno únicamente para sí mismo (`effectiveUserId = sessionUser.id`) y máximo uno abierto a la vez.
  - `submitCashCountAction`: al finalizar la jornada envía su **conteo ciego** para revisión del supervisor.
  - `getClosedShiftsHistoryAction` y `getShiftSalesAction`: solo consulta **sus propios turnos cerrados**.
  - **No puede** abrir turno para terceros, ver arqueos ajenos, aprobar/cerrar turnos ni solicitar reconteos.
- **En Punto de venta ([`src/app/admin/actions/sales.ts`](../../src/app/admin/actions/sales.ts)):**
  - Solo puede cobrar con un **turno abierto** (no puede emitir ventas administrativas fuera de caja).
  - `getSalesHistoryAction`: solo ve **sus propias ventas** (`eq(schema.sales.userId, user.id)`).
  - **No puede anular ventas** (`cancelSaleAction` requiere `admin` o `manager`).
  - `refundSaleItemsAction`: solo puede procesar devoluciones parciales de **sus propias ventas** y obligatoriamente con un **PIN válido de `admin` o `manager`** (con límite de intentos contra fuerza bruta).

### Almacenero (`warehouse`)
- **Pantalla inicial:** `/admin/inventario`. Solo tiene acceso a **Inventario**, **Compras** y **Proveedores**.
- **En Inventario ([`src/app/admin/actions/products.ts`](../../src/app/admin/actions/products.ts), [`catalog-import.ts`](../../src/app/admin/actions/catalog-import.ts), [`upload.ts`](../../src/app/admin/actions/upload.ts)):**
  - Crear y editar productos/variantes, activar/desactivar, archivar, eliminar productos sin historial, gestionar categorías y marcas, subir imágenes, importar catálogo Excel, ver Kárdex y registrar bajas/mermas (`createInventoryAdjustmentAction`).
- **En Compras ([`src/app/admin/actions/purchases.ts`](../../src/app/admin/actions/purchases.ts)):**
  - Registrar compras (`createPurchaseAction`), recibirlas en almacén (`receivePurchaseAction`), anular compras (`cancelPurchaseAction`) y registrar devoluciones a proveedores (`returnPurchaseAction`).
- **En Proveedores ([`src/app/admin/actions/suppliers.ts`](../../src/app/admin/actions/suppliers.ts)):**
  - **Solo lectura** (`getSuppliersAction`). La interfaz oculta acciones de edición y el servidor bloquea crear, editar, pausar o eliminar proveedores.
- **Restricciones:**
  - **No puede** entrar a Resumen, POS, Cajas, Reportes, Usuarios ni Ajustes.

---

## 4. Acciones Críticas y Validación en Servidor

| Acción crítica | Archivo / Server Action | Roles permitidos | Regla adicional de seguridad |
| :--- | :--- | :--- | :--- |
| Gestión de usuarios y PINs | `actions/users.ts` | `admin` | PIN cifrado con HMAC (`encodeSupervisorPin`) |
| Ajustes globales del negocio | `updateStoreSettingsAction` | `admin` | Singleton `id = 1` validado con Zod |
| Gestión de cajas físicas | `actions/cash-shifts.ts` | `admin`, `manager` | Solo elimina si no tiene turnos; archiva si tiene historial |
| Apertura de turno | `openShiftAction` | `admin`, `manager`, `cashier` | `cashier` forzado a `sessionUser.id`; índices únicos impiden doble turno |
| Aprobación y cierre de arqueo | `closeShiftAction`, `requestCashRecountAction` | `admin`, `manager` | Cierre ciego / auditoría de diferencias |
| Venta fuera de caja (administrativa) | `createSaleAction` | `admin`, `manager` | Rechaza explícitamente a `cashier` si `isAdministrativeSale = true` |
| Anulación completa de venta | `cancelSaleAction` | `admin`, `manager` | Repone stock y Kárdex atómicamente |
| Devolución parcial de venta | `refundSaleItemsAction` | `admin`, `manager`, `cashier` | Requiere PIN de `admin`/`manager` + rate limit; `cashier` solo sobre sus ventas |
| Eliminar proveedor | `deleteSupplierAction` | `admin` | `manager` puede crear/editar/pausar; `warehouse` solo lectura |

---

## 5. Notas de Control Interno (Decisiones Opcionales)

Durante la auditoría del modelo actual se verificó que no existen brechas entre UI y servidor. Como referencia para futuras reglas de control interno si la operación crece:

1. **Bajas/mermas por `warehouse`:** actualmente `createInventoryAdjustmentAction` permite a `warehouse` registrar bajas dejando `authorizedByUserId = null` para trazabilidad en auditoría. Si se requiere doble custodia estricta, puede exigirse PIN de `admin`/`manager` como en devoluciones POS.
2. **Acciones destructivas en inventario y compras por `warehouse`:** actualmente `warehouse` tiene acceso completo para anular/devolver compras y eliminar categorías/marcas o productos sin historial; si se desea restringir esas acciones únicamente a supervisión, basta ajustar `requireRole(["admin", "manager"])` en esas actions específicas.
