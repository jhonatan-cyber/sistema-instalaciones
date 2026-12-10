import { defineConfig } from "vitest/config"
import { resolve } from "path"








export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    globalSetup: ["./test/integration-global-setup.ts"],
    include: ["**/*.integration.test.ts"],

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
