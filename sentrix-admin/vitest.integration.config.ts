import { defineConfig } from "vitest/config"
import { resolve } from "path"

/**
 * Suite de integración: corre contra una base PostgreSQL real (`somme_test`),
 * recreada y migrada por `test/integration-global-setup.ts`.
 *
 * Solo incluye archivos `*.integration.test.ts`; la suite unitaria
 * (`bun run test`) los excluye para no depender de la base de datos.
 */
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    globalSetup: ["./test/integration-global-setup.ts"],
    include: ["**/*.integration.test.ts"],
    // Los tests comparten una única base; se ejecutan en serie.
    fileParallelism: false,
    hookTimeout: 300_000,
    testTimeout: 30_000,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./"),
    },
  },
})
