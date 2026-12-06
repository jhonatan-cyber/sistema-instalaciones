# Patrones anti-flakiness en los tests de UI

Guía de patrones aprendidos escribiendo los tests de `components/**` (React
Testing Library + jsdom + Radix UI). El objetivo: tests deterministas que pasen
en cualquier máquina y en cualquier corrida. Cada patrón documenta el
**anti-patrón** que causaba fallos intermitentes, el porqué, y el patrón que se
usa hoy en la suite.

> Convención actual: **no debe quedar ningún `expect(await screen.findByX(...))`
> en `components/`**. Se aplicó el patrón `waitFor` en sales, cash, dashboard y
> expenses; los archivos nuevos deben seguir el patrón desde el inicio.

---

## 1. Aserciones async: `waitFor` con query fresca

**Anti-patrón (flaky):**

```tsx
expect(await screen.findByText("Cámara HD")).toBeInTheDocument();
```

**Por qué falla intermitentemente:** `findBy*` resuelve en el momento en que el
nodo **aparece por primera vez** y devuelve esa referencia. Pero un render async
posterior (un fetch que resuelve, un reset de react-hook-form, una transición de
Radix) puede **desmontar y reemplazar** ese nodo. La referencia queda *stale*
(desconectada del DOM) y `toBeInTheDocument()`/`toHaveValue()` falla de forma
intermitente según el timing de los mocks.

**Patrón:**

```tsx
await waitFor(() => expect(screen.getByText("Cámara HD")).toBeInTheDocument());
```

`waitFor` re-consulta el DOM en cada intervalo, así que siempre opera sobre el
nodo **actual**.

**Excepción válida:** `findBy*` usado como *interacción* — resolver y hacer
click en el mismo tick sobre nodos estables de portales:

```tsx
await user.click(await screen.findByRole("option", { name: "Ana Gómez" }));
```

Esto resuelve y hace click sobre el nodo recién montado; no es una aserción con
referencia stale.

**Aplicado en:** `sale-form-dialog`, `sale-form-content`, `sales-mobile-view`,
`form-sections/BranchSection`, `form-sections/ClientSection`, `expense-form-dialog`,
`cash-record-form-dialog`, `cash-record-details-dialog`, `cash-close-dialog`.

---

## 2. Inputs controlados: `fireEvent.change` con el valor completo

**Anti-patrón:**

```tsx
await user.type(input, "Pago de Internet");
```

**Por qué falla:** dos causas distintas:

1. **Input controlado** cuyo prop `value` nunca cambia (p.ej. `search` en
   `ExpensesFilters`): `user.type` dispara `onChange` por tecla, pero el
   componente re-renderiza con el valor original → el texto se descarta o se
   reinicia.
2. **`userEvent` en jsdom capitaliza tras espacio** (`autocapitalize` de
   jsdom): `"Llegó tarde"` se escribe como `"Llegó Tarde"` en inputs/textarea.

**Patrón:** disparar el evento completo de una vez:

```tsx
fireEvent.change(input, { target: { value: "Pago de Internet" } });
```

En React Testing Library `user.type` es la herramienta preferida para inputs
*no controlados*; para controlados (o cuando el valor final importa exacto)
usar `fireEvent.change` con el valor completo. Si hace falta validar la
escritura por tecla, probar el componente en aislamiento con un estado que sí
actualice el `value`.

**Aplicado en:** `expenses-filters`, `check-in-dialog`, `check-out-dialog`.

---

## 3. Zona horaria fija para tests de horas

**Problema:** `new Date("2026-08-05")` se parsea como **medianoche UTC**, y
date-fns formatea en hora local → la fecha puede mostrar el día anterior
("04/08/2026"). Las horas `"18:00:00"` se interpretan en la TZ del runner, que
varía por máquina.

**Patrón:** fijar la TZ al tope del archivo, **antes de cualquier import**:

```tsx
process.env.TZ = "America/La_Paz";
```

Node respeta `process.env.TZ` para `new Date()`/date-fns en el mismo proceso.
Los tests de asistencia (horarios, horas trabajadas, tardanzas) lo fijan para
ser deterministas en cualquier runner. Para fechas "de calendario" usar
constructores locales (`new Date(2026, 7, 5)`) en vez de strings ISO.

**Aplicado en:** `check-in-dialog`, `check-out-dialog`, `quick-check-out-dialog`.

---

## 4. Portales de Radix: el contenido vive en `document.body`

**Problema:** `DialogContent`, `PopoverContent`, `SelectContent` y compañía se
montan en un **portal** (`document.body`), no dentro del `container` que
devuelve `render()`. `container.querySelector(...)` devuelve `null` y
`within(container)` no encuentra nada.

**Patrón:** usar `screen.*` / `document.querySelector` para el contenido de
diálogos y popovers:

```tsx
const { container } = render(<Dialog open>...</Dialog>);
expect(screen.getByText("Título")).toBeInTheDocument(); // vive en body
expect(container.querySelector("[data-slot=...]")).toBeNull(); // no está en container
```

**Relacionado:** los componentes `Content` de Radix **solo se montan cuando el
elemento está abierto**. `ModalSafePopoverContent` no renderiza su contenido
hasta que el popover se abre (el estado `mounted` solo decide si el portal
existe). Para probar el contenido: primero abrir con el trigger, después
asertar.

---

## 5. Comportamientos de Radix que rompen suposiciones

| Comportamiento | Consecuencia en tests | Solución |
|---|---|---|
| `ScrollArea` solo monta el **Thumb** si hay overflow real | jsdom nunca reporta overflow → `[data-slot="scroll-area-thumb"]` es `null` | no asertar el thumb; asertar viewport + scrollbar |
| `RadioGroupItem` no tiene nombre accesible | `getByRole("radio", { name: "" })` matchea **varios** | `getAllByRole("radio")` con índice |
| Items de `Select` duplicados | el texto aparece 2× (trigger + option nativo oculto de Radix) | `getAllByText` con conteo |
| Triggers de `Select` no heredan el nombre del `<label>` | `getByLabelText` no funciona | `getAllByRole("combobox")[n]` por índice |
| Labels de `SelectItem` se capitalizan **sin espacios** | `"mobileFirst"` → `"MobileFirst"`, no `"Mobile First"` | usar el label exacto del render |

---

## 6. Selectores de iconos lucide

Los tests a veces localizan iconos por su clase CSS. El nombre de la clase es
el **kebab-case del componente exportado real**, no del import:

- `Edit` es un **alias** de `SquarePen` → clase `lucide-square-pen`, **no**
  `lucide-edit`.
- `Trash2` → `lucide-trash2` (el kebab-case no separa dígitos).

**Regla:** antes de asumir un selector, verificar el export real en el paquete
instalado (`node_modules/.pnpm/lucide-*`), no adivinar. La función de kebab-case
vive en el propio paquete y `Edit`/`Trash2` fueron los casos que rompieron
suposiciones.

---

## 7. Textos duplicados por layout responsive

Varios contenidos (`expenses-content`, `withdrawals-table`, stats) renderizan la
**tabla desktop y los cards móviles a la vez**, ocultos por CSS, no por
condición. `getByText` falla con "multiple elements".

**Patrón:** `getAllByText` con conteo esperado:

```tsx
expect(screen.getAllByText("No registrado")).toHaveLength(2);
```

Igual con valores repetidos en stats (p.ej. `"0"` en 6 tarjetas → `getAllByText("0")`).

---

## 8. react-day-picker v9

El selector `data-day` está tanto en el `<td>` como en el `<button>` interno
del día; los días de otros meses tienen `data-outside` en el `td`.

**Patrón:**

```tsx
// click al <button> del mes actual (userEvent/fireEvent sobre el td no dispara onSelect)
const day = container.querySelector('button[data-day="2026-08-05"]');
fireEvent.click(day!);
```

No usar `user.click` sobre el `td`.

---

## 9. Debounce con fetch: timers reales + `waitFor` (no fake timers + userEvent)

Los tabs de reports hacen `setTimeout(fetch, 300)` (debounce). **No** usar
`vi.useFakeTimers()` + `userEvent` en el mismo test: `user.click` cuelga con
timers fake (timeouts de 5s por test).

**Patrón:** timers reales y `waitFor` (el debounce de 300ms cabe en el timeout
por defecto de 1s):

```tsx
await waitFor(() =>
  expect(apiFetchJson).toHaveBeenCalledWith(expect.stringContaining("branchId=2"))
);
await waitFor(() => expect(screen.getByText("Listado de Ventas")).toBeInTheDocument());
```

Si el fetch es inmediato (sin debounce) sí se puede usar fake timers con
`await act(async () => { vi.advanceTimersByTime(...) })` (patrón de
`use-product-search`), pero sin interacciones de userEvent en el medio.

## 10. Mock compartido de recharts (render-props incluidas)

Los tabs de reports importan charts desde dos paths:
`@/components/charts/lazy-charts` (variantes `Lazy*`) y
`@/components/reports/lazy-charts` (nombres planos). Un solo mock cubre ambos:

```tsx
vi.mock("@/components/reports/lazy-charts", () => import("../../test/reports-charts-mock"));
vi.mock("@/components/charts/lazy-charts", () => import("../../test/reports-charts-mock"));
```

El stub (en `test/`, fuera de cobertura) no es un div vacío: `Tooltip` ejecuta
su prop `content` con `{ active: true, payload: [...] }` y `Pie` ejecuta su
`label` por ítem, para que las funciones de tooltip/label — código real del
componente — queden cubiertas. El archivo real `lazy-charts.ts` (re-export
puro de recharts) se cubre con un test que importa y verifica sus exports.

Ojo al escribir el stub: `export const Tooltip = Tooltip;` es una colisión de
nombres (esbuild falla en transform) — nombrar las funciones internas
`TooltipStub`/`PieStub`/`CellStub`.

## 11. Medir cobertura con el reporte oficial, no con un cálculo propio

**Trampa:** al sumar cobertura "a mano" desde `coverage-final.json`, sumar todo
el rango `start–end` de cada statement **sobrecuenta** líneas: istanbul solo
cuenta `start.line` de cada statement. En `components/ui` dio 94.5% "manual"
contra 89.6% oficiales.

**Regla:** usar el reporte del propio script:
- `pnpm test:coverage:components` imprime el reporte con los reales (la tabla
  "All files" es la fuente de verdad).
- Para leer los valores exactos de un área: bajar temporalmente su umbral,
  correr el script y leer los errores `ERROR: Coverage for X (a.b%) does not
  meet ...`, o leer el reporte generado.
- Los umbrales se fijan **justo por debajo** del baseline y se suben al crecer
  la cobertura (ver `vitest.components.config.ts`).

---

## Checklist para un test nuevo de componente

- [ ] Toda aserción async usa `waitFor(() => expect(screen.getByX(...)))` — sin
      `expect(await screen.findByX(...))`.
- [ ] Inputs controlados con `fireEvent.change` y valor completo.
- [ ] Tests con horas/fechas fijan `process.env.TZ` o usan constructores locales.
- [ ] Contenido de diálogos/popovers consultado con `screen.*` (portales a body)
      y solo después de abrir el elemento.
- [ ] Si hay duplicados (desktop+móvil, selects, stats), `getAllByText` con conteo.
- [ ] Selectores de iconos verificados contra el paquete lucide instalado.
- [ ] `pnpm vitest --run components/<area>` pasa **2 veces seguidas** (la
      primera puede enmascarar flakiness por warm-up).
