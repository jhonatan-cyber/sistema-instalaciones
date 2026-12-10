











const fs = require("fs")
const path = require("path")

const ROOT = path.resolve(__dirname, "..")





const FORBIDDEN_MODULES = ["server-store-proxy", "server-store-api", "server/rate-limit", "lib/server/"]





const CLIENT_DIRS = ["components", "app", "hooks", "lib"]









const IMPORT_RE =
  /(?:import\s+(?:[\w$*{}, \n]+?\s+from\s+)?["']([^"']+)["'])|(?:export\s+(?:[\w$*{}, \n]+?\s+from\s+)?["']([^"']+)["'])|(?:import\(\s*["']([^"']+)["']\s*\))/g

function hasUseClient(filePath) {
  const content = fs.readFileSync(filePath, "utf8")




  const firstLines = content.split(/\r?\n/, 20).join("\n")
  return /["']use client["']/.test(firstLines)
}

function resolveImport(fromFile, specifier) {
  if (specifier.startsWith("@/")) {
    return path.join(ROOT, specifier.slice(2))
  }
  if (specifier.startsWith(".")) {
    return path.resolve(path.dirname(fromFile), specifier)
  }
  return null
}

function normalize(p) {


  return p.replace(/\.(ts|tsx|js|jsx)$/, "")
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue
      collectFiles(full, out)
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

let violations = 0

for (const dir of CLIENT_DIRS) {
  const absDir = path.join(ROOT, dir)
  if (!fs.existsSync(absDir)) continue

  for (const file of collectFiles(absDir)) {
    if (!hasUseClient(file)) continue

    const content = fs.readFileSync(file, "utf8")
    let match
    IMPORT_RE.lastIndex = 0

    while ((match = IMPORT_RE.exec(content)) !== null) {
      const specifier = match[1] || match[2] || match[3]
      if (!specifier) continue

      const resolved = resolveImport(file, specifier)
      if (!resolved) continue

      const normalized = normalize(resolved)
      for (const mod of FORBIDDEN_MODULES) {



        const isPrefix = mod.endsWith("/")
        const target = isPrefix
          ? path.join(ROOT, mod)
          : normalize(path.join(ROOT, "lib", mod))
        const hit = isPrefix
          ? (normalized + path.sep).startsWith(target)
          : normalized === target
        if (hit) {
          console.error(
            `[lint-client-boundary] ${path.relative(ROOT, file)} importa "${specifier}" ` +
              `(módulo server-only lib/${mod}) desde un archivo con "use client".`,
          )
          violations++
        }
      }
    }
  }
}

if (violations > 0) {
  console.error(
    `[lint-client-boundary] ${violations} violación(es) de la frontera cliente/servidor.`,
  )
  process.exit(1)
}

console.log(
  "[lint-client-boundary] OK: ningún componente \"use client\" importa módulos server-only.",
)
