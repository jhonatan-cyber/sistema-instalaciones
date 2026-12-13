import { networkInterfaces } from "os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withSerwist } from "@serwist/turbopack";

const localDevOrigins = Object.values(networkInterfaces())
  .flat()
  .filter(
    (network) => network && network.family === "IPv4" && !network.internal,
  )
  .map((network) => network.address);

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

const useOptimizedImages = true;

let nextConfig = {
  turbopack: { root: monorepoRoot, resolveAlias: sharedUiAliases },
  experimental: {
    goRoutes: true,
  },
  outputFileTracingRoot: monorepoRoot,
  allowedDevOrigins: localDevOrigins,
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  images: {
    unoptimized: !useOptimizedImages,

    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "**.sommetechnology.com" },
      { protocol: "https", hostname: "sommetechnology.com" },
      { protocol: "https", hostname: "**.sommetechnology.com" },
    ],
    formats: useOptimizedImages ? ["image/avif", "image/webp"] : undefined,
  },
};

export default withSerwist(nextConfig);
