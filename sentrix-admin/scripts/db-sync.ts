import { logger } from "@/lib/server/logger";








import { execSync } from "child_process"

logger.info("🔄 Sincronizando schema con la base de datos...")

try {



  execSync("npx prisma db push --accept-data-loss=false --skip-generate", {
    stdio: "inherit",
  })

  logger.info("✅ Schema sincronizado correctamente")


  execSync("npx prisma generate", { stdio: "inherit" })

  logger.info("✅ Cliente Prisma regenerado")
} catch (error) {
  logger.error("❌ Error al sincronizar schema:", error)
  process.exit(1)
}
