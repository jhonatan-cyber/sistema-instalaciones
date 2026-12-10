import type { PrismaClient } from "@prisma/client"







export const TEST_DATABASE_NAME = "somme_test"





export function buildTestDatabaseUrl(baseUrl: string) {
  const url = new URL(baseUrl)
  url.pathname = `/${TEST_DATABASE_NAME}`
  return url.toString()
}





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
