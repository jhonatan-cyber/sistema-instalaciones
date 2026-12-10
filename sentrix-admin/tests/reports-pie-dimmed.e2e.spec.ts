import { expect, test, type Page } from "@playwright/test"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { E2E, cleanupE2EData, seedE2EState } from "./e2e-fixtures"












test.setTimeout(120_000)

async function gotoLoginPage(page: Page) {


  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto("/login")
    const emailInput = page.getByPlaceholder("usuario@correo.com")
    try {
      await emailInput.waitFor({ state: "visible", timeout: 40_000 })
      return
    } catch {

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


    await expect(
      page.getByText("Ventas por Método de Pago", { exact: true }),
    ).toBeVisible({ timeout: 30_000 })


    const qrSegment = page.locator('svg path[fill="#3b82f6"]')
    await expect(qrSegment.first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('svg path[fill="#d1d5db"]')).toHaveCount(0)


    const qrLegend = page.getByRole("button", { name: /QR/ })
    await qrLegend.click()


    await expect(page.locator('svg path[fill="#d1d5db"]').first()).toBeVisible({
      timeout: 10_000,
    })
    await expect(qrLegend).toHaveClass(/opacity-40/)

    await expect(page.locator('svg path[fill="#10b981"]').first()).toBeVisible()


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
