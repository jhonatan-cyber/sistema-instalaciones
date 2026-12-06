import type { PrismaClient } from "@prisma/client"

/**
 * Nombre de la base de datos PostgreSQL aislada que usan los tests de
 * integración. Se deriva de DATABASE_URL (solo se reemplaza el nombre de la
 * base), por lo que corre en el mismo servidor local pero nunca toca la base
 * de desarrollo.
 */
export const TEST_DATABASE_NAME = "somme_test"

/**
 * Construye la URL de la base de test a partir de la DATABASE_URL de
 * desarrollo (mismo host/credenciales, distinto nombre de base).
 */
export function buildTestDatabaseUrl(baseUrl: string) {
  const url = new URL(baseUrl)
  url.pathname = `/${TEST_DATABASE_NAME}`
  return url.toString()
}

/**
 * Vacía todas las tablas del esquema `public`. Se usa en beforeEach para que
 * cada test arranque con datos limpios.
 */
export async function truncateAllTables(prisma: PrismaClient) {
  const rows = await prisma.$queryRawUnsafe<{ tablename: string }[]>(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
  )

  if (rows.length === 0) {
    return
  }

  const tableList = rows.map((row) => `"public"."${row.tablename}"`).join(", ")
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tableList} CASCADE`)
}
