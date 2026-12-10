import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { relative, resolve, sep } from "node:path";

const projectRoot = process.cwd();
const repoRootResult = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: projectRoot,
  encoding: "utf8",
});

if (repoRootResult.status !== 0) {
  console.error("No se pudo determinar la raíz Git; se ejecutarán todas las pruebas.");
}

const repoRoot = repoRootResult.status === 0 ? repoRootResult.stdout.trim() : projectRoot;
const projectPath = relative(repoRoot, projectRoot).split(sep).join("/") || ".";
const dryRun = process.argv.includes("--dry-run");
const explicitFiles = process.argv.slice(2).filter((argument) => argument !== "--dry-run");

function runGit(args: string[]) {
  return spawnSync("git", args, { cwd: repoRoot, encoding: "utf8" });
}

function normalizePaths(paths: string[]): string[] {
  return [...new Set(paths.map((file) => {
    let normalized = file.replaceAll("\\", "/");
    if (projectPath !== "." && normalized.startsWith(`${projectPath}/`)) {
      normalized = normalized.slice(projectPath.length + 1);
    }
    return normalized.replace(/^\.\//, "");
  }).filter(Boolean))].sort();
}

function changedPaths(): { files: string[]; runAll: boolean } {
  if (explicitFiles.length) return { files: normalizePaths(explicitFiles), runAll: false };
  if (process.env.TEST_RUN_ALL === "true" || process.env.GITHUB_EVENT_NAME === "workflow_dispatch") {
    return { files: [], runAll: true };
  }

  const base = process.env.TEST_BASE_REF?.trim();
  if (base) {
    if (/^0+$/.test(base)) return { files: [], runAll: true };
    const diff = runGit(["diff", "--name-only", "--diff-filter=ACMRD", "-z", `${base}...HEAD`, "--", projectPath]);
    if (diff.status !== 0) return { files: [], runAll: true };
    return { files: normalizePaths(diff.stdout.split("\0")), runAll: false };
  }

  if (process.env.GITHUB_ACTIONS === "true") return { files: [], runAll: true };

  const tracked = runGit(["diff", "--name-only", "--diff-filter=ACMRD", "-z", "HEAD", "--", projectPath]);
  const untracked = runGit(["ls-files", "--others", "--exclude-standard", "-z", "--", projectPath]);
  if (tracked.status !== 0 || untracked.status !== 0) return { files: [], runAll: true };

  return {
    files: normalizePaths([...tracked.stdout.split("\0"), ...untracked.stdout.split("\0")]),
    runAll: false,
  };
}

function isTestFile(file: string): boolean {
  return /(?:\.|_)(?:test|spec)\.[cm]?[jt]sx?$/.test(file);
}

function isIntegrationTest(file: string): boolean {
  return file.endsWith(".integration.test.ts");
}

function isE2eFile(file: string): boolean {
  return file.startsWith("tests/") && !isIntegrationTest(file);
}

const selection = changedPaths();
const sourceFiles = selection.files.filter((file) =>
  /\.[cm]?[jt]sx?$/.test(file) && !isTestFile(file) && !isE2eFile(file),
);
const changedTests = selection.files.filter((file) => isTestFile(file) && !isE2eFile(file));
const hasDeletedSource = sourceFiles.some((file) => !existsSync(resolve(projectRoot, file)));
const globalChange = selection.files.some((file) =>
  /(^|\/)(package\.json|bun\.lock|tsconfig\.json|vitest\.config\.[^/]+|scripts\/test-changed\.ts)$/.test(file)
  || file === "test/setup.ts"
  || file === "prisma/schema.prisma"
  || file.startsWith("prisma/migrations/"),
);
const runAll = selection.runAll || globalChange || hasDeletedSource;

function runVitest(args: string[]): number {
  console.log(`> bun x vitest ${args.join(" ")}`);
  if (dryRun) return 0;

  const result = spawnSync(process.execPath, ["x", "vitest", ...args], {
    cwd: projectRoot,
    stdio: "inherit",
  });
  return result.status ?? 1;
}

function runAllSuites(): number {
  const unitResult = runVitest(["run"]);
  if (unitResult !== 0) return unitResult;
  return existsSync(resolve(projectRoot, "vitest.integration.config.ts"))
    ? runVitest(["run", "--config", "vitest.integration.config.ts"])
    : 0;
}

if (runAll) {
  console.log("Cambio global o diff no disponible; se ejecutarán todas las pruebas.");
  process.exitCode = runAllSuites();
} else if (selection.files.length === 0) {
  console.log("No hay archivos modificados; no se ejecutan pruebas.");
} else {
  const unitTests = changedTests.filter((file) => !isIntegrationTest(file));
  const integrationTests = changedTests.filter(isIntegrationTest);
  let exitCode = 0;

  if (unitTests.length) {
    exitCode = runVitest(["run", "--passWithNoTests", ...unitTests]);
  }
  if (exitCode === 0 && sourceFiles.length) {
    exitCode = runVitest(["related", "--run", "--passWithNoTests", ...sourceFiles]);
  }
  if (exitCode === 0 && integrationTests.length) {
    exitCode = runVitest([
      "run",
      "--passWithNoTests",
      "--config",
      "vitest.integration.config.ts",
      ...integrationTests,
    ]);
  }
  if (exitCode === 0 && sourceFiles.length) {
    exitCode = runVitest([
      "related",
      "--run",
      "--passWithNoTests",
      "--config",
      "vitest.integration.config.ts",
      ...sourceFiles,
    ]);
  }

  if (changedTests.length === 0 && sourceFiles.length === 0) {
    console.log("Los archivos modificados no afectan pruebas Vitest.");
  }
  process.exitCode = exitCode;
}