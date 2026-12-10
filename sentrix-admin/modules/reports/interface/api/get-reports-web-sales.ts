import { PrismaReportsWebSalesQueryRepository } from "../../infrastructure/prisma/prisma-reports-web-sales-query-repository"

type ReportsDbClient = ConstructorParameters<typeof PrismaReportsWebSalesQueryRepository>[0]

export async function getReportsWebSalesWithPrisma(
  prisma: ReportsDbClient,
  start: Date,
  end: Date,
  branchId: string | null,
) {
  const repository = new PrismaReportsWebSalesQueryRepository(prisma)
  return repository.getReport(start, end, branchId)
}