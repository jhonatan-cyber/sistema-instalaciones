import { execSync } from "node:child_process"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { TEST_DATABASE_NAME, buildTestDatabaseUrl } from "./integration-db"

/**
 * GlobalSetup de los tests de integración (vitest.integration.config.ts).
 *
 * Antes de correr cualquier test:
 *  1. Recrea la base de test `somme_test` (DROP + CREATE) a partir de la
 *     DATABASE_URL de desarrollo — nunca toca la base de datos real.
 *  2. Aplica las migraciones de Prisma a la base de test.
 */
export default async function integrationGlobalSetup() {
  loadEnv({ path: resolve(process.cwd(), ".env") })

  const baseUrl = process.env.DATABASE_URL
  if (!baseUrl) {
    throw new Error(
      "[test:integration] No se encontró DATABASE_URL en .env. Revisa que PostgreSQL local esté disponible.",
    )
  }

  const testDbUrl = buildTestDatabaseUrl(baseUrl)
  process.env.TEST_DATABASE_URL = testDbUrl

  // Conexión a la base de mantenimiento `postgres` para recrear la DB de test.
  const adminUrl = new URL(baseUrl)
  adminUrl.pathname = "/postgres"

  const admin = new PrismaClient({
    datasources: { db: { url: adminUrl.toString() } },
  })

  try {
    await admin.$executeRawUnsafe(
      `DROP DATABASE IF EXISTS "${TEST_DATABASE_NAME}" WITH (FORCE)`,
    )
    await admin.$executeRawUnsafe(`CREATE DATABASE "${TEST_DATABASE_NAME}"`)
  } finally {
    await admin.$disconnect()
  }

  // Aplica la historia de migraciones a la base de test.
  execSync("prisma migrate deploy", {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: "inherit",
  })
}
