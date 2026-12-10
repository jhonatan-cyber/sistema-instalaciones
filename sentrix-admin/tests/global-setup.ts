import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { cleanupE2EData, seedE2EState } from "./e2e-fixtures"

/**
 * GlobalSetup de Playwright: se ejecuta una sola vez antes de los tests.
 * Limpia los datos de corridas anteriores y siembra los fixtures e2e en la
 * base de desarrollo (la misma que usa `bun run dev`).
 */
export default async function globalSetup() {
  loadEnv({ path: resolve(process.cwd(), ".env") })

  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error("[e2e] DATABASE_URL no encontrada en .env")
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  })

  try {
    await cleanupE2EData(prisma)
    await seedE2EState(prisma)
  } finally {
    await prisma.$disconnect()
  }
}
