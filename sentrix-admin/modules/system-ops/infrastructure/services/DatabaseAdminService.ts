/**
 * DatabaseAdminService - PostgreSQL backup and restore via pg_dump/pg_restore
 * Migrated from lib/database-admin.ts
 */
import { spawn, spawnSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"

export type DatabaseTool = "pg_dump" | "pg_restore" | "psql"

export type DatabaseAdminErrorCode =
  | "MISSING_DATABASE_URL"
  | "INVALID_DATABASE_URL"
  | "MISSING_BINARY"
  | "BACKUP_FAILED"
  | "RESTORE_FAILED"
  | "INCOMPATIBLE_BACKUP_VERSION"
  | "INVALID_UPLOAD"
  | "INVALID_BACKUP_FILE"
  | "INVALID_CONFIRMATION"

export class DatabaseAdminError extends Error {
  code: DatabaseAdminErrorCode
  status: number

  constructor(code: DatabaseAdminErrorCode, message: string, status = 500) {
    super(message)
    this.name = "DatabaseAdminError"
    this.code = code
    this.status = status
  }
}

export interface DatabaseEnv {
  host: string
  port: string
  database: string
  username: string
  password?: string
  sslmode?: string
}

export interface BackupResult {
  filePath: string
  fileName: string
  size: number
}

export interface RestoreInput {
  file: File
  confirmationText: string
}

const DATABASE_CONFIRMATION_PHRASE = "RESTORE_DATABASE"

function normalizeConfirmationText(value: string) {
  return value.trim().toUpperCase()
}

function redactPotentialSecrets(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, "postgres://[redacted]")
    .replace(/(password\s*[:=]\s*)[^\s,;]+/gi, "$1[redacted]")
    .replace(/(PGPASSWORD=)[^\s,;]+/gi, "$1[redacted]")
}

function parseDatabaseUrl(): DatabaseEnv {
  const databaseUrl = process.env.DATABASE_URL?.trim()

  if (!databaseUrl) {
    throw new DatabaseAdminError(
      "MISSING_DATABASE_URL",
      "DATABASE_URL no está configurada en el entorno.",
      500,
    )
  }

  let parsed: URL
  try {
    parsed = new URL(databaseUrl)
  } catch {
    throw new DatabaseAdminError(
      "INVALID_DATABASE_URL",
      "DATABASE_URL tiene un formato inválido.",
      500,
    )
  }

  if (!/^postgres(ql)?:$/.test(parsed.protocol)) {
    throw new DatabaseAdminError(
      "INVALID_DATABASE_URL",
      "DATABASE_URL debe apuntar a PostgreSQL.",
      500,
    )
  }

  const database = parsed.pathname.replace(/^\/+/, "")

  if (!database) {
    throw new DatabaseAdminError(
      "INVALID_DATABASE_URL",
      "DATABASE_URL no contiene nombre de base de datos.",
      500,
    )
  }

  return {
    host: parsed.hostname,
    port: parsed.port || "5432",
    database,
    username: decodeURIComponent(parsed.username),
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    sslmode: parsed.searchParams.get("sslmode") || undefined,
  }
}

function sanitizeFileName(fileName: string) {
  return path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_")
}

function buildPostgresEnv() {
  const connection = parseDatabaseUrl()

  return {
    ...process.env,
    PGHOST: connection.host,
    PGPORT: connection.port,
    PGDATABASE: connection.database,
    PGUSER: connection.username,
    ...(connection.password ? { PGPASSWORD: connection.password } : {}),
    ...(connection.sslmode ? { PGSSLMODE: connection.sslmode } : {}),
  }
}

function canExecuteCommand(command: string): boolean {
  const probe = spawnSync(command, ["--version"], {
    env: process.env,
    stdio: "pipe",
    windowsHide: true,
    timeout: 5000,
  })

  return !probe.error && probe.status === 0
}

function resolveCommand(tool: DatabaseTool): string {
  const envVar = tool === "pg_dump"
    ? "PG_DUMP_BIN"
    : tool === "pg_restore"
      ? "PG_RESTORE_BIN"
      : "PSQL_BIN"
  const configured = process.env[envVar]?.trim()

  if (configured) {
    if (canExecuteCommand(configured)) {
      return configured
    }

    throw new DatabaseAdminError(
      "MISSING_BINARY",
      `${envVar} está configurado, pero no se pudo ejecutar ${tool}.`,
      503,
    )
  }

  const candidates = process.platform === "win32"
    ? [tool, `${tool}.exe`]
    : [tool]

  for (const candidate of candidates) {
    if (canExecuteCommand(candidate)) {
      return candidate
    }
  }

  throw new DatabaseAdminError(
    "MISSING_BINARY",
    `No se encontró ${tool}. Instala las herramientas de cliente de PostgreSQL o define ${envVar}.`,
    503,
  )
}

async function runCommand(command: string, args: string[], env: NodeJS.ProcessEnv) {
  return await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    const child = spawn(command, args, {
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    })

    let stdout = ""
    let stderr = ""

    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString()
    })

    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString()
    })

    child.on("error", (error) => {
      const message =
        (error as NodeJS.ErrnoException).code === "ENOENT"
          ? `No se encontró el binario ${command}.`
          : `Error al ejecutar ${command}: ${(error as Error).message}`

      reject(
        new DatabaseAdminError(
          (error as NodeJS.ErrnoException).code === "ENOENT"
            ? "MISSING_BINARY"
            : command === "pg_dump"
              ? "BACKUP_FAILED"
              : "RESTORE_FAILED",
          message,
          (error as NodeJS.ErrnoException).code === "ENOENT" ? 503 : 500,
        ),
      )
    })

    child.on("close", (code) => {
      if (code === 0) {
        resolve({ stdout, stderr })
        return
      }

      reject(
        new DatabaseAdminError(
          command === "pg_dump" ? "BACKUP_FAILED" : "RESTORE_FAILED",
          stderr.trim()
            ? redactPotentialSecrets(stderr.trim())
            : `${command} terminó con código ${code ?? "desconocido"}.`,
          500,
        ),
      )
    })
  })
}

async function validateBackupFile(file: File) {
  const headerText = await file.slice(0, 256).text()

  if (headerText.startsWith("PGDMP")) {
    return
  }

  try {
    const parsed = JSON.parse(headerText)
    if (parsed?.status === "pg_dump_not_available") {
      throw new DatabaseAdminError(
        "INVALID_BACKUP_FILE",
        "El archivo seleccionado no es un backup real de PostgreSQL. Fue generado cuando pg_dump no estaba disponible. Genera un nuevo backup completo e inténtalo otra vez.",
        400,
      )
    }
  } catch (error) {
    if (error instanceof DatabaseAdminError) {
      throw error
    }
  }

  throw new DatabaseAdminError(
    "INVALID_BACKUP_FILE",
    "El archivo seleccionado no es un backup válido de PostgreSQL (.dump custom). Genera o selecciona un respaldo completo e inténtalo de nuevo.",
    400,
  )
}

export function assertRestoreConfirmation(confirmationText: string) {
  if (normalizeConfirmationText(confirmationText) !== DATABASE_CONFIRMATION_PHRASE) {
    throw new DatabaseAdminError(
      "INVALID_CONFIRMATION",
      `Debes escribir ${DATABASE_CONFIRMATION_PHRASE} para confirmar la restauración.`,
      400,
    )
  }
}

export async function createDatabaseBackup(): Promise<BackupResult> {
  // Crear la carpeta db/ si no existe
  const dbDir = path.join(process.cwd(), "db")
  await fs.promises.mkdir(dbDir, { recursive: true })

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-")
  const fileName = `somme-backup-${timestamp}.dump`
  const filePath = path.join(dbDir, fileName)

  // Intentar usar pg_dump si está disponible
  const command = resolveCommand("pg_dump")
  const env = buildPostgresEnv()

  await runCommand(command, ["-Fc", "--no-owner", "--no-acl", "-f", filePath], env)
  const stats = await fs.promises.stat(filePath)

  if (!stats.size) {
    throw new DatabaseAdminError(
      "BACKUP_FAILED",
      "El backup se generó vacío.",
      500,
    )
  }

  return {
    filePath,
    fileName,
    size: stats.size,
  }
}

export async function restoreDatabaseFromBackup(input: RestoreInput) {
  assertRestoreConfirmation(input.confirmationText)

  if (!input.file || typeof input.file.stream !== "function" || input.file.size <= 0) {
    throw new DatabaseAdminError(
      "INVALID_UPLOAD",
      "Debes enviar un archivo de respaldo válido.",
      400,
    )
  }

  await validateBackupFile(input.file)

  const command = resolveCommand("pg_restore")
  const psqlCommand = resolveCommand("psql")
  const connection = parseDatabaseUrl()
  const env = buildPostgresEnv()
  const tempPath = path.join(
    os.tmpdir(),
    `${randomUUID()}-${sanitizeFileName(input.file.name || "restore.dump")}`,
  )

  try {
    const sourceStream = Readable.fromWeb(input.file.stream() as unknown as Parameters<typeof Readable.fromWeb>[0])
    const targetStream = fs.createWriteStream(tempPath)
    await pipeline(sourceStream, targetStream)

    let archiveList: string
    try {
      archiveList = (await runCommand(command, ["--list", tempPath], env)).stdout
    } catch (error) {
      if (
        error instanceof DatabaseAdminError &&
        /unsupported version\s+\(\d+\.\d+\)\s+in file header/i.test(
          error.message,
        )
      ) {
        throw new DatabaseAdminError(
          "INCOMPATIBLE_BACKUP_VERSION",
          "El respaldo fue creado con un formato mas nuevo que el compatible con pg_restore instalado. El formato 1.16 requiere PostgreSQL 17 o superior. Actualiza las herramientas de PostgreSQL del servidor y vuelve a intentarlo. La base actual no fue modificada.",
          422,
        )
      }

      throw error
    }

    const backupVersion = archiveList.match(
      /Dumped from database version:\s*(\d+)(?:\.\d+)?/i,
    )
    if (!backupVersion) {
      throw new DatabaseAdminError(
        "INCOMPATIBLE_BACKUP_VERSION",
        "No se pudo determinar la versión de PostgreSQL del respaldo. La base actual no fue modificada.",
        422,
      )
    }

    const serverVersionResult = await runCommand(
      psqlCommand,
      [
        "--dbname",
        connection.database,
        "--no-psqlrc",
        "--tuples-only",
        "--no-align",
        "--set",
        "ON_ERROR_STOP=1",
        "--command",
        "SHOW server_version_num;",
      ],
      env,
    )
    const serverVersionNumber = Number.parseInt(
      serverVersionResult.stdout.trim(),
      10,
    )
    if (!Number.isSafeInteger(serverVersionNumber) || serverVersionNumber < 10000) {
      throw new DatabaseAdminError(
        "INCOMPATIBLE_BACKUP_VERSION",
        "No se pudo determinar la versión del servidor PostgreSQL destino. La base actual no fue modificada.",
        422,
      )
    }

    const backupMajorVersion = Number(backupVersion[1])
    const serverMajorVersion = Math.floor(serverVersionNumber / 10000)
    if (serverMajorVersion < backupMajorVersion) {
      throw new DatabaseAdminError(
        "INCOMPATIBLE_BACKUP_VERSION",
        `El respaldo proviene de PostgreSQL ${backupMajorVersion}, pero el servidor destino es PostgreSQL ${serverMajorVersion}. Usa un servidor del mismo major o más nuevo, o genera un respaldo compatible. La base actual no fue modificada.`,
        422,
      )
    }

    await runCommand(
      command,
      [
        "--dbname",
        connection.database,
        "--clean",
        "--if-exists",
        "--no-owner",
        "--no-acl",
        "--exit-on-error",
        "--single-transaction",
        tempPath,
      ],
      env,
    )

    return {
      restoredAt: new Date().toISOString(),
      fileName: input.file.name || "restore.dump",
      size: input.file.size,
    }
  } finally {
    await fs.promises.rm(tempPath, { force: true }).catch(() => undefined)
  }
}
