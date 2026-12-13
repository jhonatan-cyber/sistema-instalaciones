import { defineConfig, defaultExclude } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],

    testTimeout: 10_000,
    exclude: [...defaultExclude, "tests/**", "**/*.integration.test.ts"],
    coverage: {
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
    preserveSymlinks: true,
    alias: {
      "@": resolve(__dirname, "./"),
    },
  },
});
