import { logger } from "@/lib/server/logger";
/**
 * db-sync.ts
 * Sincroniza el schema de Prisma con la base de datos en producción
 * SIN borrar datos — solo agrega columnas/tablas nuevas.
 *
 * Uso: npx tsx scripts/db-sync.ts
 */

import { execSync } from "child_process"

logger.info("🔄 Sincronizando schema con la base de datos...")

try {
  // prisma db push aplica cambios del schema sin migraciones
  // --accept-data-loss=false garantiza que NUNCA borre datos
  // Si hay un cambio destructivo (ej: borrar columna), falla y avisa
  execSync("npx prisma db push --accept-data-loss=false --skip-generate", {
    stdio: "inherit",
  })

  logger.info("✅ Schema sincronizado correctamente")

  // Regenerar el cliente Prisma
  execSync("npx prisma generate", { stdio: "inherit" })

  logger.info("✅ Cliente Prisma regenerado")
} catch (error) {
  logger.error("❌ Error al sincronizar schema:", error)
  process.exit(1)
}
