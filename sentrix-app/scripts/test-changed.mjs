import { readdir } from "node:fs/promises"
import { existsSync, readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const require = createRequire(path.join(projectRoot, "package.json"))
const ts = require("typescript")
const repoRootResult = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: projectRoot,
  encoding: "utf8",
})

if (repoRootResult.status !== 0) {
  console.error("No se pudo determinar la raíz Git; se ejecutarán todas las pruebas.")
}

const repoRoot = repoRootResult.status === 0 ? repoRootResult.stdout.trim() : projectRoot
const projectPath = path.relative(repoRoot, projectRoot).split(path.sep).join("/") || "."
const dryRun = process.argv.includes("--dry-run")
const explicitFiles = process.argv.slice(2).filter((argument) => argument !== "--dry-run")
const testPattern = /(?:\.|_)(?:test|spec)\.[cm]?[jt]sx?$/
const sourcePattern = /\.[cm]?[jt]sx?$/
const ignoredDirectories = new Set([".expo", ".git", ".next", "android", "build", "coverage", "dist", "ios", "node_modules"])

function runGit(args) {
  return spawnSync("git", args, { cwd: repoRoot, encoding: "utf8" })
}

function normalizePaths(paths) {
  return [...new Set(paths.map((file) => {
    let normalized = file.replaceAll("\\", "/")
    if (projectPath !== "." && normalized.startsWith(`${projectPath}/`)) {
      normalized = normalized.slice(projectPath.length + 1)
    }
    return normalized.replace(/^\.\//, "")
  }).filter(Boolean))].sort()
}

function changedPaths() {
  if (explicitFiles.length) return { files: normalizePaths(explicitFiles), runAll: false }
  if (process.env.TEST_RUN_ALL === "true" || process.env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    return { files: [], runAll: true }
  }

  const base = process.env.TEST_BASE_REF?.trim()
  if (base) {
    if (/^0+$/.test(base)) return { files: [], runAll: true }
    const diff = runGit(["diff", "--name-only", "--diff-filter=ACMRD", "-z", `${base}...HEAD`, "--", projectPath])
    if (diff.status !== 0) return { files: [], runAll: true }
    return { files: normalizePaths(diff.stdout.split("\0")), runAll: false }
  }

  if (process.env.GITHUB_ACTIONS === "true") return { files: [], runAll: true }

  const tracked = runGit(["diff", "--name-only", "--diff-filter=ACMRD", "-z", "HEAD", "--", projectPath])
  const untracked = runGit(["ls-files", "--others", "--exclude-standard", "-z", "--", projectPath])
  if (tracked.status !== 0 || untracked.status !== 0) return { files: [], runAll: true }

  return {
    files: normalizePaths([...tracked.stdout.split("\0"), ...untracked.stdout.split("\0")]),
    runAll: false,
  }
}

async function findTestFiles(directory) {
  if (!existsSync(directory)) return []
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await findTestFiles(entryPath))
    } else if (entry.isFile() && testPattern.test(entry.name)) {
      files.push(entryPath)
    }
  }
  return files
}

function normalizedKey(file) {
  return path.resolve(file).replaceAll("\\", "/").toLowerCase()
}

function parseImports(file, compilerOptions) {
  let contents
  try {
    contents = readFileSync(file, "utf8")
  } catch {
    return []
  }

  const source = ts.createSourceFile(file, contents, ts.ScriptTarget.Latest, true)
  const imports = []
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      imports.push(node.moduleSpecifier.text)
    } else if (ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteral(node.arguments[0])) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === "require"
      if (isDynamicImport || isRequire) imports.push(node.arguments[0].text)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)

  return imports.flatMap((specifier) => {
    const resolved = ts.resolveModuleName(specifier, file, compilerOptions, ts.sys).resolvedModule?.resolvedFileName
    if (!resolved) return []
    const relativePath = path.relative(projectRoot, resolved)
    if (relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) return []
    return sourcePattern.test(resolved) ? [resolved] : []
  })
}

function loadCompilerOptions() {
  const configPath = ts.findConfigFile(projectRoot, ts.sys.fileExists, "tsconfig.json")
  if (!configPath) return {}
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile)
  if (configFile.error) return {}
  return ts.parseJsonConfigFileContent(configFile.config, ts.sys, path.dirname(configPath), undefined, configPath).options
}

function resolveChangedFile(file) {
  return path.resolve(projectRoot, file)
}

function isSourceFile(file) {
  return sourcePattern.test(file) && !testPattern.test(file)
}

const selection = changedPaths()
const globalChange = selection.files.some((file) =>
  /(^|\/)(package\.json|bun\.lock|tsconfig\.json|app\.json|expo-env\.d\.ts|scripts\/test-changed\.mjs)$/.test(file)
  || /(^|\/)(babel|metro|eslint)\.config\.[^/]+$/.test(file),
)
const sourceChanges = selection.files.filter(isSourceFile)
const hasDeletedSource = sourceChanges.some((file) => !existsSync(resolveChangedFile(file)))
const runAll = selection.runAll || globalChange || hasDeletedSource

function runBun(args) {
  console.log(`> bun ${args.join(" ")}`)
  if (dryRun) return 0
  const result = spawnSync(process.execPath, args, { cwd: projectRoot, stdio: "inherit" })
  return result.status ?? 1
}

if (runAll) {
  console.log("Cambio global o diff no disponible; se ejecutará la suite configurada completa.")
  process.exitCode = runBun(["test"])
} else if (selection.files.length === 0) {
  console.log("No hay archivos modificados; no se ejecutan pruebas.")
} else {
  const directTests = selection.files.filter((file) => testPattern.test(file))
  const changedModules = new Set(sourceChanges.map((file) => normalizedKey(resolveChangedFile(file))))
  const compilerOptions = loadCompilerOptions()
  const discoveredTests = await Promise.all(["src", "scripts", "app", "components", "constants", "hooks", "tests"]
    .map((directory) => findTestFiles(path.join(projectRoot, directory))))
  const affectedTests = new Set(directTests.map((file) => path.resolve(projectRoot, file)))

  for (const testFile of discoveredTests.flat()) {
    const pending = [testFile]
    const visited = new Set()
    let isAffected = false

    while (pending.length && !isAffected) {
      const current = pending.pop()
      const key = normalizedKey(current)
      if (visited.has(key)) continue
      visited.add(key)
      if (changedModules.has(key)) {
        isAffected = true
        break
      }
      pending.push(...parseImports(current, compilerOptions))
    }

    if (isAffected) affectedTests.add(testFile)
  }

  const selectedTests = [...affectedTests]
    .map((file) => path.relative(projectRoot, file).split(path.sep).join("/"))
    .sort()

  if (selectedTests.length) {
    console.log(`Pruebas afectadas (${selectedTests.length}):\n${selectedTests.map((file) => `  ${file}`).join("\n")}`)
    process.exitCode = runBun(["test", ...selectedTests.map((file) => `./${file}`)])
  } else {
    console.log("Los archivos modificados no tienen pruebas Bun relacionadas.")
  }
}