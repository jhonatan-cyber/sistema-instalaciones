import { defineConfig } from "vitest/config"
import type { CoverageIstanbulOptions } from "vitest"
import baseConfig from "./vitest.config"
























export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,


    include: ["components/**/*.test.{ts,tsx}"],
    coverage: {
      ...(baseConfig.test!.coverage as CoverageIstanbulOptions),
      include: ["components/**/*.{js,ts,jsx,tsx}"],
      thresholds: {

        lines: 26,
        statements: 25.5,
        functions: 28,
        branches: 23,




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
