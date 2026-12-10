import { defineConfig, defaultExclude } from "vitest/config"
import { resolve } from "path"

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    // Los tests de UI con userEvent pueden superar el valor por defecto de
    // 5 s cuando GitHub Actions ejecuta toda la suite en paralelo.
    testTimeout: 10_000,
    exclude: [...defaultExclude, "tests/**", "**/*.integration.test.ts"],
    coverage: {
      // Istanbul (no v8): con `all: true`, el provider v8 reporta los archivos
      // nunca importados como "1 función / 1 rama, cubiertos" (el wrapper del
      // módulo), inflando functions/branches. Istanbul instrumenta el código y
      // cuenta las 4 métricas de forma consistente para TODOS los archivos
      // incluidos (los no importados aparecen con 0%).
      provider: "istanbul",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "test/",
        "tests/",
        "**/*.d.ts",
        "**/*.config.*",
        "coverage/",
      ],
      all: true,
      include: [
        "app/**/*.{js,ts,jsx,tsx}",
        "components/**/*.{js,ts,jsx,tsx}",
        "hooks/**/*.{js,ts,jsx,tsx}",
        "lib/**/*.{js,ts,jsx,tsx}",
        "modules/**/*.{ts,tsx}",
        "types/**/*.{js,ts,jsx,tsx}",
      ],
      thresholds: {
        lines: 60,
        functions: 50,
        branches: 40,
        statements: 60,
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./"),
    },
  },
})
