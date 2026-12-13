import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const appDirectory = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(appDirectory, "..");
const sharedUiAliases = {
  "@sentrix/ui": "../packages/ui/src/index.ts",
  "@sentrix/ui/card": "../packages/ui/src/card.tsx",
  "@sentrix/ui/checkbox": "../packages/ui/src/checkbox.tsx",
  "@sentrix/ui/label": "../packages/ui/src/label.tsx",
  "@sentrix/ui/skeleton": "../packages/ui/src/skeleton.tsx",
  "@sentrix/ui/toast": "../packages/ui/src/toast.tsx",
  "@sentrix/ui/tooltip": "../packages/ui/src/tooltip.tsx",
  "@sentrix/ui/utils": "../packages/ui/src/utils.ts",
  react: "./node_modules/react",
  "react/jsx-runtime": "./node_modules/react/jsx-runtime.js",
  "react/jsx-dev-runtime": "./node_modules/react/jsx-dev-runtime.js",
  "@radix-ui/react-checkbox": "./node_modules/@radix-ui/react-checkbox",
  "@radix-ui/react-label": "./node_modules/@radix-ui/react-label",
  "@radix-ui/react-toast": "./node_modules/@radix-ui/react-toast",
  "@radix-ui/react-tooltip": "./node_modules/@radix-ui/react-tooltip",
  "class-variance-authority": "./node_modules/class-variance-authority",
  clsx: "./node_modules/clsx",
  "lucide-react": "./node_modules/lucide-react",
  "tailwind-merge": "./node_modules/tailwind-merge",
};

const nextConfig: NextConfig = {
  outputFileTracingRoot: monorepoRoot,
  experimental: {
    goRoutes: true,
  },
  turbopack: {
    root: monorepoRoot,
    resolveAlias: sharedUiAliases,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  allowedDevOrigins: ["**"],
  compress: true,
};

export default nextConfig;
