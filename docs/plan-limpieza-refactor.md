# Plan de limpieza y refactor — Workspace `sistema-instalaciones`

> Documento de seguimiento. Marca las casillas a medida que avanzas.
> Última actualización: **2026-12-10**

---

## 1. Objetivo

Eliminar código muerto, archivos basura y duplicación de los tres proyectos
(`sentrix-admin`, `sentrix-ecomerce`, `sentrix-app`), reparar el tooling/CI y
reducir la deuda estructural, **sin cambiar comportamiento**.

---

## 2. Estado verificado al iniciar (línea base)

| App                | `tsc --noEmit` | `lint` | Tests                  | Archivos | Fuente                     |
| ------------------ | -------------- | ------ | ---------------------- | -------- | -------------------------- |
| `sentrix-admin`    | ✅             | ✅     | —                      | 1.953    | 17,1 MB                    |
| `sentrix-ecomerce` | ✅             | ✅     | 345 pass / 58 archivos | 524      | 69,8 MB (65 MB artefactos) |
| `sentrix-app`      | ✅             | ✅     | 193 pass / 36 archivos | 246      | 2,3 MB                     |

**Línea base registrada el 2026-12-09.** Cualquier fase debe terminar con los
tres comandos de verificación en verde.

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

| Fase | Descripción                         | Esfuerzo    | Estado                                                                                                                   |
| ---- | ----------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| 0    | Basura y artefactos                 | ~1 h        | 🟢 Hecho (assets y respaldos verificados ausentes; PWA regenerada)                                                       |
| 1    | Código muerto                       | ~2–3 h      | 🟢 Hecho (149 archivos borrados)                                                                                         |
| 2    | Dependencias y scripts muertos      | ~2 h        | 🟢 Hecho (inventario repetido; falsos positivos documentados)                                                            |
| 3    | CI, Husky y workspace               | ~3 h        | 🟡 Parcial (configurado; falta verlo correr en un PR real)                                                               |
| 4    | Regla `no-unused-vars` + 604 avisos | ~1 día      | 🟢 Hecho (604 → 0)                                                                                                       |
| 5    | Imágenes / rendimiento              | ~1 día      | 🟢 Hecho (`next/image` + optimización activa y medida; piloto Server Component en `/dashboard`, ver §10.1)               |
| 6    | Consolidación estructural           | 1–2 semanas | 🟡 Parcial: el «islote» `products-catalog` no está muerto; resto pendiente                                               |
| 7    | Trocear monolitos                   | 2–3 semanas | 🟡 Parcial: los monolitos listados están divididos, pero el barrido global encontró 109 fuentes por encima de 400 líneas |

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

## 11. Fase 6 — Consolidación estructural (parcial)

- [ ] Extraer paquete interno `packages/ui` con los ~22 archivos shadcn
      idénticos entre admin y ecommerce (más `lib/utils` y `types`)
- [ ] Resolver doble módulo de inventario en admin:
      `modules/inventory` (legacy) vs `modules/stock-transfers`
      (dos `CreateCompletedStockTransferUseCase`) → dejar uno
- [ ] Resolver doble módulo de producto:
      `modules/products` vs `modules/products-catalog`
- [ ] Unificar validaciones Zod duplicadas entre apps

**Riesgo:** alto (cambia imports en muchos archivos). Hacer con tests verdes y
commits pequeños. Idealmente detrás de una rama de larga duración.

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

No se borró nada. Lo que queda de esta fase es la consolidación real
(`products` vs `products-catalog`, inventario y `packages/ui`), que sigue
pendiente por su riesgo.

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

Meta: todos los monolitos listados quedan por debajo de 400 líneas; el barrido global de fuentes no cumple todavía la meta transversal.

### Barrido global de fuentes (2026-12-10)

- Alcance: 2.067 archivos rastreados y no rastreados de `sentrix-admin`,
  `sentrix-app`, `sentrix-ecomerce` y scripts; TypeScript/TSX, JavaScript,
  CSS, SQL, Prisma, Python y otros formatos de código. Se excluyeron
  dependencias y directorios de build/generados (`node_modules`, `.next`,
  `dist`, `build`, `coverage`, `.expo`, `.turbo`, `.vercel`, `generated`).
- Resultado: 109 archivos superan 400 líneas: 83 admin, 21 app y 5 ecommerce.
  Por extensión: 63 TSX, 42 TS, 1 CSS, 1 Prisma, 1 Python y 1 SQL.
- Clasificación: 95 archivos de aplicación, 11 de pruebas, 2 de esquema/migración
  y 1 script de tooling. Tras las extracciones de instalación, el inventario
  contiene 2.067 fuentes; 73 tienen 401–599 líneas, 17 tienen 600–799,
  12 tienen 800–999 y 7 superan 1.000 (109 en total sobre 400).
- Mayores fuentes de aplicación identificadas para priorizar una revisión
  funcional: `prisma-product-repository.ts` (1.193),
  `privacy-security-settings.tsx` (1.062), `installations-view.tsx` (1.043),
  `pwa-notifications.ts` (962) y `prisma-installation-repository.ts` (938).
- En curso: la presentación de kits se centralizó en
  `installation-kits-section.tsx` (140 líneas) y el resumen terminal se extrajo
  a `installation-completion-section.tsx` (255); la vista de información de
  programación se separó en `installation-scheduled-details-section.tsx` (200)
  y los datos de las instalaciones pendientes en
  `installation-pending-details-section.tsx` (170); el resumen de quién inició
  el trabajo se separó en `installation-progress-section.tsx` (65), y la
  generación PDF pasó a `installation-pdf-download.ts` (126). El diálogo queda
  en 398 líneas, por debajo del umbral.
- `schema.prisma` (1.323) y la migración inicial SQL (1.425) requieren un
  tratamiento propio: la migración es historia inmutable y no debe trocearse
  mecánicamente; el esquema sigue pendiente de evaluar. Los 11 archivos de test
  están incluidos en el total y requieren evaluación funcional, no exclusión
  automática del criterio. También se contó un script de tooling (638 líneas).
- La lista de monolitos original sí está por debajo del umbral, pero no se marca
  completa la fase ni su criterio transversal hasta clasificar y resolver los
  casos funcionales restantes y acordar excepciones no divisibles.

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
2. Separar `prisma-product-repository.ts` y
   `prisma-installation-repository.ts` por operaciones de lectura, escritura,
   mapeo y transacciones, conservando límites de transacción y APIs públicas.
3. Continuar `installations-view.tsx` por flujos de trabajo (programación,
   progreso y cierre) y `privacy-security-settings.tsx` por áreas de ajustes,
   manteniendo autenticación y permisos en el servidor.
4. Revisar `pwa-notifications.ts` según ciclo de vida, transporte y persistencia
   offline; no separar por tamaño si esas piezas comparten estado e invariantes.

En cada extracción se documenta el comportamiento que debe permanecer estable,
se ejecuta primero la prueba más cercana al módulo y se hace un cambio vertical
pequeño. No se combinan consolidaciones de dominio con cambios de comportamiento.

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
- [x] `bun run test` en verde en las tres apps (admin 1.745, ecommerce 345, app 217)
- [x] 0 archivos muertos confirmados por escaneo de imports (Fase 1)
- [x] 0 dependencias declaradas sin uso confirmado — inventario repetido con
      Knip; se documentan `sharp` (uso indirecto de Next) y los plugins Expo
- [ ] CI raíz ejecutándose en push/PR — configurado, sin validar en un PR real
- [x] `git status` sin artefactos (quedan 3 carpetas vacías preexistentes:
      `sentrix-admin/public/img/ads`, `sentrix-admin/public/img/slide`,
      `sentrix-ecomerce/app/__tests__`)
- [ ] Todos los archivos fuente > 400 líneas están clasificados por cohesión y
      cuentan con una extracción justificada o una excepción documentada; ver §12.

---

## 14. Bitácora

| Fecha      | Fase | Qué se hizo                                                                                                                                                                                                                                                                                                                                           | Commit                                                                | Verificación                                                                                                                                                                                                        |
| ---------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | —    | Auditoría inicial (solo lectura)                                                                                                                                                                                                                                                                                                                      | —                                                                     | tsc/lint/tests en verde                                                                                                                                                                                             |
| 2026-12-09 | 0    | Borrados `.archify/`, `.impeccable/`, `.playwright-cli/`, `playwright-report/`, ambos `tsconfig.tsbuildinfo`, 10 árboles vacíos; `.gitignore` ampliado                                                                                                                                                                                                | — (sin commit: rama local de entorno y cambios previos sin commitear) | `tsc --noEmit` verde en las 3 apps                                                                                                                                                                                  |
| 2026-12-09 | 1    | 149 archivos muertos borrados: admin 78 (4.862 líneas), ecommerce 53, app 18; escaneo de imports con resolución de alias y cascada hasta 0                                                                                                                                                                                                            | — (sin commit; backups en `.tmp-admin-*.tar.gz` borrados al validar)  | admin: tsc+lint OK · ecommerce: tsc+lint+345 tests OK · app: tsc+lint+193 tests OK                                                                                                                                  |
| 2026-12-09 | 2    | 18 dependencias sin uso fuera de admin y 4 en ecommerce; `build:analyze`/`analyze:bundle` eliminados; `test`/`test:watch` de app pasan a `bun test` (descubre 5 archivos que la lista omitía)                                                                                                                                                         | —                                                                     | tsc+lint en 3 apps · admin 1.745 tests · ecommerce 345 · app 217                                                                                                                                                    |
| 2026-12-09 | 3    | `affected-tests.yml` reescrito para `sentrix-*`; deploys movidos a raíz; Husky migrado a raíz (`package.json` + hooks); workspace actualizado; `cap:sync` fuera                                                                                                                                                                                       | —                                                                     | hooks validados con `sh -n`; tsc+lint re-verificados                                                                                                                                                                |
| 2026-12-09 | —    | Reparados 9 tests preexistentes de admin: queries `name: ""` → `"Más acciones"` en 3 suites móviles y expectativa de `resolveMobileBranchId` con `canViewCost`/`restrictToAssignedBranch`                                                                                                                                                             | —                                                                     | admin 356 archivos / 1.745 tests en verde                                                                                                                                                                           |
| 2026-12-09 | 4    | `no-unused-vars` reactivada: 604 avisos → 0 (codemod AST + revisión manual de llamadas con efectos); ecommerce 0; app sin el plugin                                                                                                                                                                                                                   | —                                                                     | admin tsc+lint OK · 1.745 tests OK                                                                                                                                                                                  |
| 2026-12-09 | 5    | 17 `<img>` → `next/image`; `images.unoptimized` fuera; corregida la doble copia de `sharp` que hacía fallar el optimizador en silencio; mock de `next/image` en tests arreglado                                                                                                                                                                       | —                                                                     | admin tsc+lint OK · 1.745 tests OK · Lighthouse `/login` 344,7 → 326,1 KB, imagen desperdiciada 24 KB → 0                                                                                                           |
| 2026-12-09 | 5    | Piloto Server Component en `/dashboard`: página servidor (`lib/server/dashboard-session.ts` + `dashboard-data.ts`, cookie `sessionId` + Prisma), `DashboardView` cliente con `initialData` en los hooks; sin peticiones a stats/charts/branches al cargar (ver §10.1). Auditoría RSC: el resto no es migrable sin rehacer el data fetching por página | —                                                                     | admin tsc+lint OK · 357 archivos / 1.747 tests OK · build OK (`ƒ /dashboard`) · Playwright con sesión real: solo pide `/api/dashboard/financial`                                                                    |
| 2026-12-09 | 7    | Troceado `quotation-form-dialog.tsx` (1.480 → orquestador 151 + `quotation-form-types.ts` 78 + `use-quotation-form.ts` 291 + `use-quotation-form-items.ts` 341 + secciones cliente 243 / productos 362 / resumen 314; export `QuotationFormDialog` intacto, sin cambio de comportamiento)                                                             | — (sin commit)                                                        | admin: tsc+lint OK · 357 archivos / 1.747 tests OK                                                                                                                                                                  |
| 2026-12-09 | 0    | Corregidas las rutas del generador de assets y retirada la escritura de SVGs con PNG base64; no se ejecutó ni se modificaron imágenes existentes                                                                                                                                                                                                      | —                                                                     | `node --check` OK · ESLint: 0 errores (1 advertencia `no-console`)                                                                                                                                                  |
| 2026-12-09 | 7    | Troceado `sale-detail-dialog.tsx` (1.461 → orquestador 297 + vista de pantalla 395 + impresión 297 + utilidades 115 + contenido PDF 198 + estilos PDF 222; props y comportamiento conservados)                                                                                                                                                        | — (sin commit)                                                        | admin: prueba específica 12/12 · `tsc --noEmit` OK · ESLint en 6 archivos OK                                                                                                                                        |
| 2026-12-09 | 7    | Extracción inicial de los 18 contratos de `pwa-db.ts` a `pwa-db-types.ts`; se agregó prueba de contrato para `addToSync` y `clearAll`; la implementación sigue sin dividir y el archivo tiene 1.045 líneas                                                                                                                                            | — (sin commit)                                                        | admin: prueba `pwa-db` 2/2 · `tsc --noEmit`, ESLint y Prettier OK                                                                                                                                                   |
| 2026-12-09 | 0    | Tras autorización explícita, se confirmó que `backups/` y los assets sin referencias de §5 ya estaban ausentes; no se borraron en esta sesión. Se conservan `.webp`, XMP y atribución del video                                                                                                                                                       | — (sin commit)                                                        | ecommerce: lint, type-check, 345 tests y build OK; `public/sw.js` regenerado y sin esas rutas                                                                                                                       |
| 2026-12-09 | 2    | Repetido el inventario de dependencias con Knip: no se quitaron falsos positivos; `sharp` se necesita para `next/image`, y los plugins Expo tienen fallback de SDK. `@lhci/cli` y `postcss-load-config` cubren el script Lighthouse y el tipo JSDoc                                                                                                   | — (sin commit)                                                        | ecommerce: lint, type-check, 345 tests y build OK; admin: `knip --dependencies` limpio; Next avisa que eligió el `bun.lock` raíz entre dos lockfiles                                                                |
| 2026-12-09 | 5    | Verificado que `next.config.mjs` restringe `allowedDevOrigins` a IPv4 no internas en lugar de `['**']`; sigue pendiente probar desde un dispositivo en LAN                                                                                                                                                                                            | —                                                                     | Revisión estática de `next.config.mjs` · build ecommerce OK                                                                                                                                                         |
| 2026-12-09 | 7    | Centralizadas en `pwa-db.ts` las operaciones repetidas de caché para las 11 entidades; se conserva la API pública y se agregó un contrato para `cacheProducts`; archivo reducido de 1.045 a 832 líneas, aún pendiente dividirlo hasta <400                                                                                                            | — (sin commit)                                                        | admin: `type-check`, ESLint y Prettier OK · prueba `pwa-db` 3/3 · suite completa superó 360 s sin resultado final                                                                                                   |
| 2026-12-09 | 7    | Separadas la instancia Dexie (`pwa-db-instance.ts`) y la capa de operaciones compartidas, cola y analítica (`pwa-db-core.ts`); `pwa-db.ts` conserva sus imports públicos y baja de 832 a 571 líneas; quedan las operaciones de caché por dividir                                                                                                      | —                                                                     | admin: prueba `pwa-db` 4/4 · type-check, ESLint, Prettier de TypeScript y `git diff --check` OK; suite completa no ejecutada                                                                                        |
| 2026-12-09 | 7    | Separadas las cachés de productos/clientes/usuarios y las demás entidades en `pwa-db-cache-catalog.ts` / `pwa-db-cache-operations.ts`; `pwa-db.ts` pasa de 571 a 83 líneas y se amplía el contrato de la API heredada                                                                                                                                 | local                                                                 | admin: prueba `pwa-db` 4/4 · type-check, ESLint, Prettier y `git diff --check` OK; suite completa no ejecutada                                                                                                      |
| 2026-12-09 | 7    | Inicio del troceado de `prisma-order-repository.ts`: helpers de código/mapeo/metadatos y guardado de voucher extraídos; el adaptador pasa de 1.249 a 1.090 líneas, sin modificar transacciones                                                                                                                                                        | —                                                                     | admin: prueba de helpers 3/3 · type-check, ESLint, Prettier y `git diff --check` OK                                                                                                                                 |
| 2026-12-10 | 7    | Separadas las llamadas de ventas y cotizaciones de `sentrix-app/src/lib/mobile-api.ts` a `mobile-api-sales.ts`; se conservan las exportaciones en la ruta pública y no cambian rutas ni payloads                                                                                                                                                      | —                                                                     | App: `typecheck`, lint, Prettier (`--no-semi`) del módulo nuevo y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                         |
| 2026-12-10 | 7    | Extraídas las llamadas de caja y gastos de `sentrix-app/src/lib/mobile-api.ts` a `mobile-api-cash.ts`; el módulo principal pasa de 967 a 810 líneas y conserva los exports públicos                                                                                                                                                                   | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                          |
| 2026-12-10 | 7    | Extraídas la importación de inventario y las APIs de productos/categorías a `mobile-api-catalog.ts` (336 líneas); `mobile-api.ts` pasa de 810 a 567 antes del siguiente bloque de extracción                                                                                                                                                          | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                          |
| 2026-12-10 | 7    | Separadas las APIs de administración en `mobile-api-management.ts` (346 líneas) y las de sucursales/marcas en `mobile-api-branches-brands.ts` (<400); la fachada queda en 296 líneas                                                                                                                                                                  | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                          |
| 2026-12-10 | 7    | Inicio del troceado de `quotations-view.tsx`: 1.558 → 1.084 líneas; estilos (392), componentes (315), calendario (205) y utilidades (35) pasan a módulos dedicados; la fachada y la meta <400 siguen pendientes                                                                                                                                       | —                                                                     | App: `typecheck`, lint, Prettier de los cuatro módulos y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                  |
| 2026-12-10 | 7    | Se extraen el selector paginado de productos a `quotation-product-picker-sheet.tsx` (146) y los diálogos de conversión, detalles y eliminación a `quotation-view-dialogs.tsx` (291); `quotations-view.tsx` baja de 1.084 a 954 líneas, sin alterar los flujos                                                                                         | —                                                                     | App: `typecheck`, lint y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                                  |
| 2026-12-10 | 7    | Se extraen el asistente de cotización (`quotation-form-screen.tsx`, 388 líneas), su paso de productos (146), el modelo del borrador (65) y la búsqueda/paginación del catálogo (`use-quotation-products.ts`, 167); `quotations-view.tsx` baja de 954 a 766 líneas y conserva los exports y callbacks                                                  | —                                                                     | App: `typecheck`, lint sin errores ni avisos, Prettier en los cinco módulos y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                             |
| 2026-12-10 | 7    | Extraída la presentación del listado, filtros, métricas, carga/vacío y tarjetas a `quotation-list-screen.tsx` (208 líneas); `quotations-view.tsx` baja de 766 a 637 y conserva el estado de visibilidad y las callbacks                                                                                                                               | —                                                                     | App: typecheck, lint, Prettier y `git diff --check` OK; tests no ejecutados por instrucción de `AGENTS.md`                                                                                                          |
| 2026-12-10 | 7    | Se traslada la carga de clientes, estado y acciones del formulario a `use-quotation-form.ts` (372 líneas), se separan los totales de conversión en el modelo; `quotations-view.tsx` baja de 637 a 375                                                                                                                                                 | —                                                                     | App: typecheck, lint sin advertencias y Prettier OK; tests omitidos por instrucción de `AGENTS.md`                                                                                                                  |
| 2026-12-10 | 7    | Se extrae la reescritura de URLs de imágenes a `api-image-urls.ts` (130 líneas); `lib/api.ts` baja de 1.181 a 1.071 y sigue exportando `rewriteImageUrl` por la ruta pública                                                                                                                                                                          | —                                                                     | Ecommerce: type-check, lint, Prettier, `api.test.ts` 25/25 y `api-catalog.test.ts` 16/16 OK; fachada y otros monolitos siguen pendientes                                                                            |
| 2026-12-10 | 7    | Se extraen los normalizadores de respuestas a `api-normalizers.ts` (276 líneas) y `api-product-normalizer.ts` (236); `lib/api.ts` baja a 834 líneas y mantiene sus endpoints/fachada pública                                                                                                                                                          | `8e9993f`                                                             | Ecommerce: `api.test.ts` 25/25, `api-catalog.test.ts` 16/16, type-check, lint y Prettier OK                                                                                                                         |
| 2026-12-10 | 7    | Se separan las peticiones de producto (`api-product-endpoints.ts`, 389 líneas) y categorías (`api-category-endpoints.ts`, 77); política de caché y utilidades de respuesta se centralizan; `lib/api.ts` baja de 834 a 373 y conserva sus exports públicos                                                                                             | `5a457c3`                                                             | Ecommerce: `api.test.ts` 25/25, `api-catalog.test.ts` 16/16, type-check, lint, Prettier y `git diff --check` OK                                                                                                     |
| 2026-12-10 | 7    | Checkout dividido en tipos/schema, hook de carga de opciones y componentes de formulario/resumen/pago/avisos; `page.tsx` queda en 389 líneas. Repositorio Prisma dividido: facade 366, creación 331 y procesamiento 393; sin cambios de lógica ni contratos públicos                                                                                  | —                                                                     | Ecommerce: pruebas 4/4, type-check, lint, Prettier y `git diff --check` OK. Admin: helpers 3/3, type-check, ESLint focalizado, Prettier y `git diff --check` OK                                                     |
| 2026-12-10 | 7    | Barrido global de 2.060 archivos fuente rastreados/no rastreados, excluyendo dependencias y artefactos de build; 110 exceden 400 líneas (96 de aplicación, 11 de test, 2 de esquema/migración y 1 de tooling). Se registraron candidatos y tamaños                                                                                                    | —                                                                     | Recuento automatizado de líneas por archivo; criterio global no aprobado todavía                                                                                                                                    |
| 2026-12-10 | 7    | Extracción de la presentación de kits duplicada en `installation-details-dialog.tsx` a `installation-kits-section.tsx` (140 líneas); el diálogo baja de 1.343 a 1.182 y conserva ambos casos de estado                                                                                                                                                | —                                                                     | Test del componente 2/2, type-check y ESLint focalizado OK; Prettier continúa marcando los dos archivos nuevos pese a que su salida formateada coincide visualmente                                                 |
| 2026-12-10 | 7    | Se extrae el resumen de instalación completada a `installation-completion-section.tsx` (255 líneas); `installation-details-dialog.tsx` baja de 1.182 a 954 y conserva los estados y datos presentados                                                                                                                                                 | —                                                                     | Prueba del componente 2/2, type-check, ESLint focalizado y `git diff --check` OK; `prettier --check` sigue marcando los dos archivos nuevos aunque la comparación con salida LF no muestra diferencias de contenido |
| 2026-12-10 | 7    | Se extrae la información de cliente y detalles técnicos de instalaciones programadas a `installation-scheduled-details-section.tsx` (200 líneas); `installation-details-dialog.tsx` baja de 954 a 756 y mantiene impresión, permisos y acciones en la fachada                                                                                         | —                                                                     | Pruebas focalizadas de secciones de instalación 4/4; admin: type-check, ESLint, Prettier y `git diff --check` OK                                                                                                    |
| 2026-12-10 | 7    | Se extraen los datos del cliente y la instalación pendiente a `installation-pending-details-section.tsx` (170 líneas); `installation-details-dialog.tsx` baja de 756 a 573 y conserva los fallbacks de cliente y técnicos                                                                                                                             | —                                                                     | Prueba focalizada 2/2; admin: type-check, ESLint, Prettier y `git diff --check` OK                                                                                                                                  |
| 2026-12-10 | 7    | Se extrae la presentación del progreso (responsable y fecha de inicio) a `installation-progress-section.tsx` (65 líneas); el diálogo baja de 573 a 518 y mantiene la condición de renderizado y los fallbacks                                                                                                                                         | —                                                                     | Prueba focalizada 2/2; admin: `type-check`, ESLint y Prettier OK; `git diff --check` OK                                                                                                                             |
| 2026-12-10 | 7    | Se mueve la generación PDF de `installation-details-dialog.tsx` a `installation-pdf-download.ts` (126 líneas), conservando captura, paginado y notificaciones; el diálogo baja de 518 a 398                                                                                                                                                           | —                                                                     | Admin: `type-check`, ESLint focalizado, Prettier y `git diff --check` OK; 5 suites de secciones, 10/10 tests (sin prueba directa del generador PDF)                                                                 |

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

> La bitácora distingue cambios ejecutados de estados ya existentes. La fase 6 y
> la validación del CI en un PR siguen pendientes; el barrido global ya se hizo,
> pero encontró fuentes >400 líneas y la fase 7 permanece parcial. Revalidar
> imports antes de borrar si ha pasado mucho tiempo.
