import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { cleanupE2EData, seedE2EState } from "./e2e-fixtures";

function getIsolatedE2EDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const e2eDatabaseUrl = process.env.E2E_DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new Error("[e2e] DATABASE_URL no encontrada en .env o en el entorno");
  }

  if (!e2eDatabaseUrl) {
    throw new Error(
      "[e2e] E2E_DATABASE_URL debe habilitar explícitamente una base aislada",
    );
  }

  if (databaseUrl !== e2eDatabaseUrl) {
    throw new Error("[e2e] DATABASE_URL debe coincidir con E2E_DATABASE_URL");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(e2eDatabaseUrl);
  } catch {
    throw new Error("[e2e] E2E_DATABASE_URL no es una URL válida");
  }

  if (!new Set(["postgres:", "postgresql:"]).has(parsedUrl.protocol)) {
    throw new Error("[e2e] E2E_DATABASE_URL debe usar PostgreSQL");
  }

  if (
    !new Set(["localhost", "127.0.0.1", "[::1]"]).has(
      parsedUrl.hostname.toLowerCase(),
    )
  ) {
    throw new Error(
      "[e2e] E2E_DATABASE_URL debe apuntar a una base aislada en localhost",
    );
  }

  const databaseName = parsedUrl.pathname.slice(1);
  if (!/(?:_e2e|_test)$/i.test(databaseName)) {
    throw new Error("[e2e] El nombre de la base debe terminar en _e2e o _test");
  }

  return e2eDatabaseUrl;
}

export default async function globalSetup() {
  loadEnv({ path: resolve(process.cwd(), ".env") });

  const databaseUrl = getIsolatedE2EDatabaseUrl();

  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });

  try {
    await cleanupE2EData(prisma);
    await seedE2EState(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
