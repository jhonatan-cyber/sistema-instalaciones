import { configDefaults, defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test/setup.ts"],
    projects: [
      {
        extends: true,
        test: {
          name: "browser",
          environment: "jsdom",
          include: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
          exclude: [
            ...configDefaults.exclude,
            "lib/__tests__/create-quote-request-store-root.test.ts",
          ],
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: ["lib/__tests__/create-quote-request-store-root.test.ts"],
          setupFiles: [],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],

      thresholds: {
        lines: 25,
        functions: 24,
        branches: 20,
        statements: 24,
      },
      include: [
        "lib/**/*.{ts,tsx}",
        "components/**/*.{ts,tsx}",
        "hooks/**/*.{ts,tsx}",
        "app/**/*.{ts,tsx}",
      ],
      exclude: [
        "node_modules/**",
        "test/**",
        "**/*.test.*",
        "**/*.spec.*",
        "components/ui/**",
      ],
    },
  },
  resolve: {
    preserveSymlinks: true,
    alias: {
      "@": path.resolve(__dirname, "."),

      "server-only": path.resolve(__dirname, "test/server-only.ts"),
    },
  },
});
