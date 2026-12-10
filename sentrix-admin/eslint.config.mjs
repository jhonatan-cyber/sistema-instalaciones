import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

export default tseslint.config(
  {
    ignores: [".next/**", "node_modules/**", "dist/**", "build/**", "*.sql", "scratch/**", "scripts/**", "public/swe-worker-*.js", "public/clear-sw-cache.js", "public/sw.js"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
      "@next/next": nextPlugin,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...nextPlugin.configs.recommended.rules,
      "no-console": "warn",
      "no-empty": ["error", { "allowEmptyCatch": true }],
      "prefer-const": "error",
      "no-var": "error",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "react-hooks/exhaustive-deps": "off",
      "@next/next/no-img-element": "off",
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  {
    files: ["lib/server/logger.ts"],
    rules: {
      "no-console": "off",
    },
  },
  {
    files: ["modules/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message: "Domain no debe depender de Prisma directo.",
            },
            {
              name: "@prisma/client",
              message: "Domain no debe depender de tipos o cliente de Prisma.",
            },
            {
              name: "react",
              message: "Domain no debe depender de React.",
            },
          ],
          patterns: [
            {
              group: ["next", "next/*", "react/*"],
              message: "Domain no debe depender del framework.",
            },
            {
              group: ["@/modules/*/infrastructure/*", "@/modules/*/interface/*"],
              message: "Domain solo puede depender de dominio puro.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["modules/*/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message: "Application no debe depender de Prisma directo.",
            },
            {
              name: "@prisma/client",
              message: "Application no debe depender de tipos o cliente de Prisma.",
            },
            {
              name: "react",
              message: "Application no debe depender de React.",
            },
          ],
          patterns: [
            {
              group: ["next", "next/*", "react/*"],
              message: "Application no debe depender del framework.",
            },
            {
              group: ["@/modules/*/infrastructure/*", "@/modules/*/interface/*"],
              message: "Application no debe depender de capas externas.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["modules/*/interface/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message: "Interface del modulo no debe depender de la instancia global de Prisma.",
            },
            {
              name: "@prisma/client",
              message: "Interface del modulo no debe importar Prisma directo; usa tipos inferidos desde infraestructura.",
            },
          ],
        },
      ],
    },
  }
);
