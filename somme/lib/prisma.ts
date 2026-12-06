import { Prisma, PrismaClient } from "@prisma/client";
import { getServerEnv } from "@/lib/server/env";

// Money fields were migrated from Float to Decimal @db.Decimal. Prisma returns
// Prisma.Decimal instances whose default coercion emits strings ("19.99"), which
// would break the numeric JSON contract the dashboard and storefront rely on
// (arithmetic like `subtotal + tax` and JSON.stringify would produce strings).
// Normalize coercion to numbers to preserve the pre-migration behavior.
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

