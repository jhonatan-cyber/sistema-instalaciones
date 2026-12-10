# SENTRIX

Aplicación de gestión comercial (ventas, inventario, caja, reportes, RR.HH.)
construida con Next.js 16, Prisma (PostgreSQL) y React 19.

## Pagos divididos en ventas

Una venta puede pagarse con **varios métodos a la vez** (p. ej. Bs 50 en
**efectivo** + Bs 100 por **QR** o **transferencia**). En el formulario de
venta (página de nueva venta o diálogo) cada método tiene su checkbox y su
monto; la suma debe cubrir el total de la venta (se muestra "Completo",
"Faltan Bs X" o "Sobran Bs X" en vivo).

- Se persiste `Sale.paymentMethod` como resumen (el método único, o `mixto`)
  y la lista completa en la columna nueva `Sale.payments` (JSON) — migración
  `20260812000000_sale_split_payments`.
- La **caja** registra cada método con SOLO su monto: los buckets
  `paymentMethods` del metadata del cashRecord y los campos de ingreso
  (`cashIncome`, `qrIncome`, `cardIncome`, `transferIncome`) se incrementan
  por método, no con el total. Editar una venta revierte los montos viejos
  por método y aplica los nuevos (deltas netos por campo).
- Las ventas creadas antes de la feature (sin `payments`) se tratan como un
  pago único con su método legacy: todo sigue funcionando igual.
- Validación de dominio en `modules/sales/domain/payments.ts`
  (`assertValidSalePayments` exige al menos un método, montos > 0, sin
  métodos repetidos y suma ≈ total).
- La **devolución (refund)** de una venta con pago dividido solo puede
  devolver la parte pagada en **efectivo** (`getSaleCashRefundableAmount`
  limita el monto al bucket efectivo; validado por
  `assertRefundAmountWithinSaleCash` en `modules/sales/domain/refund-sale.ts`).
  Las ventas de pago único o legacy conservan el comportamiento histórico
  (devolver hasta el total).
- El **desglose por método** se muestra en el cierre de caja
  (`cash-close-dialog`: monto + cantidad de ventas por método, sin bucket
  "mixto"), en el detalle de caja (fila de venta con "efectivo Bs 25 + qr
  Bs 15") y en el reporte de caja en PDF (resumen por método y columna
  Pago con el desglose de cada venta). La conciliación del cierre y el
  resumen del reporte reparten por `Sale.payments` vía
  `allocateSalePayments` (con fallback legacy al método único).
- El **reporte de ventas** (`/api/reports/sales` + `SalesReportTab`) reparte
  `salesByPaymentMethod` por `Sale.payments` (sin bucket "mixto") y la
  columna Pago del listado y del PDF muestran el desglose por método
  ("Mixto (Efectivo Bs 25 + QR Bs 15)"). El comprobante de venta
  individual (sale-detail-dialog) ya lo mostraba desde la feature. El
  presenter `presentSale` expone `branchName` (derivado de `branch`) para
  que el SaleDetailDialog muestre la sucursal incluso al abrir desde un
  detalle re-feteado, no solo desde el listado. El
  gráfico de métodos usa `formatPaymentLabel` (labels legibles:
  "Transferencia", "Crédito", "Cheque"...) y colores consistentes por
  método (incluidos los nuevos) en el tab y en el PDF exportado. El pie
  chart del reporte incluye una leyenda personalizada ordenada por monto
  desc con el monto y porcentaje de cada método, y el PDF exportado dibuja
  la misma leyenda con los colores por método (`paymentMethodLegend` en
  `lib/export-sales-report-pdf.ts`). La leyenda es **interactiva**: un click
  oculta/muestra el método en el pie chart (con "Mostrar todos" para
  restablecer): el segmento oculto queda **atenuado en gris** en el pie (no
  desaparece), igual que la barra del dashboard, y el **dot de la leyenda
  personalizada también pasa a gris** (vía `getPaymentBarColor`), coherente
  con fila y segmento.
- El reporte de ventas también desglosa **el monto vendido por sucursal**:
  `salesByBranch` incluye monto, % del total y número de transacciones
  (`count` desde el repo, vía `groupBy` con `_count`, **ordenado por monto
  desc**), y se muestra en una tabla/leyenda junto al BarChart en el tab y
  como columna extra
  "Transacciones" en la tabla del PDF exportado, que además cierra con una
  fila de **total general** (suma de transacciones y montos, 100%). El
  miniBar del tab es **clicable**: un click en una barra abre el detalle de
  la primera venta de esa sucursal (o filtra la tabla si la sucursal no
  tiene filas en el listado), y un click en una fila de la tabla filtra a
  esa sucursal, la resalta y ofrece "Mostrar todas las sucursales"; el PDF
  exportado es estático y no soporta esta interacción (muestra el desglose
  completo). El **listado de ventas** del
  reporte abre un **modal de detalle** (`report-sale-detail-dialog`) al
  hacer click en una fila: muestra el desglose por sucursal destacado, el
  método de pago con pagos divididos y los totales de la venta (sin
  re-fetch: usa los datos que ya trae el reporte, así no exige permiso de
  ventas). El modal incluye botones **Imprimir** (vista de impresión con
  comprobante) y **PDF** (jsPDF + html2canvas con iframe aislado), mismo
  patrón que el SaleDetailDialog del módulo de ventas, y **navegación
  anterior/siguiente** entre las ventas de la misma sucursal (con contador
  "X de Y" en el encabezado). Mientras el modal está abierto, la barra del
  miniBar de la sucursal de la venta se resalta en **ámbar** y el resto se
  atenúa, para mantener el contexto visual. Además, al filtrar por una
  sucursal  específica desde el selector global, el card "Ventas por
  Sucursal" se muestra con esa sucursal **resaltada en verde oscuro** (la
  barra única con el total del período, mismo fallback que el PDF). Debajo
  del miniBar hay una **leyenda de colores** (verde = sin filtro, verde
  oscuro = sucursal filtrada, ámbar = venta abierta en el modal, gris =
  atenuado). La **tabla de sucursales** comparte el mismo resaltado por
  estado (borde/fondo y punto de color esmeralda, ámbar o neutro con
  `data-state="filtered|detail|default"`), sincronizada con la barra. La
  lógica de estado vive en `lib/branch-state.ts` (`getBranchState`,
  `getBranchBarFill` y `BRANCH_STATE_LEGEND`), fuente de verdad única para
  barra, fila y leyenda. Con la tabla filtrada a otra sucursal, la fila de
  la sucursal abierta en el modal se mantiene visible y resaltada en ámbar
  mientras se navega anterior/siguiente (se oculta de nuevo al cerrar).
- El **dashboard** (`/api/dashboard/charts` + `DashboardCharts`) cuenta las
  transacciones por método repartiendo los pagos divididos (una venta
  pagada en efectivo + QR cuenta 1 en cada método, sin bucket "mixto") y
  usa `formatPaymentLabel` + colores consistentes por método en su gráfico
  (igual que el reporte de ventas) y muestra una leyenda personalizada con
  el monto y porcentaje por método (el repo expone `total` por método
  además del conteo). Los labels y colores de métodos de pago viven en
  `lib/format-utils.ts` (`formatPaymentLabel`, `PAYMENT_COLORS`,
  `getPaymentColor`) y se comparten entre reporte de ventas, dashboard y
  web-sales. Las tarjetas de **ventas recientes** del dashboard
  (dashboard-alerts) muestran el desglose por método en ventas mixtas
  ("Mixto (Efectivo Bs 25 + QR Bs 15)"). La leyenda del gráfico de métodos
  del dashboard es **interactiva** (click para ocultar/mostrar métodos en
  el BarChart), igual que la del reporte: al ocultar un método su **barra
  queda atenuada en gris** en el BarChart (no desaparece),  sincronizada con la fila tachada de la leyenda, con la leyenda de estado
  "Oculto (atenuado)" bajo el gráfico. La lógica visible/oculto vive en
  `lib/payment-method-state.ts` (`toggleHiddenMethod`, `hasHiddenMethods`,
  `getVisiblePaymentMethods`, `getPaymentBarColor`,
  `getHiddenPaymentPercentage`), compartida entre el dashboard y el reporte
  de ventas. El tooltip del BarChart de métodos del dashboard y el del pie
  del reporte muestran transacciones, total con % y, cuando hay métodos
  ocultos, la línea "Oculto: X% del total" (porcentaje calculado con el
  helper compartido).
- Los **KPIs del dashboard** (`/api/dashboard/stats` + `DashboardStats`)
  incluyen el desglose **Ventas de Hoy por Sucursal**: el repo agrega por
  `branchId` las ventas del día completadas (`groupBy` con `_sum.total` y
  `_count`, uniendo el nombre de sucursal con fallback "Sin sucursal",
  ordenado por monto desc) y la UI muestra una tarjeta con monto,
  transacciones y % del total por sucursal más el total general.
- El **dashboard** se alimenta con **React Query** (`hooks/use-dashboard-data.ts`):
  `useDashboardStats`, `useDashboardCharts`, `useDashboardBranches` y
  `useDashboardFinancial` reemplazaron el fetch manual con `useState`/`useEffect`
  de `app/(protected)/dashboard/page.tsx`. Stats y charts tienen
  `refetchInterval` de 60s (KPIs al día sin recargar la página), financial
  tiene debounce de 300ms en los filtros de fechas/sucursal (nunca fetcha un
  estado intermedio del formulario) y las claves viven en `lib/query-keys.ts`
  (`dashboardQueryKeys`). Al crear/editar/cancelar/eliminar una venta se
  invalida el dashboard (`invalidateDashboardQueries`) desde
  `use-sales-management.handleFormSuccess` y la página `/sales/new`, así las
  métricas re-fetchan con datos frescos al instante — incluida la vista
  adaptativa para no-admin, cuya clave `["adaptive-dashboard", ...]` también
  se invalida por prefijo (cualquier combinación de módulos). Tests del helper
  en `lib/query-keys.test.ts` (verifica `isInvalidated` en stats/charts/
  financial/variantes adaptativas y que no toque claves ajenas), además de los
  de `hooks/use-dashboard-data.test.tsx` (polling a los 60s y debounce). El header del dashboard completo tiene un botón **Actualizar**
  que fuerza el refetch de stats, charts, financial y sucursales en paralelo (spinner
  `RefreshCw` animado y botón deshabilitado mientras `isFetching`, sin volver
  a mostrar los skeletons). Junto al botón se muestra el indicador
  **"Última actualización: HH:MM"** (`formatTime`), que se refresca al terminar
  cualquier fetch (carga inicial, polling de 60s o refetch manual). Al terminar
  un **refetch manual** se muestra un toast de confirmación (sonner): si el
  snapshot de datos tomado al hacer click difiere de los datos frescos,
  `toast.success` "Datos actualizados"; si no hubo cambios, `toast.info` "Sin
  cambios". El polling de 60s nunca dispara toasts (solo el botón llena el ref
  de snapshot). Cubierto por `app/(protected)/dashboard/page.test.tsx`
  (9 tests: click → refetch de los cuatro, spinner/disabled, indicador que se
  actualiza tras un refetch, toasts con/sin cambios y sin toast por polling,
  skeletons, sin permisos y vista adaptativa, con mocks de `usePermissions`,
  `use-dashboard-data`, `sonner` y stubs de los widgets). La vista adaptativa para no-admin también migró a React Query
  (`hooks/use-adaptive-dashboard.ts`): `availableModules` se filtra por
  permisos en un `useMemo`, el fetch de `/api/dashboard/adaptive?modules=...`
  corre con `refetchInterval` de 60s (y `enabled: false` cuando no hay
  módulos, devolviendo `{}` sin fetch) y `refreshStats` fuerza un refetch
  (tests en `hooks/use-adaptive-dashboard.test.tsx` con permisos mockeados:
  URL con `%2C`, filtrado, sin módulos, error, polling, refetch manual e
  `isRefreshing`). La vista adaptativa también tiene su botón **Actualizar**
  (arriba a la derecha, spinner `RefreshCw` y disabled mientras `isFetching`,
  expuesto por el hook como `isRefreshing`) — cubierto por
  `adaptive-dashboard.test.tsx` (click → `refreshStats`, estado con spinner,
  indicador "Última actualización" que aparece con módulos cargados, se
  mantiene durante el refetch y se refresca al terminar, y ausente sin
  módulos).
  El botón + indicador viven en el componente compartido
  `components/common/refresh-indicator.tsx` (botón "Actualizar" con spinner
  animado y el label opcional "Última actualización: HH:MM" vía `formatTime`),
  usado por el dashboard completo y la vista adaptativa — esta última ahora
  también muestra el indicador de última actualización (effect local que lo
  refresca al terminar cualquier fetch). Cubierto por
  `components/common/refresh-indicator.test.tsx` (click → `onRefresh`, disabled
  con spinner, indicador solo cuando existe `lastUpdated` y `className`).

## Testing

### Suite unitaria (Vitest)

```bash
bun run test            # corre toda la suite unitaria una vez
bun run test:watch      # modo watch
bun run test:coverage   # con cobertura (umbrales en vitest.config.ts)
```

- Archivos `*.test.ts` / `*.test.tsx` en todo el proyecto (app/api, modules,
  components, hooks, lib).
- Los tests de API mockean `@/lib/auth` y Prisma; no tocan la base de datos.
- El alias `@/` apunta a la raíz del proyecto.
- **Componentes (React Testing Library + jsdom)**: primitivas de `components/ui`
  (`primitives.test.tsx`, `input.test.tsx`), componentes de caja
  (`components/cash/*.test.tsx`): página de caja (`cash-content`), diálogo de
  cierre con conteo físico y conciliación (`cash-close-dialog`), detalles del
  registro (incluida la descarga del PDF), apertura/edición
  (`cash-record-form-dialog`), tarjetas, filtros, stats, paginación y header; y
  componentes de ventas (`components/sales/*.test.tsx`): tabla, filtros,
  estadísticas, diálogo de detalle (incluida la generación de PDF con mocks de
  `jspdf`/`html2canvas`), formulario completo
  (`sale-form-content`/`sale-form-dialog` con mocks de `useAuth`/`apiFetchJson`
  y el flujo de crear una venta con sucursal y producto: scanner de código de
  barras, envío con verificación de caja abierta, errores `NO_OPEN_CASH_RECORD`
  y genéricos, modo edición con PUT, modo vendedor con sucursal asignada), el
  contenedor de página (`sales-content` con viewport desktop/móvil/tablet
  mockeado), diálogos (`sales-dialogs`), cabecera (`sales-header` con alerta de
  caja cerrada), vista móvil (`sales-mobile-view` con DropdownMenu real) y
  paginación (`sales-pagination` con ventanas de páginas); y las secciones del
  formulario (`form-sections/*.test.tsx`, con `useForm` real y el
  `SaleFormProvider`); y dashboard (`components/dashboard/*.test.tsx`):
  `financial-card` (3 variantes, loading, filtros de sucursal/fechas con
  rangos Hoy/7 días/Mes), `dashboard-alerts` (alertas operativas, ventas
  recientes con vistas móvil/desktop, umbrales de stock), `dashboard-stats`,
  `dashboard-charts` y su versión lazy (con mocks de `@/components/reports/lazy-charts`
  y de `next/dynamic`), `adaptive-dashboard` (mock de `useAdaptiveDashboard`:
  error/loading/sin permisos/módulos) y los widgets adaptativos
  (`adaptive/module-widgets`, `adaptive/stat-widget`); y gastos
  (`components/expenses/*.test.tsx`): tabla y vista móvil (highlight de la
  búsqueda, DropdownMenu con ver/editar/eliminar), filtros, stats, paginación,
  header, contenedor (`expenses-content`), diálogos (`expenses-dialogs`),
  detalle (`expense-details-dialog`) y formulario completo
  (`expense-form-dialog` con POST/PUT reales, validación, mensaje de caja
  cerrada y modo vendedor con sucursal asignada); y asistencia
  (`components/attendance/*.test.tsx`): tarjetas móviles y tabla (badges,
  horarios, horas trabajadas, acciones con permisos), stats, filtros
  (estado/fecha/registros/empleado para admin), paginación, detalle
  (`attendance-detail-dialog`), formulario de permisos (`permission-form-dialog`
  con POST/PATCH reales y validación) y los tres diálogos batch con fetch
  mockeado: `check-in-dialog` (filtra usuarios sin registro, estados
  Presente/Atraso/Falta/Permiso, hora individual de tardanza, registro por
  usuario con errores parciales), `check-out-dialog` (filtra quienes tienen
  entrada sin salida, valida la salida, calcula horas trabajadas restando
  almuerzo) y `quick-check-out-dialog` (salida individual con horas
  trabajadas). Los tests de horas fijan `process.env.TZ = "America/La_Paz"`
  para que los cálculos de hora sean deterministas; y retiros
  (`components/withdrawals/*.test.tsx`): tabla desktop y cards móviles (badges
  de estado Completado/Anulado/Pendiente, fallbacks de producto/sucursal/
  entregado por, razón VENTA WEB con receptor oculto, acciones
  ver/editar/anular con permisos), filtros (búsqueda, usuario/sucursal/
  registros, rango de fechas con calendario real y limpieza con X),
  cabecera y el formulario (`withdrawal-form-dialog` con `useProductSearch`
  mockeado y POST real): selección de sucursal + receptor + producto del
  catálogo con stock, aviso de stock insuficiente, agregar/quitar ítems,
  reinicio de productos al cambiar de sucursal, modo edición con notas
  limpiadas de marcadores internos y envío que cierra solo si `onSubmit`
  devuelve true. Y la base de la UI (`components/ui/*.test.tsx`): wrappers de
  Radix (avatar, checkbox, radio-group, tabs, toggle/toggle-group,
  scroll-area, slider, progress), diálogos (alert-dialog, confirm-dialog con
  confirmación y cancelación, layout-config con el select de configuración
  guardando vía `saveModuleLayout`), notificaciones (toast/toaster con
  timeouts reales), primitivas (field/item/input-group, button-group,
  pagination, virtual-table, simple-filters, skeleton-loading,
  product-image, responsive-layout, modal-safe-popover con portal a body) y
  la política de `unmount` de Radix. Y los reportes (`components/reports/*.test.tsx`):
  los 5 tabs (ventas, inventario, analítica, financiero, ventas web) con fetch
  real mockeado y debounce de 300ms (`waitFor` con timers reales), KPIs y
  chart stubs que ejecutan las render-props de `Tooltip`/`Pie` para cubrir el
  código real de los tooltips, presets y selectores de trimestre/bimestre de
  `report-filters`, comparación de meses con re-fetch (`compare=true`),
  exportación a PDF (`exportSalesReportPDF`/`exportInventoryReportPDF`) y a
  Excel (exceljs + file-saver mockeados) con sus toasts de éxito/error, y el
  re-export puro de `lazy-charts` (`test/reports-charts-mock.tsx` es el mock
  compartido de recharts, en `test/` fuera de cobertura). `test/setup.ts`
  incluye polyfills de jsdom necesarios para Radix UI (ResizeObserver,
  scrollIntoView, pointer capture).
- **Patrones anti-flakiness**: ver [`test/anti-flakiness.md`](test/anti-flakiness.md)
  — la guía de patrones aprendidos escribiendo estos tests (`waitFor` con query
  fresca, `fireEvent.change` para inputs controlados, `process.env.TZ` fija,
  portales de Radix, selectores lucide y medición de cobertura).
- **Hooks de negocio (`renderHook` + mocks de `apiFetchJson`)**: `use-product-search`
  (debounce con fake timers, parámetros de la URL, abort de peticiones en
  vuelo), `use-sales-data` (carga de ventas/sucursales, filtros, delete/cancel
  con invalidation de react-query) y `use-cash-management` (paginación,
  estadísticas, filtros que reinician la página, handlers de diálogos,
  confirmDelete/handleFormSuccess). El helper de `QueryClient` vive en
  `test/hooks-test-utils.tsx` (excluido de cobertura).

### Cobertura

```bash
bun run test:coverage   # genera reporte (text/json/html) y aplica umbrales
bun run test:coverage:components   # cobertura SOLO de components/ (UI), con umbrales propios
```

- **Provider: `istanbul`** (no `v8`), con `all: true`. Razón: el provider `v8`
  reporta los archivos que nunca se importan como *"1 función, 1 rama,
  cubiertos"* (el wrapper del módulo), lo que infla `functions`/`branches`.
  Ejemplo real: `components/attendance/attendance-cards.tsx` (134 statements,
  0 ejecutados) reportaba `funcs 1/1, br 1/1` con v8; con istanbul reporta
  `funcs 0/6, br 0/35`. Istanbul instrumenta el código y cuenta las 4 métricas
  de forma consistente para todos los archivos incluidos (los no importados
  aparecen con 0% en las 4).
- `include`/`exclude` y umbrales globales viven en `vitest.config.ts`
  (`lines >= 60`, `functions >= 50`, `branches >= 40`, `statements >= 60`).
- **`test:coverage:components`** (`vitest.components.config.ts`): corre solo los
  tests de `components/**` (~86 archivos, rápido) y mide únicamente la
  cobertura de la UI con **umbrales propios**, sin el resto del proyecto. Es la
  métrica de progreso de la UI: baseline actual ~27% líneas / ~26.8%
  statements / ~28.9% funciones / ~23.9% ramas (agosto 2026, subió desde
  ~10% con los tests de dashboard/sales/cash, ~13.7% con expenses, ~14.9%
  con attendance, ~18.3% con withdrawals, ~19.9% con ui y ~22.4% antes de
  reports), con umbrales fijados justo por debajo para que sirva de
  guardarraíl contra regresiones — **subirlos a medida que crezca la
  cobertura** (hoy: global lines 26, statements 25.5, functions 28, branches
  23). Además hay **umbrales por área** (claves glob en `thresholds`,
  soportadas por vitest 3.x) que fijan los submódulos ya cubiertos:
  `components/cash/**` (80/78/80/70), `components/sales/**` (76/75/80/66),
  `components/dashboard/**` (92/91/86/88), `components/expenses/**`
  (92/92/92/78), `components/attendance/**` (86/85/85/80),
  `components/withdrawals/**` (89/88/84/85), `components/ui/**` (86/86/84/82)
  y `components/reports/**` (88/82/85/80) — reales con `all: true` en agosto
  2026: cash 83% líneas / 74% ramas, sales 79% / 70%, dashboard 95% / 93%,
  expenses 97% / 83%, attendance 91% / 87%, withdrawals 94% / 90%, ui 90% /
  86%, reports 93% / 86%. Así una regresión en un área ya testeada hace
  fallar el script aunque el global (~27%, diluido por los módulos en 0%) no
  se mueva.
  Nota: no usa `mergeConfig` porque vite concatena los arrays de `include`; el
  config reemplaza `include`/`thresholds` explícitamente sobre el base.
- Estado actual (agosto 2026): la suite **no cumple los umbrales** — global
  ~12% lines / 12% statements / 9% functions / 7% branches. La cobertura se
  concentra en la capa de dominio/repositorios de `modules/sales` (61%),
  `modules/withdrawals` (61%) y `modules/stock-transfers` (59%); `app/api`
  está en 27%. En `components/` (que partió de 0%): `components/dashboard`
  **95%** (líneas; antes 0%), `components/expenses` **97%** (antes 0%),
  `components/attendance` **91%** (antes 0%), `components/withdrawals`
  **94%** (antes 0%), `components/cash` 82%, `components/sales` **79%**
  (antes 57%), `components/ui` **90%** (antes 26%), `components/reports`
  **93%** (antes 6%). En `hooks/` (que estaba en 0%):
  `use-cash-management`
  100%, `use-product-search` 100% y `use-sales-data` 100% en líneas. Varios
  módulos siguen en 0%.

### Tests de integración (PostgreSQL real)

Los tests de integración corren contra una **base de datos PostgreSQL aislada**
(`somme_test`) que se recrea automáticamente antes de cada ejecución:

```bash
bun run test:integration
```

Cómo funcionan:

1. **`test/integration-global-setup.ts`** (globalSetup de Vitest):
   - Lee `DATABASE_URL` de `.env` y deriva la URL de test reemplazando solo el
     nombre de la base por `somme_test` (mismo servidor/credenciales; la base de
     desarrollo nunca se toca).
   - Recrea `somme_test` (`DROP DATABASE ... WITH (FORCE)` + `CREATE DATABASE`)
     conectándose a la base de mantenimiento `postgres`.
   - Aplica las migraciones de Prisma (`prisma migrate deploy`).
2. **`vitest.integration.config.ts`**: suite separada (`environment: "node"`,
   `fileParallelism: false`, `hookTimeout` amplio) que solo incluye archivos
   `*.integration.test.ts`.
3. **Convención de nombres**: los archivos `*.integration.test.ts` se ejecutan
   únicamente con `bun run test:integration`; la suite unitaria (`bun run test`) los
   excluye (`**/*.integration.test.ts` en `vitest.config.ts`).

Ejemplos actuales:

- `modules/sales/infrastructure/prisma/prisma-create-sale-repository.integration.test.ts`
  (flujo crítico de venta contra la DB real: creación de venta + ítems,
  descuento de stock, registro de ingreso en caja, **pagos divididos por
  método**, rechazo sin caja abierta y conversión de cotización con instalación).
- `modules/reports/infrastructure/prisma/prisma-reports-sales-query-repository.integration.test.ts`
  (reporte de ventas: **venta con pago dividido repartida entre sus métodos**
  en `salesByPaymentMethod` sin bucket "mixto", `payments` expuestos en el
  listado, filtrado de ventas canceladas y **desglose por sucursal** con
  ventas en dos sucursales: `salesByBranch` con monto + transacciones
  ordenado por monto desc, nombre de sucursal en cada fila del listado y
  filtrado por sucursal específica sin desglose).
- `modules/cash/application/use-cases/register-sale-income.integration.test.ts`
  (registro de ingreso en caja por método con pagos divididos).
- `modules/reports/infrastructure/prisma/prisma-dashboard-charts-query-repository.integration.test.ts`
  (charts del dashboard: conteo y montos por método repartidos por
  `Sale.payments` sin bucket "mixto", y agrupación por día).
- `modules/reports/infrastructure/prisma/prisma-dashboard-stats-query-repository.integration.test.ts`
  (KPIs del dashboard: **desglose de ventas de hoy por sucursal** con ventas
  en dos sucursales — monto, transacciones y nombres, ordenado por monto
  desc, excluyendo canceladas y ventas de ayer; y caso sin ventas hoy).
  `getNormalizedInventoryEntries` acepta un cliente Prisma inyectado
  (`inventory-metrics.ts`) para que este test apunte a la base aislada y no
  toque la base de desarrollo.

> Nota: `modules/cash/application/use-cases/register-sale-income.integration.test.ts`
> es un test preexistente de forma (usa mocks) que también corre en esta suite
> por su nombre, pero no necesita la base de datos.

Requisitos: PostgreSQL local accesible desde `DATABASE_URL` en `.env`.

### E2E (Playwright)

```bash
bun run test:e2e            # toda la suite (requiere dev server en :5000)
bun run test:e2e:critical   # auth crítica (acceso no autenticado + bloqueo por intentos)
bun run test:e2e:business   # flujos críticos de negocio: login, venta, cierre de caja
bun run test:e2e:purchases  # recepción de compras: parcial, completa y secuencial
bun run test:e2e:cash       # ciclo completo de caja: abrir → vender → cerrar → conciliación
bun run test:e2e:refund     # anulación de ventas (stock restaurado) y eliminación de compras
bun run test:e2e:mixed-payments  # pagos mixtos: splits 50/50, 70/30, triple y vuelto
bun run test:e2e:pie        # pie del reporte de ventas: método oculto atenuado
```

Configuración en `playwright.config.ts` (levanta `bun run dev` automáticamente;
los specs viven en `tests/`).

`tests/critical-business.e2e.spec.ts` cubre, vía UI y con verificación de
persistencia por API:

- **Login exitoso**: credenciales válidas redirigen al dashboard y la sesión
  queda activa.
- **Venta completa**: seleccionar sucursal, agregar producto del catálogo,
  cliente manual, confirmar la venta, y verificar venta + ítems, descuento de
  stock y registro de ingreso en caja.
- **Cierre de caja**: filtrar por sucursal, abrir el diálogo de cierre, contar
  el efectivo y verificar que la caja queda `closed` con su saldo.

`tests/reports-pie-dimmed.e2e.spec.ts` (`bun run test:e2e:pie`) siembra dos
ventas de hoy (efectivo Bs 100 + QR Bs 50) y verifica en el navegador que al
ocultar QR desde la leyenda del pie, el **segmento SVG queda atenuado en gris**
(`path[fill="#d1d5db"]`) mientras Efectivo conserva su color, la fila de la
leyenda pasa a `opacity-40`, y "Mostrar todos" restaura el color.

`tests/global-setup.ts` (globalSetup de Playwright) y `tests/e2e-fixtures.ts`
siembran y limpian los datos de los tests en la base de desarrollo. Todos los
fixtures usan marcadores únicos (`Sucursal E2E`, `e2e.vendedor@test.local`,
`E2E-PROD-001`, etc.), así que el cleanup nunca borra datos reales. El rol
`admin` se reutiliza (find-or-create) si ya existe. Requisitos: PostgreSQL
local accesible desde `DATABASE_URL` en `.env`.

## Scripts útiles

```bash
bun install --frozen-lockfile
bun run dev             # dev server (puerto 5000)
bun run build           # build de producción
bun run type-check      # tsc --noEmit
bun run lint            # eslint
bun run db:migrate      # prisma migrate dev
bun run db:studio       # prisma studio
```

### Reportes programados

Las ejecuciones generan un archivo Excel que se conserva en el historial de
reportes y puede descargarse desde **Reportes → Reportes generados**. Si la
programación tiene un correo de entrega, el archivo también se envía mediante
Resend; configura `RESEND_API_KEY` y un `REPORTS_FROM_EMAIL` verificado. Sin
esas variables el archivo se genera igualmente, pero el historial marcará que
no se pudo enviar el correo.

Configura un cron externo para llamar cada pocos minutos a
`GET /api/cron/scheduled-reports` con `Authorization: Bearer <CRON_SECRET>`.
El endpoint procesa como máximo 25 programaciones vencidas por llamada; cada
programación guarda su última ejecución y el estado de entrega. Una ejecución
diaria cubre el día anterior, la semanal los siete días anteriores y la mensual
el mes calendario anterior.
