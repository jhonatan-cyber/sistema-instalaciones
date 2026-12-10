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

test.describe("flujos críticos de negocio", () => {
  test.describe.configure({ mode: "serial" })

  test.beforeEach(async () => {
    loadEnv({ path: resolve(process.cwd(), ".env") })
    const prisma = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
    })
    try {
      await cleanupE2EData(prisma)
      await seedE2EState(prisma)
    } finally {
      await prisma.$disconnect()
    }
  })

  test("login exitoso: credenciales válidas redirigen al dashboard", async ({ page }) => {
    await gotoLoginPage(page)
    await page.getByPlaceholder("usuario@correo.com").fill(E2E.userEmail)
    await page.getByPlaceholder("••••••••").fill(E2E.userPassword)
    await page.getByRole("button", { name: "Iniciar Sesión" }).click()

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 })
    await expect(page.getByText("Vendedor E2E", { exact: true }).first()).toBeVisible({
      timeout: 15_000,
    })


    const response = await page.request.get("/api/sessions/active")
    expect(response.status()).toBe(200)
  })

  test("venta completa: registrar una venta desde la UI y verificar persistencia", async ({
    page,
  }) => {
    await loginAs(page)

    await page.goto("/sales/new")
    await expect(page.getByRole("heading", { name: "Nueva Venta" })).toBeVisible()


    await page.getByRole("combobox", { name: /Sucursal/ }).click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()


    const productCombobox = page.getByRole("combobox", {
      name: /Producto/,
    })
    await expect(productCombobox).toBeEnabled()
    await productCombobox.click()
    await page
      .getByPlaceholder("Nombre, código, marca, modelo...")
      .fill(E2E.productName)
    await page.getByRole("option", { name: /Producto E2E/ }).click()


    await page.getByRole("switch", { name: "Cliente no registrado" }).click()
    await page.getByPlaceholder("Nombre del cliente").fill(E2E.clientName)


    await page.getByRole("button", { name: "Confirmar Venta" }).click()




    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const search = encodeURIComponent(E2E.clientName)
    const salesResponse = await page.request.get(`/api/sales?search=${search}`)
    expect(salesResponse.ok()).toBeTruthy()
    const sales = (await salesResponse.json()) as any[]

    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === E2E.clientName.toLowerCase(),
    )
    expect(sale, "la venta debe existir en la base de datos").toBeTruthy()
    expect(Number(sale.total)).toBe(E2E.salePrice)
    expect(sale.status).toBe("completada")
    expect(sale.paymentMethod).toBe("efectivo")
    expect(sale.branchName).toBe(E2E.branchName)
    expect(sale.items).toHaveLength(1)
    expect(sale.items[0].quantity).toBe(1)


    const productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    expect(productsResponse.ok()).toBeTruthy()
    const productsBody = (await productsResponse.json()) as any
    const products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    const product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock - 1)


    const cashResponse = await page.request.get("/api/cash-records")
    expect(cashResponse.ok()).toBeTruthy()
    const records = (await cashResponse.json()) as any[]
    const record = records.find((r) => r.branchName === E2E.branchName)
    expect(record, "la caja del seed debe existir").toBeTruthy()
    expect(Number(record.cashIncome)).toBe(E2E.salePrice)
  })

  test("cierre de caja: cerrar la caja abierta desde la UI y verificar el cierre", async ({
    page,
  }) => {
    await loginAs(page)

    await page.goto("/cash")


    await expect(page.locator("#cash-branch-filter")).toBeVisible()
    await page.locator("#cash-branch-filter").click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()


    const closeButton = page.getByRole("button", { name: "Cerrar", exact: true })
    await expect(closeButton).toBeVisible()


    await closeButton.click()
    await expect(page.getByText("Cierre de Caja", { exact: true })).toBeVisible()
    await page.locator("#finalCashCount").fill(String(E2E.openingBalance))


    await page.getByRole("button", { name: "Cerrar Caja", exact: true }).click()


    await expect(page.getByText("Cerrada", { exact: true })).toBeVisible({
      timeout: 15_000,
    })


    const cashResponse = await page.request.get("/api/cash-records")
    expect(cashResponse.ok()).toBeTruthy()
    const records = (await cashResponse.json()) as any[]
    const record = records.find((r) => r.branchName === E2E.branchName)
    expect(record, "la caja del seed debe existir").toBeTruthy()
    expect(record.status).toBe("closed")
    expect(record.closedAt).toBeTruthy()
    expect(Number(record.closingBalance)).toBe(E2E.openingBalance)
  })
})
