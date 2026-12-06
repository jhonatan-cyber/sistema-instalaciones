import { defineConfig } from "vitest/config"
import type { CoverageIstanbulOptions } from "vitest"
import baseConfig from "./vitest.config"

// Configuración de cobertura SOLO para components/ (UI).
// Propósito: monitorear el progreso de cobertura de la UI sin medir el resto
// del proyecto (app/, modules/, hooks/, lib/), que tiene su propio umbral
// global en vitest.config.ts.
//
// No usamos mergeConfig() porque concatena los arrays de `include` (quedaría
// la include global + la de components). Aquí reemplazamos include/umbrales
// por completo.
//
// Umbrales: fijados justo por debajo del baseline actual de components/
// (~27% líneas, ~26.8% statements, ~28.9% funciones, ~23.9% ramas, agosto
// 2026 — subió desde ~10% con dashboard/sales/cash, ~13.7% con expenses,
// ~14.9% con attendance, ~18.3% con withdrawals, ~19.9% con ui y ~22.4%
// antes de reports) para que la suite pase hoy y sirva de guardarraíl contra
// regresiones. A medida que se agreguen tests de UI, subir estos valores.
//
// Además del umbral global, hay umbrales POR ÁREA (claves glob en
// `thresholds`, soportadas por vitest 3.x): fijan la cobertura de los
// submódulos ya cubiertos para que una regresión en ellos haga fallar el
// script aunque el global (~27%) no se mueva (está diluido por los módulos
// que siguen en 0%). Medidos en agosto 2026: cash 83% líneas, sales 79%,
// dashboard 95%, expenses 97%, attendance 91%, withdrawals 94%, ui 90%,
// reports 93%. Si un área sube, subir su umbral aquí.
export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    // Correr solo los tests de components (rápido; la cobertura de la UI la
    // ejercitan exclusivamente los tests de componentes).
    include: ["components/**/*.test.{ts,tsx}"],
    coverage: {
      ...(baseConfig.test!.coverage as CoverageIstanbulOptions),
      include: ["components/**/*.{js,ts,jsx,tsx}"],
      thresholds: {
        // Global: todo components/ (diluido por los módulos en 0%)
        lines: 26,
        statements: 25.5,
        functions: 28,
        branches: 23,
        // Por área: los submódulos ya cubiertos quedan fijados (reales con
        // `all: true` en agosto 2026: cash 83% líneas / 74% ramas, sales 79% /
        // 70%, dashboard 95% / 93%, expenses 97% / 83%, attendance 91% / 87%,
        // withdrawals 94% / 90%, ui 90% / 86%, reports 93% / 86%)
        "components/cash/**": { lines: 80, statements: 78, functions: 80, branches: 70 },
        "components/sales/**": { lines: 76, statements: 75, functions: 80, branches: 66 },
        "components/dashboard/**": { lines: 92, statements: 91, functions: 86, branches: 88 },
        "components/expenses/**": { lines: 92, statements: 92, functions: 92, branches: 78 },
        "components/attendance/**": { lines: 86, statements: 85, functions: 85, branches: 80 },
        "components/withdrawals/**": { lines: 89, statements: 88, functions: 84, branches: 85 },
        "components/ui/**": { lines: 86, statements: 86, functions: 84, branches: 82 },
        "components/reports/**": { lines: 88, statements: 82, functions: 85, branches: 80 },
      },
    },
  },
})
