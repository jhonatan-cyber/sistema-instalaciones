# Plan de limpieza y refactor — Workspace `sistema-instalaciones`

> Documento de seguimiento. Marca las casillas a medida que avanzas.
> Última actualización: **2026-12-12**

---

## 1. Objetivo

Eliminar código muerto, archivos basura y duplicación de los tres proyectos
(`sentrix-admin`, `sentrix-ecomerce`, `sentrix-app`), reparar el tooling/CI y
reducir la deuda estructural, **sin cambiar comportamiento**.

---

## 2. Estado verificado (línea base revalidada)

| App                | `type-check` | `lint`                  | Tests       | Archivos de test |
| ------------------ | ------------ | ----------------------- | ----------- | ---------------- |
| `sentrix-admin`    | ✅           | ✅ (0 errores, 1 aviso) | 1.884/1.884 | 406              |
| `sentrix-ecomerce` | ✅           | ✅                      | 352/352     | 61               |
| `sentrix-app`      | ✅           | ✅                      | 228/228     | 43               |

**Ejecución revalidada el 2026-12-12 con Bun 1.4.0**, dentro del directorio de
cada aplicación. El aviso actual de admin es `@next/next/no-location-assign-relative-destination`
en `components/settings/use-account-data-management.ts:96`; no bloquea lint.
La suite estándar de admin excluye las pruebas de integración y Playwright, por
lo que estos conteos no afirman que se haya validado una base de datos ni E2E.
Los datos anteriores de 1.745/1.747, 1.761/358, 1.790/369, 1.792/371,
1.830/384, 1.834/385 y 1.866/397 tests de admin quedan como histórico. La última
suite completa pasó 1.884/406 el 2026-12-12 y actualiza la línea base tras los
tests de IA, PWA, Storefront, payroll y flujos móviles.

---

## 3. Reglas de trabajo

- [x] Crear una rama: `chore/limpieza-workspace`.
- [ ] Un **commit por app y por fase** (permite revertir un lote aislado).
- Después de cada extracción: ejecutar pruebas enfocadas del módulo y `type-check` + `lint` de la app tocada.
- Al cerrar cada fase: ejecutar la suite completa (`type-check`, `lint` y `test`) de cada app afectada; si el cambio es compartido, de las tres.
- [ ] No mezclar en el mismo commit borrado de código y cambios de comportamiento.
- [ ] Antes de borrar un archivo, confirmar que no tiene imports (el listado de
      esta auditoría ya lo hizo, pero revalidar si pasó tiempo).
- El umbral de 400 líneas activa revisión de cohesión; no obliga a dividir un
  archivo si la extracción fragmentaría una responsabilidad coherente.

---

## 4. Resumen de progreso

| Fase | Descripción                         | Esfuerzo    | Estado                                                                                                                     |
| ---- | ----------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| 0    | Basura y artefactos                 | ~1 h        | 🟢 Hecho (assets y respaldos verificados ausentes; PWA regenerada)                                                         |
| 1    | Código muerto                       | ~2–3 h      | 🟢 Hecho (149 archivos borrados)                                                                                           |
| 2    | Dependencias y scripts muertos      | ~2 h        | 🟢 Hecho (inventario repetido; falsos positivos documentados)                                                              |
| 3    | CI, Husky y workspace               | ~3 h        | 🟢 Hecho (PR #3: checks de las tres apps y E2E críticos de admin en verde)                                                  |
| 4    | Regla `no-unused-vars` + 604 avisos | ~1 día      | 🟢 Hecho (604 → 0)                                                                                                         |
| 5    | Imágenes / rendimiento              | ~1 día      | 🟢 Hecho (`next/image` + optimización activa y medida; piloto Server Component en `/dashboard`, ver §10.1)                 |
| 6    | Consolidación estructural           | 1–2 semanas | 🟢 Hecho en el alcance acordado: transferencias consolidadas, seis componentes UI compartidos y dominios activos separados |
| 7    | Trocear monolitos                   | 2–3 semanas | 🟢 Hecho: censo de fuentes >400 completo, C5 sin candidatas; excepciones y tests documentados (§12)                        |

---

## 5. Fase 0 — Basura y artefactos (riesgo nulo)

**Objetivo:** −70 MB y repo limpio. No toca código.

- [x] Borrar `sentrix-ecomerce/.impeccable/` (32,2 MB)
- [x] Borrar `sentrix-ecomerce/.playwright-cli/` (34,7 MB)
- [x] Borrar `.archify/` en la raíz (1,5 MB)
- [x] Borrar `sentrix-admin/tsconfig.tsbuildinfo` (1,06 MB)
- [x] Borrar `sentrix-ecomerce/tsconfig.tsbuildinfo` (330 KB)
- [x] Borrar `sentrix-admin/playwright-report/` (522 KB)
- [x] Confirmar ausencia de `sentrix-admin/backups/` (806 KB; autorización
      explícita recibida; ya no existía al revalidar y no se borró en esta sesión)
- [x] Borrar árboles de carpetas vacías (0 archivos):
  - [x] `sentrix-admin/ecomerce-somme/`
  - [x] `sentrix-admin/sentrix-admin/`
  - [x] `sentrix-app/ecomerce-somme/`
  - [x] `sentrix-app/sentrix-admin/`
  - [x] `sentrix-app/sentrix-app/`
  - [x] `sentrix-ecomerce/ecomerce-somme/`
  - [x] `sentrix-ecomerce/somme/`
- [x] Borrar rutas vacías de technical-visits:
  - [x] `sentrix-admin/app/(protected)/technical-visits/`
  - [x] `sentrix-admin/app/api/technical-visits/`
  - [x] `sentrix-admin/app/api/mobile/v1/technical-visits/`
- [x] Actualizar `.gitignore` con (`.impeccable/`, `.playwright-cli/`,
      `.archify/`; `playwright-report/`, `backups/`, `*.tsbuildinfo` ya estaban):
  ```
  .impeccable/
  .playwright-cli/
  .archify/
  playwright-report/
  backups/
  *.tsbuildinfo
  ```

**Assets sin referencias (estado verificado):**

> ✅ Ausencia verificada después de recibir autorización explícita. Los archivos
> ya no existían cuando se comprobaron, así que no se borraron en esta sesión.

- [x] Ausente: `sentrix-admin/public/brand/sentrix-mark.svg` (590 KB, PNG en base64)
- [x] Ausente: `sentrix-ecomerce/public/brand/sentrix-mark.svg` (590 KB, idéntico)
- [x] Ausente: `sentrix-app/assets/images/sentrix-mark.svg` (176 KB)
- [x] Ausente: `sentrix-ecomerce/public/img/qr.png` (190 KB)
- [x] Ausentes los 11 hero `.jpg` (~596 KB); permanecen las 11 variantes `.webp`
- [x] Ausentes `hero-loop.webm` y poster (~623 KB); ficha de procedencia conservada
- [x] Ausente: `public/placeholder.svg`
- [x] Corregir `sentrix-admin/scripts/generate-sentrix-brand-assets.mjs`:
      rutas actualizadas a `sentrix-*` y retirada la generación de SVG con PNG
      base64 (~590 KB). No se ejecutó para evitar sobrescribir assets existentes.

**Verificación:** los paths enumerados y `sentrix-admin/backups/` ya estaban
ausentes al revalidar. `bun run build` de ecommerce regeneró `public/sw.js` y
una búsqueda confirmó que no contiene rutas a esos assets. El árbol de Git no
se considera limpio: ya tenía cambios preexistentes extensos.

---

## 6. Fase 1 — Código muerto confirmado

**Objetivo:** −11.000 líneas sin referencias.

### 6.1 `sentrix-admin` — 78 archivos / 4.862 líneas ✅

Se re-escanearon imports (relativos y alias `@/`) y se borró en cascada hasta
estabilizar. Backups locales de cada lote en `.tmp-admin-*.tar.gz` hasta validar.

- [x] Componentes de features retiradas: `components/vehicles` (5),
      `components/users` (2), `components/categories` (2), `components/pwa` (3),
      `components/notifications` (3), `components/common` (4),
      `components/roles/roles-pagination.tsx`, `components/admin/...`,
      `components/store-orders/...`, `components/purchases/...-lazy`,
      `components/quotations/...-lazy`
- [x] 5 hooks sin uso (`use-file-picker`, `use-file-save`,
      `use-offline-operation`, `use-responsive-config`, `use-stock-entries`)
- [x] `lib/lazy-react-to-print.ts`, `lib/file-system.ts`,
      `lib/server/rate-limit.ts`, `lib/view-transitions.ts`,
      `lib/wake-lock-manager.ts`
      (se conserva `lib/push-notifications-server.ts`: sí se usa)
- [x] Validaciones Zod sin uso (`modules/*/application/validations/*`)
- [x] `schemas/roles/index.ts`
- [x] `modules/product-catalog/domain/product-catalog.ts`
- [x] Barrels muertos (`modules/*/domain/services/index.ts`,
      `modules/products-catalog/application/**/index.ts`, etc.)
- [x] Cascada del módulo duplicado `modules/products-catalog`: 9 use cases,
      validators, DTO y `prisma-stock-transfer-query-repository.ts`
- [ ] Queda un **islote muerto** `modules/products-catalog/{application,domain,infrastructure}`
      (se importan entre sí, sin entrada desde la app) → resolver en Fase 6

Conservados por ser configs por convención: `ecosystem.config.json`,
`prisma.config.ts`, `vitest.components.config.ts`, `vitest.integration.config.ts`.

### 6.2 `sentrix-ecomerce` — 53 archivos ✅

- [x] 11 componentes de tienda sin uso (`components/store` 6 +
      `components/store/home` 6, incl. `product-list-item.tsx`)
- [x] 41 archivos shadcn/ui sin importar (incl. `sidebar.tsx`)
- [x] `components/ui/use-toast.ts` (duplicado; el real es `hooks/use-toast.ts`)
- [x] `components/ui/use-mobile.tsx` (duplicado; el real es `hooks/use-mobile.ts`)

Conservados: `lighthouserc.js` (lo carga `lhci autorun`) y `proxy.ts`
(middleware de Next 16).

### 6.3 `sentrix-app` — plantilla Expo muerta ✅ (18 archivos)

Confirmado contra `.expo/types/router.d.ts`: todas las rutas salen de `src/app`.

- [x] `app/` raíz (7 archivos) — Expo Router usa `src/app`
- [x] `components/` raíz (8 archivos)
- [x] `constants/Colors.ts`
- [x] `assets/fonts/SpaceMono-Regular.ttf`
- [x] `src/features/catalog/inventory-import-sheet.tsx`
- [x] Re-escaneo final: **0 archivos sin referencias**

**Verificación por app:**

```powershell
cd sentrix-admin    ; bunx tsc --noEmit ; bun run lint
cd sentrix-ecomerce ; bunx tsc --noEmit ; bun run lint ; bun run test
cd sentrix-app      ; bunx tsc --noEmit ; bun run lint ; bun run test
```

---

## 7. Fase 2 — Dependencias y scripts muertos ✅

Cada candidata se verificó con `rg` (fuera de `node_modules`/`.next`) antes de
quitarla. Los paquetes Radix que solo usaban componentes `ui` vivos se
conservaron.

### 7.1 Quitar dependencias ✅

- [x] `sentrix-admin` (18 quitadas): `@radix-ui/react-accordion`,
      `@radix-ui/react-aspect-ratio`, `@radix-ui/react-collapsible`,
      `@radix-ui/react-context-menu`, `@radix-ui/react-hover-card`,
      `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`,
      `embla-carousel-react`, `input-otp`, `react-resizable-panels`, `vaul`,
      `@tanstack/react-virtual`, `tailwindcss-animate`,
      `@vitest/coverage-v8` (la cobertura usa Istanbul), `@types/exceljs`
      (exceljs trae tipos), `baseline-browser-mapping`, `@next/bundle-analyzer`
- [x] `sentrix-ecomerce`: `date-fns`, `immer`, `use-sync-external-store`,
      `tailwindcss-animate`
- [x] `sentrix-ecomerce`: `@lhci/cli` se conserva por el script `lighthouse` y
      `postcss-load-config` por el tipo JSDoc de `postcss.config.mjs`; `sharp`
      queda como dependencia de Next, que lo carga dinámicamente en su
      optimizador de imágenes y falla si no está instalado.
- [x] `sentrix-app`: `expo-linking` **se conserva** (solo aparece en
      `package.json`, pero es requisito del runtime de Expo Router y no se pudo
      validar en dispositivo/simulador)
- [x] Repetir el inventario de dependencias: 0 paquetes declarados sin uso
      confirmado. Knip marca `sharp`, que Next carga indirectamente para
      `next/image`; `expo-system-ui` y `expo-updates` son plugins automáticos de
      Expo SDK 58 con fallback, no imports de la app.

### 7.2 Scripts ✅

- [x] `sentrix-admin`: eliminados `build:analyze` y `analyze:bundle` junto con
      `@next/bundle-analyzer` (no estaban cableados en `next.config.mjs`)
- [x] `sentrix-app`: `test` = `bun test` y `test:watch` = `bun test --watch`.
      Se mantiene Bun (el proyecto no tiene Vitest). Además de simplificar, la
      suite pasó de 193 a **217 tests / 41 archivos**: la lista explícita omitía
      5 archivos de test que nunca se ejecutaban
- [x] `cap:sync` eliminado con los hooks duplicados de las apps (ver Fase 3)

**Verificación:** `bun install` en cada app y en la raíz; `tsc` + `lint` en
verde en las tres; tests: admin 1.745/1.745, ecommerce 345/345, app 217/217.

---

## 8. Fase 3 — CI, Husky y workspace (configurado; PR de validación pendiente)

- [x] `.github/workflows/affected-tests.yml` reescrito para `sentrix-admin`,
      `sentrix-ecomerce`, `sentrix-app`; detecta solo las apps afectadas y añade
      `concurrency` para cancelar ejecuciones obsoletas
- [x] Workflows internos movidos a la raíz (GitHub ignoraba los de subcarpetas):
      `.github/workflows/deploy-admin.yml` y `.github/workflows/deploy-ecommerce.yml`,
      con `working-directory` por app; el `ci.yml` de ecommerce se eliminó porque
      sus pasos ahora viven en `affected-tests.yml`
- [x] Jobs por app con `type-check` + `lint` + `test` (admin con Postgres de
      servicio por el `postinstall` de Prisma)
- [x] Husky migrado a la raíz (`package.json` raíz + `.husky/{pre-commit,pre-push,commit-msg}`):
      los `.husky/` de las apps nunca se ejecutaban porque el repo git está en la
      raíz (husky avisaba `.git can't be found`). `pre-commit` corre ESLint sobre
      los archivos staged de cada app + boundary de ecommerce; `pre-push` solo
      type-check de las apps afectadas; `commit-msg` conserva la convención
- [x] `cap:sync` eliminado (el script no existe en `package.json`)
- [x] `somme.code-workspace` apunta a las tres carpetas `sentrix-*`
- [ ] Verificar que un PR de prueba dispara el workflow correcto — **no
      verificable desde el entorno local**; validar con el primer PR

**Criterio de aceptación:** un push/PR ejecuta tests de la app afectada y falla
si `tsc` o `lint` fallan.

---

## 9. Fase 4 — Calidad: `no-unused-vars` ✅

Medición real al activar la regla: **604 avisos en 254 archivos** (no 498).

- [x] Reactivar `@typescript-eslint/no-unused-vars` en
      `sentrix-admin/eslint.config.mjs` con
      `argsIgnorePattern`/`varsIgnorePattern`/`caughtErrorsIgnorePattern: "^_"`
      e `ignoreRestSiblings`
- [x] Resolver los 604 diagnósticos: 264 imports, 146 declaraciones,
      73 props de parámetros, 70+17 desestructuraciones, 19 parámetros, 6
      funciones, 8 tipos/interfaces y 1 expresión
  - Codemod con la API de TypeScript (AST) para eliminar imports, variables,
    props, parámetros y tipos sin uso.
  - Revisión manual de los casos con efectos: se restauraron 14 archivos donde
    el codemod habría borrado llamadas (`await apiFetchJson`, `assert…`,
    `persist…`, `import('jspdf-autotable')`, seeds de tests, etc.). Esas
    llamadas se conservan como sentencias (`await f()`) y solo se elimina la
    variable sin uso.
  - `catch (error)` sin uso pasó a `catch {`; parámetros obligatorios por firma
    se marcaron `_nombre`.
- [x] `sentrix-ecomerce`: 0 avisos al activar la regla.
- [x] `sentrix-app`: su configuración (`eslint-config-expo`) no registra el
      plugin de TypeScript, así que la regla no aplica; `expo lint` queda en 0.

**Verificación:** admin `tsc` + `lint` en verde (0 avisos) y **1.745 tests / 356
archivos** en verde.

---

## 10. Fase 5 — Rendimiento (admin) ✅

- [x] Quitar `images.unoptimized: true` de `next.config.mjs`
- [x] Restringir `allowedDevOrigins` a las direcciones IPv4 no internas que
      devuelve `networkInterfaces()`; evita el wildcard y permite probar desde
      la red local. Pendiente comprobar desde un dispositivo en LAN.
- [x] Migrar los `<img>` a `next/image`: 17 de los 19 (4 en `product-form`,
      `order-detail-modal`, `installation-print`, `installation-details-dialog`,
      `complete-installation-dialog`, 3 en `brand-form-dialog`,
      `ui/product-image`, `sale-detail-dialog`, `privacy-security-settings`,
      `purchase-details-dialog`, `role-details-dialog`,
      `quotation-detail-dialog`). Los 2 restantes no son migrables: el `<img>`
      de `sale-detail-dialog` vive dentro de un string HTML para impresión y el
      de `field-item-input-group.test.tsx` es un fixture de test
- [x] `blob:`/`data:` con `unoptimized` (previews de subida y QR 2FA); el resto
      pasa por el optimizador con `width`/`height` o `width={0} height={0}` +
      `sizes` cuando la foto no declara dimensiones
- [x] Arreglado el motivo por el que la optimización no tenía efecto: el
      `node_modules` local era un layout de pnpm antiguo con dos copias de
      `sharp` (0.34.5 anidada en Next + 0.35.3 raíz), y Next caía en silencio al
      original. `package.json` ya tiene el override `sharp@<0.35.0`, así que se
      alineó el symlink local; `bun install --frozen-lockfile` no reporta cambios
- [x] Auditar los 349 componentes `"use client"` de 485. Resultado: prácticamente no hay migrables sin reescribir el data fetching. 212 archivos de
      `components/` llevan `"use client"` y unos 20+ son presentacionales sin
      hooks/handlers (`*-stats`, `commissions-table`, `dashboard-stats`…), pero
      **todos se renderizan desde páginas cliente**: quitar la directiva no saca ni
      un byte del bundle (seguirían en el grafo cliente). Las 41 páginas protegidas
      delegan en hooks cliente (`useBrandsManagement`, `useSalesManagement`…), así
      que no pueden ser Server Components sin rehacer esa capa por página.

### 10.1 Piloto Server Component en `/dashboard`

El hallazgo que hizo viable el piloto: la sesión ya era cookie httpOnly
(`sessionId`, la pone `/api/auth/login` y la resuelve `lib/auth.ts`), no solo
`localStorage`. Entonces:

- `lib/server/dashboard-session.ts`: resuelve la sesión desde la cookie
  (`next/headers` + Prisma), replica las comprobaciones de `lib/auth.ts` y calcula
  `isAdmin` (`isAdministratorRoleName`) y `canViewDashboard`. Sin sesión →
  `redirect('/login')`.
- `lib/server/dashboard-data.ts` (`getDashboardInitialData`): llama directo a los
  casos de uso (`getDashboardStatsWithPrisma`, `getDashboardChartsWithPrisma`,
  `listBranches`) con `Promise.allSettled`-like; si una falla devuelve `null`/`[]`
  y el cliente refetchea como antes.
- `app/(protected)/dashboard/page.tsx`: Server Component (`export const dynamic =
'force-dynamic'`). Permisos en servidor; no-admin → `AdaptiveDashboard` sin
  consultar datos completos; admin → `DashboardView` con los datos iniciales.
- `components/dashboard/dashboard-view.tsx`: cliente, extraído de la antigua
  página. Mantiene polling 60s, refresco manual con toasts y filtros. Los hooks
  (`useDashboardStats/Charts/Branches`) aceptan `initialData` (con
  `initialDataUpdatedAt` + `staleTime` = intervalo de polling para no refetchear al
  montar). El `financial` **no** se precarga: sus fechas por defecto se calculan en
  el navegador (riesgo de zona horaria) y sus tarjetas ya toleran `isLoading`.

**Verificación:** `bun run build` OK (`ƒ /dashboard`). Con una sesión real en
Playwright, al cargar `/dashboard` **no se pide** `/api/dashboard/stats`,
`/api/dashboard/charts` ni `/api/branches` (los datos vienen en el payload RSC);
solo `/api/dashboard/financial`. Limitación: el guard cliente (`layout-protected`)
aún muestra "Cargando…" hasta leer `localStorage`, así que el HTML inicial no
incluye el contenido visible, pero sí elimina el waterfall de peticiones.

- [x] Medir antes/después con Lighthouse 12 (móvil, `/login`, única página
      pública sin credenciales): peso total **344,7 KB → 326,1 KB (−18,6 KB)**,
      `image-delivery-insight` **24 KB desperdiciados → 0** (score 0,5 → 1,0).
      Rendimiento se queda en la banda 97–100 en ambas versiones (la página ya
      era rápida; la varianza entre corridas es mayor que la mejora)

**Limitación de la medición:** el resto de pantallas exige sesión y base de
datos; el efecto real de la migración (miniaturas de productos, vouchers,
fotos de instalación) no se pudo medir con Lighthouse sin credenciales.

**Verificación:** `tsc` 0, `lint` 0, **356 archivos / 1.745 tests** en verde
(se actualizó el mock global de `next/image` en `test/setup.ts`, que devolvía
un objeto en vez de un elemento).

**Tras el piloto RSC (§10.1):** tests de `page.test.tsx` reescritos para el Server
Component (mockea `dashboard-session`/`dashboard-data`) y la lógica de refresco
movida a `components/dashboard/dashboard-view.test.tsx`. Verificación final:
`tsc` 0, `lint` 0, **357 archivos / 1.747 tests** en verde.

---

## 11. Fase 6 — Consolidación estructural (completada en el alcance acordado)

- [x] Extraer `packages/ui` con los seis componentes equivalentes confirmados
      (`card`, `checkbox`, `label`, `skeleton`, `toast`, `tooltip`) y `cn`;
      mantener locales las cinco implementaciones compartidas con diferencias
- [x] Consolidar la orquestación duplicada de transferencias de stock; conservar
      las rutas públicas de `modules/inventory` y `modules/stock-transfers`
- [x] Definir límites de `modules/products`, `modules/products-catalog` y
      `modules/product-catalog`; mantenerlos separados porque exponen contratos
      distintos y todos tienen consumidores activos
- [x] Mantener schemas Zod por aplicación mientras admin use Zod 3 y ecommerce
      Zod 4; no compartir ni modificar versiones como efecto lateral de UI

La comparación actual encontró 11 nombres UI comunes, no los ~22 estimados en
la auditoría anterior. Se comparte solo el código equivalente; los imports,
lockfiles y procesos de instalación/despliegue permanecen independientes.

### 11.1 El «islote» `modules/products-catalog` (resuelto: falso positivo)

La Fase 1 lo había dejado pendiente por parecer autónomo. La revalidación
muestra que **no está muerto**:

- 28 archivos externos importan su `infrastructure/` o `domain/services/`
  (`ProductMapper`, `CatalogSyncService`, `catalog-sync`, `create-product`,
  `stock-movements`, `inventory-metrics`, `pricing`, `TransactionPresenter`,
  `PusherInventoryPublisher`, `DeduplicationService`).
- `application/ports/*` y `application/dto/ProductDTO.ts` los consume
  `ProductMapper` (solo tipos); `domain/entities/Product.ts` lo consume
  `CatalogSyncService`.

Los módulos de productos no se fusionan: sus modelos y APIs no son equivalentes.
`modules/products` mantiene CRUD de productos por sucursal, historial, métricas,
exportación y precios para las APIs móviles y formularios; depende de
`products-catalog` para sincronización y serialización. `modules/products-catalog`
contiene sincronización del catálogo, mapper, operaciones de stock, pricing y
publicación/realtime, con 28 consumidores externos registrados. El módulo
singular `modules/product-catalog` lista el catálogo y actualiza promociones,
expuesto por dos rutas administrativas. No se eliminan ni se cambian esas
fachadas por similitud de nombre.

### 11.2 Transferencias de stock (consolidación aplicada)

- `modules/stock-transfers/application/use-cases/create-completed-stock-transfer.ts`
  contiene ahora la orquestación común y acepta una estrategia de movimiento de
  stock. La ruta de transferencias conserva la estrategia basada en su repositorio;
  la operación de stock-entry entrega su `StockMovementService` existente.
- Las rutas de compatibilidad de `modules/inventory` siguen disponibles: puertos
  y validación reusan los contratos canónicos, su caso de uso delega y traduce
  `StockTransferDomainError` a `InventoryDomainError`, y la fachada de listado se
  reexporta desde `modules/stock-transfers`.
- Se conservan dos adaptadores Prisma: el de inventario y el de transferencias
  tienen contratos de error distintos cuando falta el producto del catálogo.
  Cada consumidor sigue pasando el mismo cliente transaccional; no se mueve el
  límite `$transaction` ni se cambia el orden de registro/ajustes.
- Caracterización cubre transferencia válida, sucursal igual, origen ausente,
  stock insuficiente, creación del producto destino y rollback cuando falla un
  ítem posterior; la API conserva permisos, mensajes y notificación posterior al
  commit.

### 11.3 Paquete local `packages/ui` (extracción aplicada)

- Comparación de los 11 nombres compartidos de `components/ui`: `card`,
  `checkbox`, `label`, `skeleton`, `toast` y `tooltip` coinciden en exports,
  props/variantes y clases; sus implementaciones viven en `packages/ui/src` y las
  rutas originales son fachadas de compatibilidad. `cn` también se reexporta
  desde el paquete; los hooks de toast permanecen por aplicación.
- Se mantienen locales `button` (variantes/clases divergentes), `dialog`
  (layout, accesibilidad y `showCloseButton` divergentes), `dropdown-menu`
  (z-index/clases), `input` (admin capitaliza palabras en blur) y `select`
  (z-index/clases). No se unifican por semejanza superficial.
- `packages/ui/package.json` declara React/React DOM y Radix/Lucide/CVA/clsx/
  tailwind-merge como peers. Cada aplicación depende de `file:../packages/ui` y
  actualizó su propio `bun.lock`; el lockfile raíz no se usa como workspace.
- Next usa un `Turbopack root`/`outputFileTracingRoot` común y aliases relativos
  por aplicación a `packages/ui/src` y sus peers locales. Es necesario porque
  Turbopack no puede parsear el redirect `package.json` que Bun crea para una
  dependencia `file:`; `@source` incorpora las clases del paquete a Tailwind.
- Type-checking usa declaraciones públicas basadas en React/Radix y resuelve
  esos tipos desde los `node_modules` de cada app; Zod y sus schemas continúan
  locales (admin Zod 3, ecommerce Zod 4).
- Verificación del paquete: instalaciones `bun install --frozen-lockfile`,
  type-check y builds de producción de ambas apps OK; admin generó 127 páginas y
  ecommerce 17. El código compartido aparece en chunks server/client de ambas
  salidas. Suites: admin componentes 637 tests/99 archivos, ecommerce 345/58;
  lint sin errores (admin mantiene 1 aviso preexistente).
- Admin build conserva tres avisos previos de trazado amplio por acceso
  dinámico a archivos en almacenamiento; no impidieron build ni TypeScript.

---

## 12. Fase 7 — Trocear monolitos

Orden sugerido (mayor a menor impacto):

- [x] `sentrix-admin/components/.../schedule-installation-form.tsx` — troceado (orquestador 118)
- [x] `sentrix-admin/.../product-form.tsx` — troceado (orquestador 206)
- [x] `sentrix-admin/.../quotation-form-dialog.tsx` — troceado (orquestador 151)
- [x] `sentrix-admin/components/sales/sale-detail-dialog.tsx` — 1.461 → diálogo 297, pantalla 395, impresión 297, utilidades 115, contenido PDF 198 y estilos PDF 222 (<400 cada uno)
- [x] `sentrix-admin/lib/pwa-db.ts` — de 1.045 a 83 líneas; esquema, operaciones comunes y cachés extraídos a `pwa-db-instance.ts`, `pwa-db-core.ts` y módulos de caché por grupo (todos <400 líneas)
- [x] `sentrix-admin/.../prisma-order-repository.ts` — 1.249 → 1.090 → facade 366; creación (331) y procesamiento (393) movidos a módulos dedicados; exportaciones públicas y transacciones conservadas
- [x] `sentrix-app/src/features/.../quotations-view.tsx` — 1.558 → 375; estilos (392), componentes (315), fecha (205), utilidades (35), picker (146), diálogos (291), pantalla del formulario (388), paso de productos (146), modelo (65), hook del catálogo (167), listado (208) y hook del formulario (372) extraídos; todos <400
- [x] `sentrix-app/src/.../mobile-api.ts` — 1.187 → 296; ventas/cotizaciones, caja/gastos, catálogo y administración extraídos a `mobile-api-sales.ts`, `mobile-api-cash.ts`, `mobile-api-catalog.ts`, `mobile-api-management.ts` y `mobile-api-branches-brands.ts` (todos <400)
- [x] `sentrix-ecomerce/lib/api.ts` — 1.181 → 373; URL de imágenes (`api-image-urls.ts`, 130), normalizadores (`api-normalizers.ts`, 276; `api-product-normalizer.ts`, 236), endpoints de producto (`api-product-endpoints.ts`, 389) y categorías (`api-category-endpoints.ts`, 77) separados; política de caché (12) y utilidades de respuesta (23), todos <400
- [x] `sentrix-ecomerce/app/checkout/page.tsx` — 992 → 389; schema y tipos (77), hook de opciones (95), formulario (235), resumen (84), pago (201) y avisos (209) extraídos

Meta: todos los monolitos del inventario inicial quedan por debajo de 400 líneas;
el refactor del paso 4 añade un agregador de historial de 535 líneas que se
documenta como excepción cohesionada y se vuelve a censar en el paso 5.

### 12.1 Repositorios Prisma (paso 4 completado)

- `prisma-product-repository.ts` se redujo de 1.193 a 230 líneas: mantiene las
  consultas públicas y reexporta las fachadas de creación y escritura.
  `prisma-product-create-repository.ts` (134) conserva catálogo, cobertura de
  sucursales, auditoría y notificación posterior al commit;
  `prisma-product-write-repository.ts` (310) mantiene update/delete/toggle y
  sus sincronizaciones dentro del límite transaccional original.
- `prisma-installation-repository.ts` se redujo de 938 a 10 líneas y conserva
  sus exports. Lecturas/productos de vehículo (219), creación (304), update
  (119), delete (46), mapeo (116) y notificación a operadores (113) pasan a
  módulos dedicados; la actualización relacionada de `sale` sigue en la misma
  transacción.
- `PrismaProductQueryRepository` hereda el historial desde
  `prisma-product-history-repository.ts` (535). Excepción: un solo read-model
  agrega eventos de stock, retiros, transferencias, compras, ventas, vehículos y
  auditoría, deduplica entradas y ordena una cronología común. La prueba protege
  el filtro de ventas sin padre y el mapeo/orden de entradas de stock; añadir
  fuentes independientes sigue siendo una decisión por cohesión, no por líneas.
- Verificación admin tras la extracción: suite completa 1.774 tests/361 archivos,
  type-check y lint OK; luego se añadió el caso de historial y pasó 2/2 focalizado.
  `next build` completó compilación, TypeScript y 127 páginas; los tres avisos de
  trazado dinámico de uploads se mantienen como advertencias no bloqueantes.

### 12.2 Vista móvil de instalaciones (extracción aplicada)

- `sentrix-app/src/features/modules/installations-view.tsx` bajó de 1.043 a 399
  líneas. Header/agenda, tarjetas, hojas, detalle, formulario, estilos y modelo
  quedan en módulos separados; `installations-view` mantiene estado, callbacks,
  carga y guardado.
- La extracción conserva textos, reglas de stock por producto, nota obligatoria
  para visitas técnicas, permisos del flujo y callbacks de finalización.
- Verificación: `typecheck`, `lint` y `bun test` OK (219 tests/41 archivos); el
  modelo ahora caracteriza calendario, agenda, etiquetas, asignación y mapeo de
  materiales.

### 12.3 Privacidad y seguridad (extracción aplicada)

- `privacy-security-settings.tsx` queda como composición (106 líneas); defaults,
  normalización y opciones viven en `privacy-security-settings-model.ts` (104).
  Preferencias/2FA/guardado están en `use-privacy-preferences.ts` (220), sesiones
  en `use-active-sessions.ts` (110) y exportación/eliminación en
  `use-account-data-management.ts` (112).
- Las tarjetas de seguridad, privacidad, sesiones y datos, además del diálogo
  2FA, reciben valores y callbacks; la autenticación y los endpoints siguen en
  los hooks. Tests cubren defaults aislados y merge de preferencias.

### 12.4 Notificaciones PWA (extracción aplicada)

- `lib/pwa-notifications.ts` queda como facade (332 líneas); eventos y payloads
  están en `pwa-notification-events.ts` (106), temporizadores en
  `pwa-notification-scheduler.ts` (103), registro/reintentos/push en
  `pwa-push-subscription.ts` (329) y contratos en `pwa-notification-types.ts` (44).
- La facade conserva exports, singleton y métodos públicos; envío, VAPID,
  reintentos, cancelación y las rutas de suscripción no cambian.
- Tests focalizados cubren payloads/validación de eventos, planificación y
  cancelación de temporizadores, y la ruta sin soporte de Service Worker (6 tests).
- ESLint mantiene una advertencia no bloqueante en
  `use-account-data-management.ts:96` (`no-location-assign-relative-destination`),
  heredada del flujo de eliminación y trasladada con él.

### 12.5 Solicitudes de cotización (extracción aplicada)

- `app/(protected)/store-quote-requests/page.tsx` bajó de 932 a 358 líneas.
  Tipos/formatos y estados viven en `quote-requests-model.ts`; la tabla/filtros
  y el modal de detalle pasaron a componentes presentacionales. Permiso,
  búsqueda, mutations de estado y llamadas API permanecen en la página.
- Tests del modelo cubren estados normalizados y etiquetas (2/2); admin
  type-check y lint pasan sin errores.

### 12.6 Agenda administrativa de instalaciones (extracción aplicada)

- `components/installations/day-installations-view.tsx` bajó de 932 a 332 líneas.
  Se separaron filtros/estadísticas, tarjetas responsive y la regla de atraso por
  fecha/turno; la fachada conserva optimistic updates, rollback, permisos y retiro
  de stock al completar.
- `day-installations-model.test.ts` cubre vencimientos matutinos/vespertinos y
  estados terminales (2/2); type-check, lint y la suite admin focalizada pasan.

### 12.7 Detalles de caja (extracción aplicada)

- `components/cash/cash-record-details-dialog.tsx` bajó de 924 a 314 líneas.
  Ingresos/egresos, estadísticas y tabla de ventas, distribución por pagos y
  resumen monetario están en componentes presentacionales tipados; la fachada
  conserva estado, consultas, cálculos, permisos implícitos y descarga del PDF.
- El helper `parseCashRecordDate` se comparte entre el diálogo y sus secciones;
  no se alteraron las reglas de cálculo ni la composición del reporte.
- `cash-record-details-dialog.test.tsx` pasa 7/7; admin `tsc --noEmit` pasa,
  lint queda con 0 errores y 1 aviso preexistente, y `git diff --check` pasa.

### 12.8 Listado del reporte de ventas (extracción parcial)

- La tabla, presentación de pagos mixtos, selección de venta y paginación están
  en `components/reports/sales-report-list.tsx` (176 líneas); usa el mismo
  `ReportSaleRow` del modal y recibe página/callbacks desde la fachada.
- `sales-report-tab.test.tsx` pasa 23/23, con un caso nuevo de 11 filas que
  verifica primera/última página, controles deshabilitados y regreso; `tsc`, lint,
  Prettier y `git diff --check` pasan.
- `components/reports/sales-report-tab.tsx` conserva carga, filtros, gráficas
  interactivas y exportaciones; las tarjetas KPI se extraen en §12.9.

### 12.9 KPIs del reporte de ventas (extracción aplicada)

- Las cuatro tarjetas comparativas y las tres métricas operativas se aislaron en
  `components/reports/sales-report-kpis.tsx`; la fachada mantiene el estado,
  carga, filtros, cálculo de tendencias y exportaciones.
- `components/reports/sales-report-tab.tsx` bajó de 986 a 906 líneas; sigue en
  C5 porque carga, filtros, gráficas interactivas y exportaciones todavía
  requieren revisar sus límites de cohesión. El nuevo componente tiene 131 líneas.
- `sales-report-tab.test.tsx` pasa 23/23, incluyendo render de KPIs y tendencias;
  `tsc --noEmit`, ESLint y Prettier pasan.

### 12.10 Gráficas principales del reporte de ventas (extracción aplicada)

- Las tarjetas de tendencia diaria, top de productos y ventas por hora se
  aislaron en `components/reports/sales-report-trend-charts.tsx`; la fachada
  conserva la carga, filtros, selección de sucursal, pagos y eventos interactivos.
- `components/reports/sales-report-tab.tsx` bajó de 906 a 748 líneas según el
  conteo del censo; sigue en C5 porque aún supera 400 y conserva gráficas con
  estado, exportaciones y coordinación de datos. El componente nuevo tiene 216
  líneas.
- `sales-report-tab.test.tsx` pasa 23/23 y ahora comprueba que las tres vistas
  permanezcan en el render; la suite admin completa pasa 1.788 tests en 367
  archivos. `tsc --noEmit` pasa y `bun run lint` termina con 0 errores y el aviso
  preexistente `use-account-data-management.ts:96`; Prettier pasa.

### 12.11 Generación de PDF de compras (extracción aplicada)

- `generatePurchasePDF` se separó en `lib/purchase-pdf.ts` (229 líneas);
  `lib/pdf-generator.ts` conserva su export público como fachada y pasa de 900 a
  628 líneas. No se modificaron el contenido del documento ni el fallback del
  logo.
- `lib/purchase-pdf.test.ts` caracteriza proveedor, artículo, archivo guardado y
  fallback del logo; pasa 1/1 antes y después de la extracción. Junto con las
  pruebas de kits, pasan 3/3; `tsc --noEmit`, ESLint focalizado, Prettier y
  `git diff --check` pasan.
- La fachada aún reúne la generación de kits y las tres estrategias de PDF de
  cotización, por lo que permanece candidata C5; esta extracción no cierra por
  sí sola la revisión de cohesión.

### 12.12 Generación de PDF de kits (extracción aplicada)

- `generateInstallationKitPDF` se separó en `lib/installation-kit-pdf.ts` (156
  líneas); `lib/pdf-generator.ts` conserva el export de fachada y queda en 480
  líneas. No se alteró el contenido del PDF ni el fallback de logo.
- `lib/installation-kit-pdf.test.ts` sigue probando la generación con las
  bibliotecas PDF reales y el fallback del logo; pasa 2/2. Junto con la prueba de
  compra pasan 3/3; `tsc --noEmit`, ESLint y `git diff --check` pasan.
- `lib/pdf-generator.ts` sigue en C5: conserva las tres estrategias de PDF de
  cotización y supera el umbral de revisión; la fachada pública permanece estable.

### 12.13 Sección de productos del formulario de compra (extracción aplicada)

- La presentación y edición de líneas de producto se separó en
  `components/purchases/purchase-items-section.tsx` (340 líneas); el diálogo
  conserva estado, selección de sucursal/proveedor, búsqueda, cálculos y envío.
- `purchase-items-section.test.tsx` caracteriza estado vacío, alta y eliminación
  de una línea; pasa 1/1. La suite completa de admin pasa 1.790 tests en 369
  archivos; `tsc --noEmit`, lint global (0 errores, 1 aviso preexistente),
  Prettier y `git diff --check` pasan.
- `purchase-form-dialog.tsx` queda en 662 líneas y continúa en C5: aún coordina
  carga y persistencia del formulario junto con las secciones generales y el
  resumen. La extracción no altera validaciones, selección ni cálculo de compra.

### 12.14 Información general del formulario de compra (extracción aplicada)

- La sección de proveedor, teléfono, sucursal y método de pago se extrajo a
  `components/purchases/purchase-general-section.tsx` (188 líneas). El diálogo
  conserva la carga de datos, el estado del proveedor y su selección mediante
  callbacks; no cambian las validaciones ni el envío.
- `purchase-general-section.test.tsx` verifica los datos mostrados y la selección
  del proveedor. Pasan 2/2 pruebas focalizadas (incluida la sección de productos),
  `tsc --noEmit`, Prettier y `git diff --check`; ESLint tiene 0 errores y 1 aviso
  preexistente en `use-account-data-management.ts:96`.
- `purchase-form-dialog.tsx` queda en 511 líneas y permanece en C5: aún coordina
  la carga, los cálculos, el resumen, las notas y el envío. No se ejecutó la suite
  completa de admin después de esta extracción.

### 12.15 Resumen y notas del formulario de compra (extracción aplicada)

- El cálculo visual de subtotal/total y el campo enlazado de notas se separaron
  en `components/purchases/purchase-summary-section.tsx` (73 líneas); el diálogo
  entrega los valores calculados y mantiene la coordinación del formulario.
- `purchase-summary-section.test.tsx` verifica los totales y la edición de notas.
  Pasan 3/3 pruebas focalizadas de las secciones de compra; type-check, ESLint y
  Prettier pasan. La suite completa de admin pasó 1.792 pruebas en 371 archivos,
  sin fallos; `git diff --check` también pasó.
- `purchase-form-dialog.tsx` queda en 454 líneas y sigue en C5: conserva la
  carga/persistencia, los cálculos y el envío, ahora delegando las tres secciones.

### 12.16 Estrategia HTML de PDF de cotización (extracción aplicada, 2026-12-12)

- `generateQuotationPDFLikeSale` se separó en `lib/quotation-pdf-html.ts` (150
  líneas); `lib/pdf-generator.ts` conserva la fachada y la secuencia HTML, PDF
  enriquecido y texto plano, y baja a 334 líneas.
- `lib/quotation-pdf-html.test.ts` verifica escape de contenido no confiable,
  nombre del archivo y eliminación del iframe. Las pruebas focalizadas de PDF
  pasan 4/4 junto con las suites de compra y kits. `tsc --noEmit`, ESLint
  focalizado y `git diff --check` pasan. Prettier marcaba los dos archivos nuevos;
  quedaron formateados el 2026-12-12.

### 12.17 Envío del formulario de compra (extracción aplicada, 2026-12-12)

- El envío asíncrono se separó en `components/purchases/use-purchase-submit.ts`
  (100 líneas); `purchase-form-dialog.tsx` conserva la coordinación visual,
  carga y estado del formulario y baja de 454 a 381 líneas. Se mantienen las
  validaciones, el formato de fecha, los métodos POST/PUT, el estado de edición,
  los mensajes y el orden de callbacks.
- `use-purchase-submit.test.ts` caracteriza creación, edición, rechazo de un
  producto no seleccionado y error de red. Pasan 7 pruebas focalizadas entre el
  hook y las tres secciones; la suite completa de admin pasa 1.797 pruebas en
  373 archivos. Type-check, ESLint focalizado y Prettier pasan.

### 12.18 Permisos de usuario (extracción aplicada, 2026-12-12)

- El catálogo de módulos/permisos por rol y su presentación se separaron en
  `components/users/user-permissions-section.tsx` (238 líneas);
  `user-details-dialog.tsx` conserva la ficha personal, el estado de carga y el
  modal, y baja de 415 a 198 líneas. Se mantienen los roles y permisos previos,
  incluido el acceso total de administradores.
- `user-permissions-section.test.tsx` cubre acceso admin, rol limitado, rol sin
  permisos y precedencia de `roleDetails`; pasan 4/4 pruebas focalizadas. La
  suite completa de admin pasa 1.801 pruebas en 374 archivos. Type-check, Prettier
  y `git diff --check` pasan; ESLint global tiene 0 errores y 1 aviso preexistente.

### 12.19 Repositorios de usuario (extracción aplicada, 2026-12-12)

- `PrismaExportUserDataRepository` pasa a
  `modules/users/infrastructure/prisma/prisma-user-data-export-repository.ts`;
  las preferencias y sus helpers pasan a `prisma-user-settings-repository.ts`,
  y los adaptadores de autenticación/seguridad a
  `prisma-user-security-repository.ts`. `prisma-user-repository.ts` conserva
  reexportaciones compatibles y baja de 887 a 394 líneas.
- Las pruebas caracterizan exportación/formato/auditoría (2), merge/update/reset
  de preferencias (4) y cambio de contraseña/transacción/rechazos (3); junto con
  `user-password-security.test.ts` pasan 12/12. `type-check`, ESLint focalizado,
  Prettier y `git diff --check` pasan. La suite completa de admin no se repitió
  después de esta extracción; la fase 5 sigue abierta.

### 12.20 Gráficas de pagos y sucursales del reporte (extracción aplicada, 2026-12-12)

- Las visualizaciones interactivas se separaron en
  `components/reports/sales-report-payment-chart.tsx` (194 líneas) y
  `components/reports/sales-report-branch-chart.tsx` (220 líneas). La fachada
  conserva la carga, los filtros, el estado de selección y los callbacks de
  detalle; `sales-report-tab.tsx` queda en 412 líneas.
- `sales-report-tab.test.tsx` pasa 23/23, incluidos ocultar/restaurar métodos,
  porcentaje oculto, selección por fila/barra, modal y navegación. También pasan
  `type-check`, ESLint focalizado, Prettier y `git diff --check`.
- La fachada se clasifica como excepción cohesiva: es el coordinador del reporte
  (filtros, consulta, exportación y estado compartido entre gráficas/listado),
  y sus contratos cruzados están cubiertos por la suite de integración. No se
  extrae por debajo de 400 líneas solo para satisfacer el umbral.

### 12.21 Contratos de formulario, sincronización móvil y cotizaciones (2026-12-12)

- El esquema, tipos y valores iniciales del formulario de venta se movieron a
  `components/sales/sale-form-schema.ts` (92 líneas); `use-sale-form-logic.ts`
  conserva sus exports compatibles y queda en 745 líneas. Se documenta como
  excepción de orquestación del formulario: carga, edición y envío offline
  comparten estado; `sale-form-content.test.tsx` y `sale-form-dialog.test.tsx`
  protegen la presentación y sus transiciones.
- El contrato de sincronización móvil (tipos, validación, permisos y hash estable)
  se movió a `app/api/mobile/v1/sync/operation-contract.ts` (198 líneas), sin
  cambiar la ruta pública. `route.ts` queda como excepción de protocolo: coordina
  lotes ordenados, permisos y recibos idempotentes, y delega las mutaciones a los
  casos de uso; los 7 tests cubren replay, permisos, rechazo y varios dominios.
- Suites completas tras las extracciones: admin 1.866/1.866 (397 archivos),
  ecommerce 350/350 (60 archivos) y móvil 222/222 (41 archivos). Type-check/lint
  de las tres apps pasan; admin conserva un warning conocido y las suites muestran
  warnings no bloqueantes de PostCSS/React `act(...)` y logs esperados offline.
- En ecommerce, los cálculos de volumen, descuento e instalación y la validación
  del cliente se extrajeron a `components/store/quote-generator-model.ts` (85
  líneas), dejando `quote-generator.tsx` en 907 tras aplicar Prettier. La política está cubierta por
  3 pruebas de límites y validación; otras 2 pruebas verifican el payload de
  envío y rechazan una dirección corta.
- `quote-generator.tsx` queda como excepción cohesionada: es un único flujo de
  solicitud comercial que mantiene selección de productos, datos del cliente,
  proyecto, instalación y confirmación; esos estados alimentan el mismo payload
  y resumen. El modelo puro ya está extraído y los 5 tests de componente/modelo
  protegen los cálculos y la solicitud, por lo que subdividir la fachada restante
  no demuestra una frontera de responsabilidad adicional.

### 12.22 Modelo puro de operaciones de caja móvil (extracción aplicada, 2026-12-12)

- `cash-record-view-model.ts` ahora concentra agregación de resumen y parsing
  de conteos/retiros usados por `cash-operations-view.tsx`, que baja de 777 a
  772 líneas.
- `cash-operations-view.tsx` se clasifica como excepción de una pantalla única
  que coordina apertura, cierre, retiro e historial mediante props/callbacks. El
  modelo puro tiene 5 pruebas de saldos e inputs; la app no tiene renderer React
  Native para probar la vista en aislamiento. Reabrir si se incorpora esa capa.
- `cash-record-view-model.test.ts` pasa 5/5; `typecheck` y `lint` de móvil pasan.

### 12.23 Modelo del formulario de planillas (extracción aplicada, 2026-12-12)

- Cálculo de bruto/neto, resumen de ingresos, valores por defecto, mapeo de
  settings y conversión de planilla a campos del formulario se movieron a
  `components/payrolls/payroll-form-model.ts` (135 líneas). El diálogo baja de
  776 a 766 líneas; conserva el mismo redondeo `toFixed(2)` y los mismos valores
  de fecha para alta/edición.
- `payroll-form-model.test.ts` pasa 5/5: cálculo, redondeo en centavos, resumen,
  defaults, ajustes de usuario y fechas. `type-check` y lint de admin pasan; se
  conserva un warning preexistente. `payroll-form-dialog.test.tsx` pasa 2/2 y
  caracteriza alta/edición; el diálogo queda como excepción cohesionada de un
  formulario RHF con estado y envío compartidos. El modelo prueba serialización,
  mapeo y redondeo sin fragmentar la UI por tamaño.

### 12.24 Modelo y caracterización del diálogo de kits (extracción aplicada, 2026-12-12)

- Normalización de componentes heredados, resumen de componentes/beneficios y
  limpieza del payload se movieron a `components/installation-kits/installation-kit-dialog-model.ts`;
  el diálogo baja de 669 a 643 líneas y conserva el flujo RHF existente.
- El modelo pasa 3 pruebas para strings heredados, datos incompletos, conteos y
  limpieza de payload; `installation-kit-dialog.test.tsx` pasa una prueba que
  cubre título, preview y actualización de beneficios. El diálogo se registra
  como excepción cohesionada: la lista indexada, combobox y preview usan el mismo
  estado; extraer hijos visuales movería sus callbacks sin separar reglas.
- `installation-kit-dialog-model.test.ts` y `installation-kit-dialog.test.tsx`
  pasan 4/4; junto con los tests focalizados de navegación, payroll y repositorio,
  el último bloque admin pasa 20/20 en 7 archivos. No equivale a la suite completa, que no
  se volvió a ejecutar tras estas extracciones.

### 12.25 Fronteras del paquete Go de productos (extracción aplicada, 2026-12-12)

- `internal/products/mutations.go` baja de 668 a 369 líneas: validación,
  normalización de fotos y mapping de entrada quedan en `product-input.go` (243);
  la sincronización de inventarios por sucursal pasa a
  `catalog-inventory-sync.go` (70). Las operaciones `Create`, `Update` y `Delete`
  conservan sus llamadas SQL y límites transaccionales.
- `mutations_test.go` (117 líneas) caracteriza valores por defecto, precios/stock,
  fechas, campos inválidos y orden/deduplicación de fotos. `go test ./internal/products`
  pasa; el censo reduce en uno las fuentes >400 y añade tres fuentes bajo 400.

### 12.26 Catálogo de navegación de Sidebar (extracción aplicada, 2026-12-12)

- Los grupos de tareas, secciones y rutas se movieron a
  `components/common/sidebar-navigation.ts` (300 líneas); `sidebar.tsx` baja de
  639 a 362 sin mover autorización, búsqueda, favoritos ni estado responsive.
- `sidebar-navigation.test.ts` (33 líneas) pasa 2/2, protegiendo grupos, rutas
  críticas y unicidad de enlaces. El censo añade los dos archivos bajo 400 y la
  fachada sale del umbral.

### 12.27 Generador de planillas y configuración (extracción aplicada, 2026-12-12)

- `PrismaPayrollGenerator` se movió a `payroll-generator.ts` (170 líneas) y los
  defaults/conversión de configuración a `payroll-settings-config.ts` (47).
  `payroll-calculation.ts` conserva sus dos calculadores, la API importada y el
  reexport del generador, y baja de 532 a 301 líneas tras formato.
- `payroll-generator.test.ts` pasa 3/3: crea y calcula, actualiza el periodo
  existente y rechaza el conjunto de usuarios vacío. Admin type-check/lint pasan;
  queda el warning de navegación preexistente. El censo suma tres fuentes y una
  fuente existente cruza a menos de 400.

### 12.28 Fronteras del repositorio Prisma de planillas (extracción aplicada, 2026-12-12)

- Las diez clases ahora se agrupan por contrato: CRUD en
  `prisma-payroll-crud-repository.ts` (192 líneas), pagos en
  `prisma-payroll-payment-repository.ts` (62), y export/reportes en
  `prisma-payroll-report-repository.ts` (130). Transformaciones compartidas
  quedan en `payroll-repository-mappers.ts` (100); la fachada pública de
  `prisma-payroll-repository.ts` reexporta las mismas clases y baja de 547 a 3.
- `prisma-payroll-repository.test.ts` pasa 4/4: filtros/mapeo, defaults/fechas,
  pago y agregados por estado/usuario. Type-check y lint admin pasan; se conserva
  el warning conocido de navegación. La fachada sale de C5 sin cambiar imports.

### 12.29 Formatos de compresión PWA (extracción aplicada, 2026-12-12)

- Los minificadores HTML/CSS/JavaScript/JSON se separaron en
  `lib/pwa-compression-format.ts` (59 líneas), con cuatro pruebas para los niveles
  low/medium/high y el fallback JSON inválido. `pwa-compression.ts` queda en 392
  líneas; conserva compresión `Response`, estadísticas e integración de imágenes.
- Las cuatro pruebas focalizadas pasan; el type-check/lint admin pasan. El censo
  añade dos fuentes bajo 400 y reduce una fuente TS sobre el umbral.

### 12.30 Ranking de sugerencias de imágenes AI (extracción aplicada, 2026-12-12)

- Scoring de confianza, resolución, relevancia, razones de coincidencia y
  deduplicación se movió a `product-image-ranking.ts` (271 líneas), con cuatro
  pruebas de score, etiquetas, URLs bloqueadas y resolución. El servicio queda en
  222 líneas y conserva consulta/fallbacks y la solicitud al proveedor.
- Junto con las 5 pruebas de `ai-repository.test.ts`, el bloque AI pasa 9/9 tests
  focalizados; type-check/lint se volverán a confirmar con las suites de cierre.
  El censo añade los dos archivos y reduce en uno las fuentes >400.

### 12.31 Mensajería de Service Worker (extracción aplicada, 2026-12-12)

- Respuesta `MessageChannel`, errores, timeout y fallback sin worker pasan a
  `pwa-service-worker-messaging.ts` (119 líneas); `pwa-service-worker.ts` queda
  en 358 y conserva el singleton, registro y hook público.
- `pwa-service-worker-messaging.test.ts` pasa 3/3: offline, respuesta OK/error y
  timeout. `type-check`/lint admin pasan; se conserva el warning conocido.
  El censo añade el helper/test y saca la fachada del umbral.

### 12.32 Catálogo de Storefront (extracción aplicada, 2026-12-12)

- `lib/storefront/catalog.ts` conserva los reexports públicos y baja de 658 a 4
  líneas. Tipos (85), queries (81), mappers de categorías (72) y mappers de
  productos (369) quedan en módulos enfocados; `catalog.test.ts` (182) protege
  filtros/paginación, rutas de imágenes, agrupación de stock y categorías.
- Las 3 pruebas nuevas pasan; type-check/lint de admin se confirmarán en el cierre.
  El censo añade cinco fuentes bajo 400 y elimina una fuente sobre el umbral.

### 12.33 Mapper y consolidación de productos de vehículo (extracción aplicada, 2026-12-12)

- `serializeProductVehicle` pasa a `product-vehicle-mapper.ts` (68 líneas),
  y la consolidación de duplicados por catálogo a
  `vehicle-product-consolidation.ts` (53); `prisma-product-vehicle-repository.ts`
  conserva sus exports/CRUD y queda en 365 líneas.
- Tests directos del mapper y consolidación pasan 4/4: mapping opcional,
  asignación nula, stock agregado al conservar el registro más antiguo y ausencia
  de mutaciones cuando no hay duplicados. Las operaciones de stock continúan en
  los mismos use cases.

### 12.34 Catálogo de navegación de Expo Drawer (extracción aplicada, 2026-12-12)

- Rutas, grupos, iconos multiplataforma y enlaces de `mobileModules` se movieron
  a `src/components/app-drawer-navigation.ts` (197 líneas); `app-drawer.tsx` queda
  en 265 y conserva estado, búsqueda, permisos y navegación visual.
- `app-drawer-navigation.test.ts` (31 líneas) pasa 2/2: orden/grupos y presencia
  de todos los módulos con iconos iOS/Android/web. Las pruebas son `node:test` y
  no requieren renderer React Native.

### 12.35 Compresión de imágenes PWA (extracción aplicada, 2026-12-12)

- La conversión de imagen y el registro de ratio se movieron a
  `lib/pwa-image-compression.ts` (46 líneas); `pwa-compression.ts` queda en 392 y
  conserva la coordinación de formatos/respuestas y estadísticas compartidas.
- `pwa-image-compression.test.ts` pasa 3/3: optimización desactivada, éxito WebP
  con ratio y fallback al original ante error.

### Barrido global de fuentes (actualizado tras las extracciones de usuario, reportes, contratos, caja, planillas, kits, Go, navegación, PWA, IA, Storefront y vehículos, 2026-12-12)

- Método reproducible: `git ls-files --cached --others --exclude-standard` en la
  raíz; incluye TS/TSX, JS/JSX/MJS/CJS, CSS/SCSS, SQL, Prisma, Python, Go, HTML,
  shell, PowerShell (`.ps1`), JSON, YAML y TOML. Se excluyeron dependencias,
  código generado y artefactos (`node_modules`, `.next`, `dist`, `build`,
  `coverage`, `.expo`, `.turbo`, `.vercel`, `generated`, `.cache`,
  `playwright-report`, `next-env.d.ts`, declaraciones `*.d.ts` y `public/sw.js`).
- Resultado actual: 2.248 fuentes rastreadas; 95 superan 400 líneas (70 admin,
  19 móvil y 6 ecommerce). Por extensión: 56 TSX, 32 TS, 2 Go, 2 CSS, 1 Prisma,
  1 Python y 1 SQL.
- Clasificación actual: 0 candidatas de aplicación, 79 excepciones cohesionadas
  de aplicación/historial, 11 de pruebas, 1 esquema, 1 migración,
  2 hojas de estilos y 1 script
  de tooling. Por tamaño: 70 tienen 401–599 líneas, 18 tienen 600–799,
  3 tienen 800–999 y 4 superan 1.000.
- El censo previo a la extracción del PDF de compra tenía 2.163 fuentes; el
  módulo de compra, su prueba y el módulo de kits lo llevaron a 2.166. La sección
  de productos de compra y su prueba llevaron el total a 2.168; la sección general
  y su prueba lo llevaron a 2.170; el resumen y su prueba añadieron dos fuentes
  bajo 400 líneas. La extracción HTML y su test añaden otras dos, mientras
  `pdf-generator.ts` baja de 480 a 334 líneas. La extracción del envío de compra
  añade dos fuentes por debajo de 400 y reduce `purchase-form-dialog.tsx` de 454
  a 381 líneas. La extracción de permisos añade el componente y su prueba por
  debajo de 400 líneas y reduce `user-details-dialog.tsx` de 415 a 198; el censo
  anterior era de 2.178 fuentes, con 102 mayores de 400. La extracción de
  exportación, ajustes y seguridad de usuario añade seis fuentes bajo 400 líneas
  y reduce `prisma-user-repository.ts` de 887 a 394; el censo quedó en 2.184
  fuentes con 101 mayores de 400. Los dos componentes de gráficas añaden dos
  fuentes TSX bajo 400 líneas; `sales-report-tab.tsx` baja a 412 y se registra
  como excepción cohesionada (§12.20). Los contratos de venta/sync y el modelo
  de cotización añaden cinco fuentes bajo 400 (§12.21); el modelo de planillas
  añade tres fuentes bajo 400 (§12.23), otras tres por la extracción/caracterización
  de kits (§12.24), tres fuentes Go y la salida de `mutations.go` del umbral (§12.25),
  y dos módulos bajo 400 mientras `sidebar.tsx` cruza hacia abajo (§12.26);
  payroll añade tres fuentes bajo 400 y su calculadora/repo bajan del umbral
  (§12.27–28). PWA, IA, Storefront, vehículos, drawer Expo, formularios y rutas
  de reporte agregan módulos/tests auxiliares bajo 400 mientras las fachadas se
  reducen (§12.29–35); el censo reproducible final es de 2.248 fuentes, 95 mayores
  de 400, sin C5 pendiente ni fuente grande sin mención.
  Los recuentos del 10-dic y la línea base del
  paso 1 son históricos. La pasada
  provisional 2.046/95 excluía por error el código fuente bajo `reports`; el
  recuento previo también omitía los seis scripts PowerShell y no coincide con la
  cifra anterior de 2.162. Esta revisión aplica el alcance actualizado y conserva
  las exclusiones de arriba.
- Mayores fuentes de aplicación revisadas como excepciones cohesionadas:
  `sentrix-admin/app/api/mobile/v1/sync/route.ts` (819),
  `sentrix-app/src/features/modules/module-mutations.ts` (795),
  `sentrix-app/src/features/cash/cash-operations-view.tsx` (772),
  `sentrix-admin/components/payrolls/payroll-form-dialog.tsx` (766) y
  `sentrix-admin/components/sales/use-sale-form-logic.ts` (745).
  `prisma-user-repository.ts` queda en 394 líneas;
  `purchase-form-dialog.tsx` queda en 381 y `user-details-dialog.tsx` en 198,
  ambos tras delegar responsabilidades cohesivas;
  `lib/pdf-generator.ts` queda por debajo del umbral tras §12.16.
  `prisma-product-history-repository.ts` (535) tiene una excepción documentada
  en §12.1. El test `src/lib/mobile-api.test.ts` (1.123) también requiere
  revisión por contratos.
- Extracciones posteriores ya registradas: componentes de kits, cierre,
  instalación programada/pendiente, progreso, PDF, detalles de caja, envío de
  compras, permisos de usuario, exportación/ajustes/seguridad de usuario y el
  listado y las gráficas de ventas; el diálogo de caja queda en 314 líneas.
  No se consideran trabajo pendiente por el mero hecho de haber formado parte
  del censo anterior.
- Las decisiones iniciales por cohesión y la lista íntegra de fuentes quedan
  registradas a continuación. El umbral es revisión, no objetivo de tamaño.

### Criterio del umbral y excepciones

- 400 líneas es un disparador para revisar responsabilidades, dependencias y
  facilidad de prueba, no una meta mecánica por archivo.
- Se excluyen del recuento fuentes generadas, dependencias y artefactos de build.
  La migración SQL inicial se conserva como historia inmutable: los cambios van
  en migraciones nuevas. `schema.prisma` puede conservarse como esquema canónico;
  solo se divide si la estructura multiarchivo soportada por Prisma mejora la
  cohesión y se valida generación, migraciones y build.
- Los tests no quedan exentos por ser tests. Se dividen por comportamiento o
  límite de integración cuando sea legible, sin fragmentar fixtures ni
  transacciones para satisfacer un conteo.
- Una excepción de fuente debe indicar en esta bitácora su responsabilidad
  indivisible, el motivo para no extraerla y las pruebas que protegen su contrato;
  se revisa cuando cambie ese módulo.

### Prioridad por cohesión

1. Aclarar la propiedad de dominio y las fronteras entre `products`,
   `products-catalog` e inventario; consolidar solo después de acordar el
   contrato de catálogo y las invariantes de sucursal/stock.
2. [x] Separar `prisma-product-repository.ts` y
       `prisma-installation-repository.ts` por operaciones de lectura, escritura,
       mapeo y transacciones, conservando límites de transacción y APIs públicas.
3. [x] Extraer presentación, detalles, formulario y estilos de
       `installations-view.tsx` manteniendo estado y callbacks en la fachada.
4. [x] Separar privacidad/seguridad y PWA en componentes/hooks y módulos de
       eventos, scheduler y push; autenticación, permisos y singleton permanecen.
5. [x] Extraer el listado y el detalle de `store-quote-requests/page.tsx` y
       `day-installations-view.tsx`; priorizar ahora reportes, PDF y formularios de compra.

En cada extracción se documenta el comportamiento que debe permanecer estable,
se ejecuta primero la prueba más cercana al módulo y se hace un cambio vertical
pequeño. No se combinan consolidaciones de dominio con cambios de comportamiento.

### Inventario y decisión inicial por archivo (2026-12-11)

La categoría determina el trabajo siguiente; no implica cortar archivos en
fragmentos arbitrarios. Cada extracción conserva la fachada pública cuando la
usen otros módulos y requiere pruebas del contrato antes y después.

**`D4` — fuentes prioritarias medidas al inicio; extracción completada en §12.1:**

| Líneas | Fuente                                                                                        |
| -----: | --------------------------------------------------------------------------------------------- |
|  1.193 | `sentrix-admin/modules/products/infrastructure/prisma/prisma-product-repository.ts`           |
|    938 | `sentrix-admin/modules/installations/infrastructure/prisma/prisma-installation-repository.ts` |

La tabla conserva tamaños previos a la refactorización; los nuevos tamaños y la
excepción de `prisma-product-history-repository.ts` quedan registrados en §12.1.

**Fuente >400 líneas añadida durante el paso 4:**

| Líneas | Fuente                                                                                      | Decisión                                                                                                                                      |
| -----: | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
|    535 | `sentrix-admin/modules/products/infrastructure/prisma/prisma-product-history-repository.ts` | Excepción cohesiva: timeline multi-origen; protegida por tests de filtrado, mapeo y orden; el censo del paso 5 volverá a evaluar su frontera. |

**`C5` — cerrada:** el censo no tiene candidatas de aplicación sin decisión; cada
fuente >400 líneas tiene una extracción aplicada o una excepción documentada.

**`T5` — tests revisados: separar solo si el límite contractual no comparte
fixtures/transacciones; las decisiones siguientes conservan cada suite cohesiva:**

| Líneas | Fuente                                                                                                | Decisión                                                                                                                                      |
| -----: | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
|  1.123 | `sentrix-app/src/lib/mobile-api.test.ts`                                                              | Excepción: un cliente API móvil; 13 grupos usan el mismo mock fetch/token/base URL y cubren contratos de 12 dominios sin setup independiente. |
|    839 | `sentrix-admin/modules/cash/infrastructure/prisma/cash-ledger-operations.integration.test.ts`         | Excepción: una operación ledger con fixture y transacción aislada compartidos; dividirla fragmentaría el invariante financiero de rollback.   |
|    768 | `sentrix-admin/modules/sales/infrastructure/prisma/prisma-full-update-sale-repository.test.ts`        | Excepción: una suite de actualización completa y su contrato transaccional; helpers/mocks de una misma escritura atómica.                     |
|    642 | `sentrix-admin/modules/withdrawals/infrastructure/prisma/prisma-withdrawal-repository.test.ts`        | Excepción: CRUD y mapeo de un único repositorio de retiros, probado con sus fixtures de repositorio compartidos.                              |
|    736 | `sentrix-admin/components/reports/sales-report-tab.test.tsx`                                          | Excepción: integración de filtros, gráficas, lista, paginación y diálogo de una pestaña; 23 pruebas validan el estado cruzado.                |
|    533 | `sentrix-admin/components/sales/sale-form-dialog.test.tsx`                                            | Excepción: alta/edición y sus secciones comparten estado React Hook Form; los escenarios se prueban como el mismo flujo de usuario.           |
|    473 | `sentrix-admin/app/api/mobile/v1/sync/route.test.ts`                                                  | Excepción: contrato HTTP de una ruta batch, autorización, idempotencia y handlers; conservar fixtures de request/receipt en una sola suite.   |
|    428 | `sentrix-ecomerce/lib/__tests__/store-api-root.test.ts`                                               | Excepción: resolución de rutas/base URL de Store API; los casos comparten mock de fetch y config del cliente.                                 |
|    421 | `sentrix-admin/modules/sales/infrastructure/prisma/prisma-create-sale-repository.test.ts`             | Excepción: una unidad de creación de venta; mapeos y errores comparten el mismo mock de Prisma.                                               |
|    415 | `sentrix-admin/modules/sales/infrastructure/prisma/prisma-create-sale-repository.integration.test.ts` | Excepción: límite de integración de la creación de venta con base/transacción común; no dividir fixtures que comprueban atomicidad.           |
|    414 | `sentrix-admin/components/withdrawals/withdrawal-form-dialog.test.tsx`                                | Excepción: formulario de retiro como un único flujo de validación, confirmación y envío; sus estados se prueban de extremo a extremo.         |

**Decisiones de excepción o revisión específica:**

- `sentrix-admin/components/commissions/create-commission-dialog.tsx` (588):
  un formulario con ramas de comisión por venta/instalación y datos condicionados;
  `create-commission-dialog.test.tsx` cubre carga/validación y campos de instalación.
- `sentrix-admin/components/stock-entries/stock-entry-dialog.tsx` (578): un flujo
  de entrada/transferencia con sucursal/stock compartidos; `stock-entry-dialog.test.tsx`
  cubre agrupación, rama de compra y rechazo de motivo vacío.

- `sentrix-admin/components/users/user-form-dialog.tsx` (600): modal único de
  alta/edición con validación de identidad y carga asíncrona de roles/sucursales;
  `user-form-dialog.test.tsx` verifica ambas cargas y errores de campos requeridos.
  Se conserva la coordinación RHF en una sola forma.
- `sentrix-admin/components/payrolls/payroll-settings-dialog.tsx` (502): diálogo
  único de configuración de nómina por empleado; `payroll-settings-dialog.test.tsx`
  protege carga/edit (`PATCH`), ausencia de settings/defaults (`POST`) y valores
  por defecto en el payload.
- `sentrix-admin/components/brands/brand-form-dialog.tsx` (544): formulario único
  de nombre/logo con modos upload/library/URL; `brand-form-dialog.test.tsx` cubre
  carga de assets, validación y payload create. La selección de logo y el valor
  de formulario comparten estado, sin una subsección funcional separable.
- `sentrix-admin/components/quotations/quotation-detail-dialog.tsx` (599): vista
  de un documento de cotización que comparte el mismo objeto para pantalla, PDF e
  impresión; `quotation-detail-dialog.test.tsx` cubre cliente/productos, acciones
  print/close y el resultado del generador PDF.
- `sentrix-admin/app/(protected)/store-quote-requests/quote-request-detail-dialog.tsx`
  (405): dialog de una solicitud externa que comparte el snapshot para validación,
  generación de cotización y cambio de estado; su test cubre cliente/items, acciones
  de generación/impresión y guardado.
- `sentrix-admin/components/purchases/purchase-details-dialog.tsx` (539): modal
  de lectura de un único agregado de compra; los tests de `get-purchase` y
  `purchase-response` protegen las relaciones y el shape que consume el detalle.
- `sentrix-admin/app/(protected)/inventory/transfers/page.tsx` (433): route-view
  del flujo de transferencias; `create-completed-stock-transfer.test.ts` y
  `app/api/stock-transfers/route.test.ts` fijan invariantes de stock y API.
- `sentrix-app/src/app/(app)/sales/[id].tsx` (468): detalle de una venta móvil;
  `sales-view-model.test.ts` y tests de sales API protegen totales, pagos y estados.
- `sentrix-app/src/features/catalog/categories-view.tsx` (412): pantalla móvil
  de categorías; `category-view-model.test.ts` protege búsqueda, filtros y labels
  derivados, y no hay renderer React Native para probar el layout.
- `sentrix-admin/modules/ai/infrastructure/ai/ai-repository.ts` (711): una
  implementación del puerto AI que coordina clasificación, aplicación transaccional,
  importación de imágenes y sugerencias. `ai-repository.test.ts` cubre salida/error,
  catálogo vacío, transaction y límites de importación; los mismos flujos comparten
  el provider OpenAI y el acceso al catálogo, así que no se dispersan por método.
- `sentrix-admin/lib/network-manager.ts` (404): singleton de estado de conexión,
  listeners y cola priorizada con reintentos; `network-manager.test.ts` cubre
  enqueue offline, drenaje online, retry y eliminación final como una máquina de estado.
- `sentrix-admin/lib/pwa-background-sync.ts` (503): máquina de estados única
  para cola offline, persistencia, backoff/reintentos, retención y service worker;
  `pwa-background-sync.test.ts` cubre enqueue/statistics, reintento y limpieza de
  expirados. La separación por tipo de operación perdería consistencia del estado.
- `sentrix-admin/components/pwa/pwa-install-prompt.tsx` (517): un único ciclo de
  instalación que coordina `beforeinstallprompt`, flujo manual iOS/Android,
  instalación aceptada y caducidad; `pwa-install-prompt.test.tsx` cubre prompt,
  tracking y estado `appinstalled`.
- `sentrix-admin/components/pwa/pwa-analytics-dashboard.tsx` (479): dashboard de
  métricas PWA que compone los modelos de uso, conexión, cache, compresión y
  rendimiento; `pwa-analytics-dashboard.test.tsx` protege métricas renderizadas y
  la acción de limpiar/actualizar estadísticas.
- `sentrix-admin/components/settings/notification-settings.tsx` (527): formulario
  único para preferencias escritorio/push con persistencia local; su test cubre
  guardar y la restricción de categorías por rol instalador, incluyendo permisos.
- `sentrix-admin/app/(protected)/installations/page.tsx` (572): coordinador de
  calendario/día y mapeo de API de instalaciones; `page.test.tsx` protege conversión
  a venta, descripción admin, selección de día y que la autorización impida fetch.
- `sentrix-admin/app/(protected)/vehicles/[id]/reports/page.tsx` (469): página de
  reporte de inventario por vehículo con tabs de abastecimientos/retiros;
  `page.test.tsx` verifica carga del vehículo y reportes vacíos contra ambos endpoints.
- `sentrix-ecomerce/app/product/[id]/page.tsx` (465): ruta única de detalle de
  producto que obtiene datos, fallback y metadata canónica/OG/Twitter;
  `page.test.tsx` protege metadata de producto y not-found, mientras sus componentes
  de galería, acciones y stock tienen tests propios.
- `sentrix-admin/components/sales/use-sale-form-logic.ts` (745): excepción
  cohesionada del ciclo de venta con estado compartido para edición, catálogo,
  disponibilidad y sincronización offline; el contrato Zod ya está aislado en
  §12.21, y `sale-form-content.test.tsx`/`sale-form-dialog.test.tsx` cubren el
  flujo de formulario.
- `sentrix-admin/app/api/mobile/v1/sync/route.ts` (819): excepción del endpoint
  batch, que comparte autorización, orden de operaciones y recibos idempotentes;
  `route.test.ts` cubre replay, conflicto de payload, expiración y permisos de
  sucursales/marcas junto con retiro de caja.
- `sentrix-app/src/features/modules/module-mutations.ts` (795): excepción de
  catálogo central de endpoints, payloads y validaciones de módulos móviles;
  mantenerlo junto evita dispersar el contrato público; `module-mutations.test.ts`
  protege las rutas sensibles y rangos de validación.
- `sentrix-app/src/types/mobile.ts` (734): catálogo de contratos de tipos para
  las APIs y funciones offline de la app móvil (56 exports, sin lógica de
  runtime). Se conserva como punto central de importación pública; el type-check
  de la app valida los consumidores sin forzar cambios de imports.
- `sentrix-app/src/features/roles/roles-view.tsx` (591): pantalla única de
  administración de roles y permisos; `role-permissions.test.ts` protege el
  modelo de autorizaciones. La pantalla coordina una matriz y callbacks, y la app
  no tiene renderer React Native para probarla de forma aislada.
- `sentrix-admin/components/inventory/product-detail-dialog.tsx` (503): detalle
  único de producto que coordina galería, precios y stock; los tests de galería,
  precios y tarjetas caracterizan esos componentes con datos de catálogo.
- `sentrix-app/src/features/purchases/purchase-form-sheet.tsx` (470): flujo
  móvil único para registrar compras; `purchase-view-model.test.ts` protege el
  mapping de datos y el borrador, y la app carece de renderer para dividir el sheet.
- `sentrix-app/src/features/sales/new-sale-view.tsx` (465): presentación de un
  wizard de venta basado en props/callbacks; `sale-wizard.test.ts` protege
  validación/avance de pasos y `sales-view-model.test.ts` pagos, importes y filtros.
  No se separa un hijo visual porque la app no tiene renderer React Native.
- `sentrix-app/src/features/cash/cash-operations-view.tsx` (772): excepción de
  una pantalla RN para el ciclo de caja (apertura/cierre/retiro/historial), con
  estado asíncrono coordinado por props y callbacks. `cash-record-view-model.test.ts`
  protege saldos y parsing; la app no dispone de renderer para tests aislados de UI.
- `sentrix-app/src/features/expenses/expenses-view.tsx` (741): pantalla única
  del ciclo de gastos (cola offline, filtros, alta/edición, detalle y eliminación).
  `expense-view-model.ts` ya separa fecha Bolivia, categorías, parseo, estadísticas
  y rangos; sus 5 pruebas cubren esos contratos. La app carece de renderer RN de
  pantalla; se mantiene abierta a revisión si se incorpora esa infraestructura.
- `sentrix-app/src/features/suppliers/suppliers-view.tsx` (574),
  `users-view.tsx` (473) y `brands-view.tsx` (439): pantallas móviles de una
  entidad cada una; los 13 grupos de `mobile-api.test.ts` cubren sus contratos
  autenticados de lectura/mutación, y la app no tiene renderer React Native.
- `sentrix-app/src/app/(app)/(tabs)/cash.tsx` (416): ruta contenedora de la
  pantalla de caja; `cash-record-view-model.test.ts` protege cálculos y parsing,
  y `cash-operations-view.tsx` conserva el único flujo de acciones.
- `sentrix-admin/components/expenses/expense-form-dialog.tsx` (538): diálogo de
  alta/edición de un gasto; `expense-form-dialog.test.tsx` cubre campos requeridos,
  categoría, cantidades, callbacks y estados de guardado.
- `sentrix-admin/components/attendance/check-in-dialog.tsx` (520) y
  `sentrix-admin/components/attendance/check-out-dialog.tsx` (417): formularios
  de un solo flujo cada uno; sus tests
  directos protegen validación de fecha/ubicación, callbacks de entrada/salida y
  errores de servidor.
- `sentrix-app/src/features/catalog/product-create-sheet.tsx` (584): formulario
  único de alta de catálogo móvil; `product-create-view-model.test.ts` cubre
  inicialización, selección, validaciones y payload. La app no tiene renderer RN
  de pantalla, y el modelo separa las reglas del flujo visual.
- `sentrix-admin/components/inventory/products-table-managed.tsx` (438): fachada
  de tabla que compone las búsquedas y controles de producto; las pruebas de
  `products-cards`, categorías, galería y opciones de precio caracterizan sus
  controles sin duplicar la coordinación del listado.
- `sentrix-admin/components/dashboard/adaptive/module-widgets.tsx` (406):
  composición de widgets adaptativos de un único dashboard; `module-widgets.test.tsx`
  protege selección/renderizado de widgets y acciones soportadas.
- `sentrix-app/src/features/clients/clients-view.tsx` (402): pantalla coordinadora
  del flujo de clientes; `client-action-confirmation.test.ts` protege la decisión
  de confirmación para acciones destructivas. La app no ofrece renderer RN de UI.
- `sentrix-app/src/features/learning/learning-view.tsx` (402): pantalla única de
  contenido de aprendizaje; `learning-model.test.ts` cubre los datos/estado que
  consume el view model; no hay renderer RN para validar el layout en aislamiento.
- `sentrix-admin/modules/attendances/infrastructure/prisma/prisma-attendance-repository.ts`
  (679): adaptador de un único agregado de asistencia, con filtros por fecha,
  mapeo y operaciones CRUD. Las rutas check-in/check-out/summary de web y móvil
  cubren sus contratos críticos; `getAttendanceDay` y `buildWhereClause` comparten
  la conversión horaria que se volvería opaca al dividir por operación.
- `sentrix-admin/modules/inventory/infrastructure/prisma/prisma-kardex-repository.ts`
  (697): proyección cohesiva del timeline de stock que combina ventas, entradas,
  retiros, transferencias e historial suplementario. Su test de repositorio cubre
  filtros de sucursal/fecha, agrupación entre fuentes, duplicados y orden/paginación.
- `sentrix-admin/components/inventory/kardex-content.tsx` (593): vista de un
  timeline de inventario; los tests del repositorio y `kardex-view-model.test.ts`
  protegen filtros, agrupación, orden y datos presentados sin dividir el mismo read model.
- `sentrix-admin/components/inventory/create-transfer-dialog.tsx` (575): un solo
  flujo de transferencias entre sucursales; pruebas de dominio/use case cubren
  origen/destino, stock insuficiente, rollback y transferencias válidas.
- `sentrix-admin/modules/orders/interface/api/orders.ts` (550): adaptador HTTP
  de un único agregado de pedidos que delega en los use cases; sus tests de dominio,
  casos de uso y helpers del repositorio protegen validación y operaciones.
- `sentrix-app/src/features/modules/module-editor-sheet.tsx` (442): editor de
  una mutación móvil; `module-view-model.test.ts` y `module-mutations.test.ts`
  cubren proyección, validación y payload. Se conserva el estado coordinado porque
  la app no tiene renderer React Native para probar componentes aislados.
- `sentrix-admin/components/reports/analytics-tab.tsx` (710): fachada de una
  pantalla de analítica; coordina filtros, estado y visualizaciones del mismo
  informe. `analytics-tab.test.tsx`, `use-adaptive-dashboard.test.tsx` y el test
  de caso de uso cubren carga y representación de datos.
- `sentrix-admin/modules/reports/infrastructure/prisma/prisma-adaptive-dashboard-query-repository.ts`
  (541): consulta de lectura única que arma el snapshot adaptativo del dashboard;
  `get-adaptive-dashboard.test.ts`, `use-adaptive-dashboard.test.tsx` y
  `adaptive-dashboard.test.tsx` cubren el caso, hook y representación.
- `sentrix-admin/modules/reports/infrastructure/prisma/prisma-reports-sales-query-repository.ts`
  (513): consulta de lectura única del reporte de ventas, incluyendo agregados y
  filtros; sus tests unitarios e integración protegen resultados y persistencia.
- `sentrix-admin/components/payrolls/payroll-form-dialog.tsx` (766): excepción
  cohesionada de un formulario React Hook Form cuyo estado compartido coordina
  campos, totales y envío. El cálculo/mapeo se aisló en §12.23; 5 tests de modelo
  y 2 de UI protegen importes, fechas, valores iniciales y edición.
- `sentrix-admin/components/reports/report-filters.tsx` (590): control cohesivo
  de fechas/presets, sucursal, comparación, refresh y export; mantiene un contrato
  de props controlado sin lógica de datos del reporte. `report-filters.test.tsx`
  cubre 14 interacciones, incluidos presets de mes/trimestre/bimestre, fechas,
  sucursal, comparación y botones de actualización/exportación.
- `sentrix-admin/components/installation-kits/installation-kit-dialog.tsx` (643):
  excepción de un formulario RHF con lista indexada, selector de producto y
  preview acoplados al mismo estado. El modelo puro queda en §12.24; 3 pruebas
  unitarias y una prueba de diálogo protegen normalización, payload, conteos y
  edición del preview/beneficio.
- `sentrix-admin/components/installations/complete-installation-dialog.tsx` (657):
  coordinador del flujo de cierre (stock del vehículo, selección, notas y foto de
  garantía) que mantiene una sola confirmación. Sus secciones de kits, progreso,
  detalles programados/pendientes y estado tienen tests propios; conservar el
  padre junto evita repartir la selección de producto y el callback de cierre.
- `sentrix-admin/components/reports/inventory-report-tab.tsx` (582): fachada de
  un reporte de inventario que combina KPIs, stock, rotación y exportación con
  filtros de sucursal/categoría; `inventory-report-tab.test.tsx` cubre carga,
  error, filtros, tablas y PDF.
- `sentrix-admin/components/reports/financial-report-tab.tsx` (481): fachada de
  un reporte financiero con agregados, sucursales y exportaciones; su test cubre
  KPIs/ratio, estado sin gastos, fallos y exportación PDF/Excel.
- `sentrix-admin/components/reports/report-sale-detail-dialog.tsx` (565): detalle
  unitario de una venta con métodos de pago, sucursal, navegación e impresión;
  `report-sale-detail-dialog.test.tsx` cubre venta nula, datos mixtos y PDF.
- `sentrix-admin/components/cash/cash-close-dialog.tsx` (458): flujo único de
  cierre y conciliación visual conectado al hook de detalle; su test cubre valores
  esperados, discrepancias, validación, error y confirmación de cierre.
- `sentrix-ecomerce/components/store/catalog-grid.tsx` (561): unidad del catálogo
  que controla filtros facetados, URL/paginación y estados vacíos; `catalog-grid.test.tsx`
  cubre navegación, query `page`, filtros combinados, limpieza y recuperación.
- `sentrix-admin/components/sales/form-sections/ItemsSection.tsx` (549): editor
  de líneas de venta acotado a selección, cantidad, precio y seriales; su test
  directo caracteriza añadir/quitar y cambiar artículos sin mover el estado del
  formulario padre.
- `sentrix-admin/components/withdrawals/withdrawal-form-dialog.tsx` (551): un
  único flujo de registro de retiro; `withdrawal-form-dialog.test.tsx` protege
  validación, selección de datos y el callback de envío/error.
- `sentrix-admin/modules/products-catalog/infrastructure/mappers/ProductMapper.ts`
  (532): mapper de catálogo entre el contrato Prisma y el dominio; su test cubre
  transformaciones y campos opcionales, y el límite no se beneficia de fragmentar
  los datos de un mismo producto.
- `sentrix-admin/lib/storefront/storefront-product-mappers.ts` (409): mapea y
  agrupa productos heredados y de catálogo al mismo DTO público de tienda;
  `catalog.test.ts` cubre imágenes, stock agregado, preferred row y filtros del DTO.
- `sentrix-admin/modules/reports/infrastructure/prisma/prisma-reports-financial-query-repository.ts`
  (450): proyección de lectura para el reporte financiero; el test directo fija
  agregados, filtros y relaciones incluidas en una sola respuesta.
- `sentrix-admin/modules/reports/interface/presenters/reports-presenters.ts` (455):
  adaptadores de salida para los reportes; la suite de presenters cubre formato,
  etiquetas, unidades y valores ausentes compartidos entre vistas.
- `sentrix-admin/modules/sales/infrastructure/prisma/prisma-full-update-sale-repository.ts`
  (439): actualización atómica de venta con reescritura de líneas/stock; su suite
  caracteriza éxito, rollback y errores bajo una transacción común.
- `sentrix-admin/modules/withdrawals/infrastructure/prisma/prisma-withdrawal-repository.ts`
  (425): repositorio único de retiros; el test directo cubre lecturas, mapeo y
  escritura con los fixtures del mismo agregado.
- `sentrix-app/src/features/modules/module-view-model.ts` (425): proyección para
  presentar módulos móviles/offline; `module-view-model.test.ts` protege labels,
  estados y valores derivados en una única estructura de pantalla.
- `sentrix-admin/components/reports/web-sales-report-tab.tsx` (449): pestaña de
  un reporte externo con filtros y resumen; `web-sales-report-tab.test.tsx`
  cubre datos, estados vacíos, filtros y render.
- `sentrix-admin/modules/system-ops/infrastructure/services/DatabaseAdminService.ts`
  (433): servicio cohesivo de operaciones de administración de DB; su test directo
  protege consultas, formato y errores de acceso.
- `sentrix-admin/lib/export-sales-report-pdf.ts` (510): generador completo de un
  único formato de reporte, con helpers de secciones/paginación privados; su test
  directo verifica el PDF, tablas, sanitización y contenido esperado sin persistencia.
- `sentrix-ecomerce/lib/order-outbox.ts` (438): estado durable de envío/reintentos
  offline como una máquina de estados; `order-outbox.test.ts` cubre persistencia,
  reintentos y recuperación de pedidos pendientes.
- `sentrix-admin/internal/reportsanalytics/postgres.go` (507): adaptador de
  consultas PostgreSQL de analítica; `postgres_test.go` verifica agregados,
  filtros y resultados de las operaciones del mismo paquete.
- `sentrix-admin/internal/products/query.go` (479): query builder/mapper de una
  lectura de catálogo que agrupa por vehículo/sucursal; `query_test.go` verifica
  argumentos parametrizados, filtros, agrupación, precios y stock bajo.
- `sentrix-ecomerce/components/store/quote-generator.tsx` (907): excepción
  cohesionada para el flujo único de solicitud comercial, que comparte el estado
  de productos, cliente, instalación, resumen y envío. Descuentos/precios y
  validación se aislaron en `quote-generator-model.ts`; 5 pruebas protegen
  límites de cantidad, cálculo, validación y payload enviado.
- `sentrix-admin/components/reports/sales-report-tab.tsx` (412): excepción
  cohesiva tras extraer los gráficos de pagos y sucursales (§12.20). Mantiene la
  coordinación de filtros, consulta, exportación y estado compartido; los 23
  escenarios de `sales-report-tab.test.tsx` protegen las interacciones cruzadas.
- `sentrix-admin/prisma/migrations/20260804000000_init/migration.sql` (1.425):
  excepción; una migración aplicada es historia inmutable. Los cambios van en
  migraciones nuevas y se validan con despliegue de migraciones en una base
  aislada.
- `sentrix-admin/prisma/schema.prisma` (1.323): conservar como esquema canónico,
  no dividir por tamaño. La fragmentación solo se reconsidera si la estructura
  multiarchivo de Prisma mejora la propiedad de modelos; `prisma validate` y la
  generación del cliente protegen el contrato.
- `sentrix-admin/app/globals.css` (418): excepción inicial; reúne tokens de tema,
  estilos globales, overlays y reglas responsive/impresión, cuyo orden/cascada
  puede cambiar al separar. Reabrir solo con una frontera CSS demostrable y
  validación de build.
- `sentrix-ecomerce/styles/globals.css` (402): hoja global de Tailwind/theme;
  se conserva como una unidad porque layers, variables y estilos base dependen de
  su orden. Se valida en lint/build de ecommerce, no se divide por tamaño.
- `sentrix-admin/.agents/skills/capa-officer/scripts/capa_tracker.py` (638):
  fuente de tooling incluida en el censo, no excluida como artefacto. Revisar
  separar modelo/cálculo, formato e interfaz CLI únicamente si sus contratos
  pueden probarse; conservar el punto de entrada existente.

### Dependencias operativas externas (actualizado 2026-12-13)

- PR #3 (`refactor/cleanup-and-admin-e2e`, commit `f2738be`) valida ambos
  workflows: `affected-tests.yml`, ejecución `49070141149`, pasó para admin,
  móvil y ecommerce; `deploy-admin.yml`, ejecución `49070141159`, pasó
  migraciones, lint, type-check, tests unitarios/integración/Go, E2E críticos de
  autenticación y negocio, y build. El job de despliegue a VPS se omitió en el
  evento `pull_request`.
- Los E2E usaron PostgreSQL 16 desechable y valores de prueba; no requirieron
  `.env` de producción ni secretos reales. `tests/global-setup.ts` exige
  `DATABASE_URL` y `E2E_DATABASE_URL` idénticas, PostgreSQL en loopback y una
  base con sufijo `_e2e` o `_test` antes de instanciar Prisma o limpiar fixtures.
- EAS no se declara listo. `app.json` ya especifica `owner`/`projectId` y
  `eas.json` define `preview` interno y `production` con Bun 1.4.0; los seis
  archivos de icono referenciados existen, pero `sentrix-app/README.md` confirma
  que aún son assets del template Expo. Faltan los assets oficiales, acceso a la
  cuenta EAS/credenciales de firma y los valores de backend (`EXPO_PUBLIC_API_URL`
  y `MOBILE_WEB_ORIGINS`) para verificar o generar builds; no se ejecutó EAS ni
  se declarará lista la distribución móvil. No se inventan ni guardan secretos.

### Lockfiles y `go-health`

- Los cuatro `bun.lock` se conservan: el de la raíz fija las herramientas de
  workspace (`husky`); cada aplicación mantiene el suyo porque se instala y
  despliega desde su propio `package.json`. No se comparte el lock de una app
  con otra ni se ejecuta una instalación de app desde la raíz.
- Bun queda fijado en `1.4.0` en raíz y aplicaciones. Para reproducir instalación
  y CI, ejecutar `bun install --frozen-lockfile` desde el directorio del paquete;
  cambios de dependencias regeneran solo el lockfile de ese paquete. Un cambio
  del `package.json` o lockfile raíz activa CI para las tres apps.
- Next puede detectar el lockfile raíz junto con el de la app y emitir una
  advertencia de workspace. No se fusionan lockfiles para ocultarla; cualquier
  cambio a `outputFileTracingRoot` debe validarse contra el artefacto desplegado.
- `app/api/go-health/route.go` y su test se retienen solo como prueba Go de un
  contrato de respuesta; no son una ruta HTTP de Next ni se compila/despliega un
  servidor Go. El ecommerce usa `/api/health`; administración mantiene su
  endpoint TypeScript `/api/health-prod`. No se añadirá runtime Go sin una
  decisión de producto e infraestructura explícita.

---

## 13. Criterios de aceptación globales

- [x] `bunx tsc --noEmit` en verde en las tres apps
- [x] `bun run lint` en verde en las tres apps
- [x] Suites de las tres apps en verde en sus últimas ejecuciones completas
      (admin 1.884/406 archivos; ecommerce 352/61; app 228/43; ejecuciones
      anteriores registradas en la bitácora).
- [x] 0 archivos muertos confirmados por escaneo de imports (Fase 1)
- [x] 0 dependencias declaradas sin uso confirmado — inventario repetido con
      Knip; se documentan `sharp` (uso indirecto de Next) y los plugins Expo
- [x] CI de las tres apps y E2E críticos de admin ejecutados en PR #3; checks
      `49070141149` y `49070141159` en verde, incluido el build de admin
- [x] `git status` sin artefactos (quedan 3 carpetas vacías preexistentes:
      `sentrix-admin/public/img/ads`, `sentrix-admin/public/img/slide`,
      `sentrix-ecomerce/app/__tests__`)
- [x] Todos los archivos fuente > 400 líneas están clasificados por cohesión y
      cuentan con una extracción justificada o una excepción documentada; ver §12.

---

## 14. Bitácora

| Fecha      | Fase | Qué se hizo                                                                                                                                                                                                                                                                                                                                           | Commit                                                                | Verificación                                                                                                                                                                                                                                        |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | —    | Auditoría inicial (solo lectura)                                                                                                                                                                                                                                                                                                                      | —                                                                     | tsc/lint/tests en verde                                                                                                                                                                                                                             |
| 2026-12-09 | 0    | Borrados `.archify/`, `.impeccable/`, `.playwright-cli/`, `playwright-report/`, ambos `tsconfig.tsbuildinfo`, 10 árboles vacíos; `.gitignore` ampliado                                                                                                                                                                                                | — (sin commit: rama local de entorno y cambios previos sin commitear) | `tsc --noEmit` verde en las 3 apps                                                                                                                                                                                                                  |
| 2026-12-09 | 1    | 149 archivos muertos borrados: admin 78 (4.862 líneas), ecommerce 53, app 18; escaneo de imports con resolución de alias y cascada hasta 0                                                                                                                                                                                                            | — (sin commit; backups en `.tmp-admin-*.tar.gz` borrados al validar)  | admin: tsc+lint OK · ecommerce: tsc+lint+345 tests OK · app: tsc+lint+193 tests OK                                                                                                                                                                  |
| 2026-12-09 | 2    | 18 dependencias sin uso fuera de admin y 4 en ecommerce; `build:analyze`/`analyze:bundle` eliminados; `test`/`test:watch` de app pasan a `bun test` (descubre 5 archivos que la lista omitía)                                                                                                                                                         | —                                                                     | tsc+lint en 3 apps · admin 1.745 tests · ecommerce 345 · app 217                                                                                                                                                                                    |
| 2026-12-09 | 3    | `affected-tests.yml` reescrito para `sentrix-*`; deploys movidos a raíz; Husky migrado a raíz (`package.json` + hooks); workspace actualizado; `cap:sync` fuera                                                                                                                                                                                       | —                                                                     | hooks validados con `sh -n`; tsc+lint re-verificados                                                                                                                                                                                                |
| 2026-12-09 | —    | Reparados 9 tests preexistentes de admin: queries `name: ""` → `"Más acciones"` en 3 suites móviles y expectativa de `resolveMobileBranchId` con `canViewCost`/`restrictToAssignedBranch`                                                                                                                                                             | —                                                                     | admin 356 archivos / 1.745 tests en verde                                                                                                                                                                                                           |
| 2026-12-09 | 4    | `no-unused-vars` reactivada: 604 avisos → 0 (codemod AST + revisión manual de llamadas con efectos); ecommerce 0; app sin el plugin                                                                                                                                                                                                                   | —                                                                     | admin tsc+lint OK · 1.745 tests OK                                                                                                                                                                                                                  |
| 2026-12-09 | 5    | 17 `<img>` → `next/image`; `images.unoptimized` fuera; corregida la doble copia de `sharp` que hacía fallar el optimizador en silencio; mock de `next/image` en tests arreglado                                                                                                                                                                       | —                                                                     | admin tsc+lint OK · 1.745 tests OK · Lighthouse `/login` 344,7 → 326,1 KB, imagen desperdiciada 24 KB → 0                                                                                                                                           |
| 2026-12-09 | 5    | Piloto Server Component en `/dashboard`: página servidor (`lib/server/dashboard-session.ts` + `dashboard-data.ts`, cookie `sessionId` + Prisma), `DashboardView` cliente con `initialData` en los hooks; sin peticiones a stats/charts/branches al cargar (ver §10.1). Auditoría RSC: el resto no es migrable sin rehacer el data fetching por página | —                                                                     | admin tsc+lint OK · 357 archivos / 1.747 tests OK · build OK (`ƒ /dashboard`) · Playwright con sesión real: solo pide `/api/dashboard/financial`                                                                                                    |
| 2026-12-09 | 7    | Troceado `quotation-form-dialog.tsx` (1.480 → orquestador 151 + `quotation-form-types.ts` 78 + `use-quotation-form.ts` 291 + `use-quotation-form-items.ts` 341 + secciones cliente 243 / productos 362 / resumen 314; export `QuotationFormDialog` intacto, sin cambio de comportamiento)                                                             | — (sin commit)                                                        | admin: tsc+lint OK · 357 archivos / 1.747 tests OK                                                                                                                                                                                                  |
| 2026-12-09 | 0    | Corregidas las rutas del generador de assets y retirada la escritura de SVGs con PNG base64; no se ejecutó ni se modificaron imágenes existentes                                                                                                                                                                                                      | —                                                                     | `node --check` OK · ESLint: 0 errores (1 advertencia `no-console`)                                                                                                                                                                                  |
| 2026-12-09 | 7    | Troceado `sale-detail-dialog.tsx` (1.461 → orquestador 297 + vista de pantalla 395 + impresión 297 + utilidades 115 + contenido PDF 198 + estilos PDF 222; props y comportamiento conservados)                                                                                                                                                        | — (sin commit)                                                        | admin: prueba específica 12/12 · `tsc --noEmit` OK · ESLint en 6 archivos OK                                                                                                                                                                        |
| 2026-12-09 | 7    | Extracción inicial de los 18 contratos de `pwa-db.ts` a `pwa-db-types.ts`; se agregó prueba de contrato para `addToSync` y `clearAll`; la implementación sigue sin dividir y el archivo tiene 1.045 líneas                                                                                                                                            | — (sin commit)                                                        | admin: prueba `pwa-db` 2/2 · `tsc --noEmit`, ESLint y Prettier OK                                                                                                                                                                                   |
| 2026-12-09 | 0    | Tras autorización explícita, se confirmó que `backups/` y los assets sin referencias de §5 ya estaban ausentes; no se borraron en esta sesión. Se conservan `.webp`, XMP y atribución del video                                                                                                                                                       | — (sin commit)                                                        | ecommerce: lint, type-check, 345 tests y build OK; `public/sw.js` regenerado y sin esas rutas                                                                                                                                                       |
| 2026-12-09 | 2    | Repetido el inventario de dependencias con Knip: no se quitaron falsos positivos; `sharp` se necesita para `next/image`, y los plugins Expo tienen fallback de SDK. `@lhci/cli` y `postcss-load-config` cubren el script Lighthouse y el tipo JSDoc                                                                                                   | — (sin commit)                                                        | ecommerce: lint, type-check, 345 tests y build OK; admin: `knip --dependencies` limpio; Next avisa que eligió el `bun.lock` raíz entre dos lockfiles                                                                                                |
| 2026-12-09 | 5    | Verificado que `next.config.mjs` restringe `allowedDevOrigins` a IPv4 no internas en lugar de `['**']`; sigue pendiente probar desde un dispositivo en LAN                                                                                                                                                                                            | —                                                                     | Revisión estática de `next.config.mjs` · build ecommerce OK                                                                                                                                                                                         |
| 2026-12-09 | 7    | Centralizadas en `pwa-db.ts` las operaciones repetidas de caché para las 11 entidades; se conserva la API pública y se agregó un contrato para `cacheProducts`; archivo reducido de 1.045 a 832 líneas, aún pendiente dividirlo hasta <400                                                                                                            | — (sin commit)                                                        | admin: `type-check`, ESLint y Prettier OK · prueba `pwa-db` 3/3 · suite completa superó 360 s sin resultado final                                                                                                                                   |
| 2026-12-09 | 7    | Separadas la instancia Dexie (`pwa-db-instance.ts`) y la capa de operaciones compartidas, cola y analítica (`pwa-db-core.ts`); `pwa-db.ts` conserva sus imports públicos y baja de 832 a 571 líneas; quedan las operaciones de caché por dividir                                                                                                      | —                                                                     | admin: prueba `pwa-db` 4/4 · type-check, ESLint, Prettier de TypeScript y `git diff --check` OK; suite completa no ejecutada                                                                                                                        |
| 2026-12-09 | 7    | Separadas las cachés de productos/clientes/usuarios y las demás entidades en `pwa-db-cache-catalog.ts` / `pwa-db-cache-operations.ts`; `pwa-db.ts` pasa de 571 a 83 líneas y se amplía el contrato de la API heredada                                                                                                                                 | local                                                                 | admin: prueba `pwa-db` 4/4 · type-check, ESLint, Prettier y `git diff --check` OK; suite completa no ejecutada                                                                                                                                      |
| 2026-12-09 | 7    | Inicio del troceado de `prisma-order-repository.ts`: helpers de código/mapeo/metadatos y guardado de voucher extraídos; el adaptador pasa de 1.249 a 1.090 líneas, sin modificar transacciones                                                                                                                                                        | —                                                                     | admin: prueba de helpers 3/3 · type-check, ESLint, Prettier y `git diff --check` OK                                                                                                                                                                 |
| 2026-12-10 | 7    | Separadas las llamadas de ventas y cotizaciones de `sentrix-app/src/lib/mobile-api.ts` a `mobile-api-sales.ts`; se conservan las exportaciones en la ruta pública y no cambian rutas ni payloads                                                                                                                                                      | —                                                                     | App: `typecheck`, lint, Prettier (`--no-semi`) del módulo nuevo y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                         |
| 2026-12-10 | 7    | Extraídas las llamadas de caja y gastos de `sentrix-app/src/lib/mobile-api.ts` a `mobile-api-cash.ts`; el módulo principal pasa de 967 a 810 líneas y conserva los exports públicos                                                                                                                                                                   | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                                          |
| 2026-12-10 | 7    | Extraídas la importación de inventario y las APIs de productos/categorías a `mobile-api-catalog.ts` (336 líneas); `mobile-api.ts` pasa de 810 a 567 antes del siguiente bloque de extracción                                                                                                                                                          | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                                          |
| 2026-12-10 | 7    | Separadas las APIs de administración en `mobile-api-management.ts` (346 líneas) y las de sucursales/marcas en `mobile-api-branches-brands.ts` (<400); la fachada queda en 296 líneas                                                                                                                                                                  | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                                          |
| 2026-12-10 | 7    | Inicio del troceado de `quotations-view.tsx`: 1.558 → 1.084 líneas; estilos (392), componentes (315), calendario (205) y utilidades (35) pasan a módulos dedicados; la fachada y la meta <400 siguen pendientes                                                                                                                                       | —                                                                     | App: `typecheck`, lint, Prettier de los cuatro módulos y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                  |
| 2026-12-10 | 7    | Se extraen el selector paginado de productos a `quotation-product-picker-sheet.tsx` (146) y los diálogos de conversión, detalles y eliminación a `quotation-view-dialogs.tsx` (291); `quotations-view.tsx` baja de 1.084 a 954 líneas, sin alterar los flujos                                                                                         | —                                                                     | App: `typecheck`, lint y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                                                  |
| 2026-12-10 | 7    | Se extraen el asistente de cotización (`quotation-form-screen.tsx`, 388 líneas), su paso de productos (146), el modelo del borrador (65) y la búsqueda/paginación del catálogo (`use-quotation-products.ts`, 167); `quotations-view.tsx` baja de 954 a 766 líneas y conserva los exports y callbacks                                                  | —                                                                     | App: `typecheck`, lint sin errores ni avisos, Prettier en los cinco módulos y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                             |
| 2026-12-10 | 7    | Extraída la presentación del listado, filtros, métricas, carga/vacío y tarjetas a `quotation-list-screen.tsx` (208 líneas); `quotations-view.tsx` baja de 766 a 637 y conserva el estado de visibilidad y las callbacks                                                                                                                               | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                                          |
| 2026-12-10 | 7    | Se traslada la carga de clientes, estado y acciones del formulario a `use-quotation-form.ts` (372 líneas), se separan los totales de conversión en el modelo; `quotations-view.tsx` baja de 637 a 375                                                                                                                                                 | —                                                                     | App: typecheck, lint sin advertencias y Prettier OK; tests omitidos por instrucción de `AGENTS.md`                                                                                                                                                  |
| 2026-12-10 | 7    | Se extrae la reescritura de URLs de imágenes a `api-image-urls.ts` (130 líneas); `lib/api.ts` baja de 1.181 a 1.071 y sigue exportando `rewriteImageUrl` por la ruta pública                                                                                                                                                                          | —                                                                     | Ecommerce: type-check, lint, Prettier, `api.test.ts` 25/25 y `api-catalog.test.ts` 16/16 OK; fachada y otros monolitos siguen pendientes                                                                                                            |
| 2026-12-10 | 7    | Se extraen los normalizadores de respuestas a `api-normalizers.ts` (276 líneas) y `api-product-normalizer.ts` (236); `lib/api.ts` baja a 834 líneas y mantiene sus endpoints/fachada pública                                                                                                                                                          | `8e9993f`                                                             | Ecommerce: `api.test.ts` 25/25, `api-catalog.test.ts` 16/16, type-check, lint y Prettier OK                                                                                                                                                         |
| 2026-12-10 | 7    | Se separan las peticiones de producto (`api-product-endpoints.ts`, 389 líneas) y categorías (`api-category-endpoints.ts`, 77); política de caché y utilidades de respuesta se centralizan; `lib/api.ts` baja de 834 a 373 y conserva sus exports públicos                                                                                             | `5a457c3`                                                             | Ecommerce: `api.test.ts` 25/25, `api-catalog.test.ts` 16/16, type-check, lint, Prettier y `git diff --check` OK                                                                                                                                     |
| 2026-12-10 | 7    | Checkout dividido en tipos/schema, hook de carga de opciones y componentes de formulario/resumen/pago/avisos; `page.tsx` queda en 389 líneas. Repositorio Prisma dividido: facade 366, creación 331 y procesamiento 393; sin cambios de lógica ni contratos públicos                                                                                  | —                                                                     | Ecommerce: pruebas 4/4, type-check, lint, Prettier y `git diff --check` OK. Admin: helpers 3/3, type-check, ESLint focalizado, Prettier y `git diff --check` OK                                                                                     |
| 2026-12-10 | 7    | Barrido global de 2.060 archivos fuente rastreados/no rastreados, excluyendo dependencias y artefactos de build; 110 exceden 400 líneas (96 de aplicación, 11 de test, 2 de esquema/migración y 1 de tooling). Se registraron candidatos y tamaños                                                                                                    | —                                                                     | Recuento automatizado de líneas por archivo; criterio global no aprobado todavía                                                                                                                                                                    |
| 2026-12-10 | 7    | Extracción de la presentación de kits duplicada en `installation-details-dialog.tsx` a `installation-kits-section.tsx` (140 líneas); el diálogo baja de 1.343 a 1.182 y conserva ambos casos de estado                                                                                                                                                | —                                                                     | Test del componente 2/2, type-check y ESLint focalizado OK; Prettier continúa marcando los dos archivos nuevos pese a que su salida formateada coincide visualmente                                                                                 |
| 2026-12-10 | 7    | Se extrae el resumen de instalación completada a `installation-completion-section.tsx` (255 líneas); `installation-details-dialog.tsx` baja de 1.182 a 954 y conserva los estados y datos presentados                                                                                                                                                 | —                                                                     | Prueba del componente 2/2, type-check, ESLint focalizado y `git diff --check` OK; `prettier --check` sigue marcando los dos archivos nuevos aunque la comparación con salida LF no muestra diferencias de contenido                                 |
| 2026-12-10 | 7    | Se extrae la información de cliente y detalles técnicos de instalaciones programadas a `installation-scheduled-details-section.tsx` (200 líneas); `installation-details-dialog.tsx` baja de 954 a 756 y mantiene impresión, permisos y acciones en la fachada                                                                                         | —                                                                     | Pruebas focalizadas de secciones de instalación 4/4; admin: type-check, ESLint, Prettier y `git diff --check` OK                                                                                                                                    |
| 2026-12-10 | 7    | Se extraen los datos del cliente y la instalación pendiente a `installation-pending-details-section.tsx` (170 líneas); `installation-details-dialog.tsx` baja de 756 a 573 y conserva los fallbacks de cliente y técnicos                                                                                                                             | —                                                                     | Prueba focalizada 2/2; admin: type-check, ESLint, Prettier y `git diff --check` OK                                                                                                                                                                  |
| 2026-12-10 | 7    | Se extrae la presentación del progreso (responsable y fecha de inicio) a `installation-progress-section.tsx` (65 líneas); el diálogo baja de 573 a 518 y mantiene la condición de renderizado y los fallbacks                                                                                                                                         | —                                                                     | Prueba focalizada 2/2; admin: `type-check`, ESLint y Prettier OK; `git diff --check` OK                                                                                                                                                             |
| 2026-12-10 | 7    | Se mueve la generación PDF de `installation-details-dialog.tsx` a `installation-pdf-download.ts` (126 líneas), conservando captura, paginado y notificaciones; el diálogo baja de 518 a 398                                                                                                                                                           | —                                                                     | Admin: `type-check`, ESLint focalizado, Prettier y `git diff --check` OK; 5 suites de secciones, 10/10 tests (sin prueba directa del generador PDF)                                                                                                 |
| 2026-12-11 | 1    | Revalidada línea base y clasificación global: 2.075 fuentes; 112 sobre 400 líneas (86 admin, 21 móvil, 5 ecommerce). Inventario completo, excepciones y bloqueos PR/EAS documentados en §12                                                                                                                                                           | —                                                                     | Bun 1.4.0: type-check/lint/tests OK en las 3 apps; admin 1.761 tests/358 archivos, ecommerce 345/58, móvil 217/41. Admin lint: 0 errores/1 aviso; no se ejecutó integración/E2E                                                                     |
| 2026-12-11 | 2    | Consolidada la orquestación de `CreateCompletedStockTransferUseCase`; la fachada de inventario conserva su contrato/error, puertos/listado/validación reusan los contratos canónicos; límites de `products`, `products-catalog` y `product-catalog` verificados y preservados                                                                         | —                                                                     | Admin: full suite 1.767 tests/359 archivos, type-check y lint (0 errores/1 aviso); tras ampliar los casos preexistentes de `route.test.ts`, prueba focalizada 4/4, type-check y Prettier OK; no se cambió código de producto ni repositorios Prisma |
| 2026-12-11 | 4    | Separados repositorios Prisma de lectura/escritura, mapeo y notificación; las fachadas públicas y límites transaccionales se conservan; `PrismaProductHistoryRepository` (535) queda como excepción cohesiva con decisión registrada en §12                                                                                                           | —                                                                     | Admin: suite completa 1.774 tests/361 archivos, `tsc`, lint (0 errores/1 aviso) y build (127 páginas) OK; tras añadir el test cronológico del historial, suite focalizada 2/2 OK                                                                    |
| 2026-12-11 | 5    | Censo global actualizado a 2.156 fuentes/106 grandes; vista móvil y admin de instalaciones reducidas a <400; privacidad/seguridad, PWA y solicitudes de cotización separadas; 90 candidatos C5 siguen pendientes                                                                                                                                      | —                                                                     | App: `typecheck`, lint y tests 219/41 OK; admin: `tsc`, lint (0 errores/1 aviso), privacy/PWA/quote/day-model focalizados 12/12 OK; suite completa admin más reciente 1.774/361, no repetida después de ampliar pruebas                             |
| 2026-12-11 | 5    | Refactor del diálogo de caja: `cash-record-details-dialog.tsx` pasa de 924 a 314 líneas; presentación separada en secciones de actividad, resumen monetario, pagos y ventas. Censo posterior: 2.161 fuentes/105 grandes; 89 C5 pendientes                                                                                                             | —                                                                     | Admin: `cash-record-details-dialog.test.tsx` 7/7, `tsc --noEmit`, lint (0 errores/1 aviso preexistente), Prettier y `git diff --check` OK                                                                                                           |
| 2026-12-11 | 5    | Listado de ventas y paginación extraídos a `sales-report-list.tsx` (176 líneas); `sales-report-tab.tsx` sigue C5 con 985 líneas formateadas. El componente mantiene el contrato de `ReportSaleRow`                                                                                                                                                    | —                                                                     | Admin: `sales-report-tab.test.tsx` 23/23 (incluye paginación de 11 filas), `tsc --noEmit`, lint (0 errores/1 aviso), Prettier y `git diff --check` OK                                                                                               |
| 2026-12-11 | 5    | Extraídas tendencia diaria, top de productos y ventas por hora a `sales-report-trend-charts.tsx`; `sales-report-tab.tsx` baja de 906 a 748 líneas y sigue en C5. Censo: 2.163 fuentes/105 grandes, 89 C5                                                                                                                                              | —                                                                     | Admin: `sales-report-tab.test.tsx` 23/23, suite completa 1.788/367, `tsc --noEmit`, lint (0 errores/1 aviso preexistente), Prettier y `git diff --check` OK                                                                                         |
| 2026-12-11 | 5    | Generación de compra extraída a `lib/purchase-pdf.ts` (229 líneas); `lib/pdf-generator.ts` conserva la fachada y baja de 900 a 628. Censo posterior: 2.165 fuentes/105 grandes, 89 C5                                                                                                                                                                 | —                                                                     | Admin: prueba de compra 1/1 antes y después; compra + kit 3/3, `tsc --noEmit`, ESLint focalizado, Prettier y `git diff --check` OK                                                                                                                  |
| 2026-12-13 | 6    | Integrados los E2E críticos de admin al workflow de CI con PostgreSQL 16 aislado; el setup valida URL, loopback y sufijo de base antes de conectar, y se eliminaron secretos de producción de la verificación                                                                                                                                       | `f2738be`                                                             | PR #3: `affected-tests` 49070141149 (tres apps) y `deploy-admin` 49070141159 (migraciones, suites, E2E auth/negocio y build) OK; despliegue VPS omitido en PR                                                                                                                                                 |
| 2026-12-13 | 7    | Verificados `owner`/`projectId`, perfiles EAS y existencia de assets; la distribución queda bloqueada hasta recibir arte oficial, acceso/credenciales EAS y variables backend; no se simula disponibilidad ni se declara listo el build                                                                                                            | —                                                                     | `app.json` referencia seis archivos existentes; README confirma que son assets de template. `eas.json` configura preview/production; builds EAS no ejecutados por falta de inputs externos                                                                                                                                 |

---

## 15. Anexo — Comandos útiles

```powershell
# Verificación rápida por app
cd sentrix-admin    ; bunx tsc --noEmit ; bun run lint
cd sentrix-ecomerce ; bunx tsc --noEmit ; bun run lint ; bun run test
cd sentrix-app      ; bunx tsc --noEmit ; bun run lint ; bun run test

# Instalación limpia tras quitar dependencias (raíz para los hooks de Husky)
bun install
cd sentrix-admin && bun install
cd ../sentrix-ecomerce && bun install
cd ../sentrix-app && bun install

# Volver a detectar archivos muertos (script temporal de la auditoría)
# C:\Users\NUWESOFT\AppData\Local\Temp\opencode\find-dead.mjs
```

> La bitácora distingue cambios ejecutados de estados ya existentes. Las fases 6 y
> 7 de cohesión están completas en el alcance acordado: 95 fuentes >400
> clasificadas y C5 sin candidatas pendientes. CI/E2E se validaron en PR #3; los
> builds EAS siguen bloqueados por assets oficiales, acceso/credenciales de firma
> y configuración backend externa, por lo que la distribución móvil no se declara
> lista.
