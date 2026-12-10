import { expect, test, type Page } from "@playwright/test"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { E2E, cleanupE2EData, seedE2EState } from "./e2e-fixtures"

/**
 * Reporte de ventas: ocultar un método desde la leyenda del pie atenúa su
 * segmento en el navegador (gris #d1d5db), coherente con la fila tachada.
 *
 * Requisitos:
 *   - PostgreSQL local accesible desde DATABASE_URL (.env)
 *   - Ejecutar con: bun run test:e2e:pie (levanta `bun run dev` en :5000)
 *
 * Cada test limpia y resiembra su estado (seed + 2 ventas de hoy con método
 * efectivo y QR para que el pie tenga 2 métodos).
 */
test.setTimeout(120_000)

async function gotoLoginPage(page: Page) {
  // El dev server arranca en frío (turbopack); la primera carga de una ruta
  // puede devolver 404 transitorio. Se reintenta la navegación.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto("/login")
    const emailInput = page.getByPlaceholder("usuario@correo.com")
    try {
      await emailInput.waitFor({ state: "visible", timeout: 40_000 })
      return
    } catch {
      // Reintentar
    }
  }
  throw new Error("No se pudo cargar la página /login tras 3 intentos")
}

async function loginAs(page: Page) {
  await gotoLoginPage(page)
  await page.getByPlaceholder("usuario@correo.com").fill(E2E.userEmail)
  await page.getByPlaceholder("••••••••").fill(E2E.userPassword)
  await page.getByRole("button", { name: "Iniciar Sesión" }).click()

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 })
  await expect(page.getByText("Vendedor E2E", { exact: true }).first()).toBeVisible({
    timeout: 15_000,
  })
}

async function seedWithSales(prisma: PrismaClient) {
  await cleanupE2EData(prisma)
  await seedE2EState(prisma)

  const branch = await prisma.branch.findUnique({ where: { name: E2E.branchName } })
  const user = await prisma.user.findUnique({ where: { email: E2E.userEmail } })
  if (!branch || !user) {
    throw new Error("fixtures e2e no encontrados tras el seed")
  }

  const today = new Date()
  // Venta en efectivo: Bs 100
  await prisma.sale.create({
    data: {
      date: today,
      clientName: E2E.clientName,
      sellerUserId: user.id,
      subtotal: 100,
      tax: 0,
      discount: 0,
      total: 100,
      paymentMethod: "efectivo",
      branchId: branch.id,
      status: "completada",
    },
  })
  // Venta con QR: Bs 50
  await prisma.sale.create({
    data: {
      date: today,
      clientName: E2E.clientName,
      sellerUserId: user.id,
      subtotal: 50,
      tax: 0,
      discount: 0,
      total: 50,
      paymentMethod: "qr",
      branchId: branch.id,
      status: "completada",
    },
  })
}

test.describe("reporte de ventas: segmento atenuado del pie", () => {
  test.describe.configure({ mode: "serial" })

  test.beforeEach(async () => {
    loadEnv({ path: resolve(process.cwd(), ".env") })
    const prisma = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
    })
    try {
      await seedWithSales(prisma)
    } finally {
      await prisma.$disconnect()
    }
  })

  test("ocultar un método desde la leyenda atenúa su segmento en el pie", async ({
    page,
  }) => {
    await loginAs(page)

    await page.goto("/reports")

    // El card del pie de métodos carga (tab Ventas es el default del reporte)
    await expect(
      page.getByText("Ventas por Método de Pago", { exact: true }),
    ).toBeVisible({ timeout: 30_000 })

    // Ambos métodos presentes: QR en azul (#3b82f6), sin segmentos grises
    const qrSegment = page.locator('svg path[fill="#3b82f6"]')
    await expect(qrSegment.first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('svg path[fill="#d1d5db"]')).toHaveCount(0)

    // Ocultar QR desde la leyenda personalizada
    const qrLegend = page.getByRole("button", { name: /QR/ })
    await qrLegend.click()

    // El segmento del pie queda atenuado en gris y la fila de la leyenda tachada
    await expect(page.locator('svg path[fill="#d1d5db"]').first()).toBeVisible({
      timeout: 10_000,
    })
    await expect(qrLegend).toHaveClass(/opacity-40/)
    // Efectivo conserva su color
    await expect(page.locator('svg path[fill="#10b981"]').first()).toBeVisible()

    // "Mostrar todos" restaura el color del segmento
    await page.getByRole("button", { name: "Mostrar todos" }).click()
    await expect(page.locator('svg path[fill="#d1d5db"]')).toHaveCount(0, {
      timeout: 10_000,
    })
    await expect(qrSegment.first()).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Mostrar todos" }),
    ).toHaveCount(0)
  })
})
