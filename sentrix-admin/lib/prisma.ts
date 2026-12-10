import { Prisma, PrismaClient } from "@prisma/client";
import { getServerEnv } from "@/lib/server/env";






;(Prisma.Decimal.prototype as unknown as { toJSON: (this: Prisma.Decimal) => number }).toJSON = function (this: Prisma.Decimal): number {
  return Number(this.toString());
};
;(Prisma.Decimal.prototype as unknown as { valueOf: (this: Prisma.Decimal) => number }).valueOf = function (this: Prisma.Decimal): number {
  return Number(this.toString());
};

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: getServerEnv().DATABASE_URL,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

