import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {


    settings: { react: { version: "19.2" } },
  },
  {


    files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "scripts/**/*.js"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {



    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  {

    ignores: ["node_modules/**", ".next/**", "coverage/**", "public/sw.js", "public/workbox-*.js"],
  },
]

export default eslintConfig
