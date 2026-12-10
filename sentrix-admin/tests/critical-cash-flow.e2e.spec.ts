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
  await expect(
    page.getByText("Vendedor E2E", { exact: true }).first(),
  ).toBeVisible({ timeout: 15_000 })
}

test.describe("flujo crítico de caja: ciclo completo", () => {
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

  test("abrir caja → vender 1 producto → cerrar caja → verificar conciliación", async ({
    page,
  }) => {
    await loginAs(page)





    await page.goto("/cash")


    const branchFilter = page.locator("#cash-branch-filter")
    await expect(branchFilter).toBeVisible({ timeout: 15_000 })
    await branchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()


    const closeExistingBtn = page
      .getByRole("button", { name: "Cerrar", exact: true })
      .first()
    await expect(closeExistingBtn).toBeVisible({ timeout: 10_000 })
    await closeExistingBtn.click()

    await expect(
      page.getByText("Cierre de Caja", { exact: true }),
    ).toBeVisible()
    await page.locator("#finalCashCount").fill(String(E2E.openingBalance))
    await page.getByRole("button", { name: "Cerrar Caja", exact: true }).click()


    await expect(page.getByText("Cerrada", { exact: true })).toBeVisible({
      timeout: 15_000,
    })




    const openBtn = page.getByRole("button", { name: "Nuevo Caja" }).first()
    await expect(openBtn).toBeVisible({ timeout: 10_000 })
    await openBtn.click()


    await expect(page.getByRole("heading", { name: "Nueva Apertura de Caja" })).toBeVisible({
      timeout: 10_000,
    })


    await page.getByRole("combobox", { name: /Sucursal/ }).click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()
    const openingInput = page.getByRole("spinbutton", { name: "Saldo Inicial *" })
    await openingInput.fill(String(E2E.openingBalance))


    await page.getByRole("button", { name: "Registrar", exact: true }).click()


    await expect(page.getByText("Abierta", { exact: true })).toBeVisible({
      timeout: 15_000,
    })
    const openedCashResponse = await page.request.get("/api/cash-records")
    expect(openedCashResponse.ok()).toBeTruthy()
    const openCashRecords = (await openedCashResponse.json()) as any[]
    const openedCashRecord = openCashRecords.find(
      (record) => record.branchName === E2E.branchName && record.status === "open",
    )
    expect(openedCashRecord, "la caja nueva debe quedar abierta").toBeTruthy()




    await page.goto("/sales/new")
    await expect(
      page.getByRole("heading", { name: "Nueva Venta" }),
    ).toBeVisible({ timeout: 15_000 })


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
    await page.getByPlaceholder("Nombre del cliente").fill("Cliente Ciclo Caja")


    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const salesResponse = await page.request.get(
      `/api/sales?search=Cliente%20Ciclo%20Caja`,
    )
    expect(salesResponse.ok()).toBeTruthy()
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) =>
        s.clientName?.toLowerCase() === "cliente ciclo caja",
    )
    expect(sale, "la venta debe existir").toBeTruthy()
    expect(Number(sale.total)).toBe(E2E.salePrice)
    expect(sale.paymentMethod).toBe("efectivo")




    await page.goto("/cash")


    const cashBranchFilter = page.locator("#cash-branch-filter")
    await expect(cashBranchFilter).toBeVisible({ timeout: 15_000 })
    await cashBranchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()


    const closeBtn = page
      .getByRole("button", { name: "Cerrar", exact: true })
      .first()
    await expect(closeBtn).toBeVisible({ timeout: 10_000 })
    await closeBtn.click()

    await expect(
      page.getByText("Cierre de Caja", { exact: true }),
    ).toBeVisible()


    const expectedBalance = E2E.openingBalance + E2E.salePrice
    await page.locator("#finalCashCount").fill(String(expectedBalance))


    const closeResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().endsWith(`/api/cash-records/${openedCashRecord.id}/close`),
    )
    await page
      .getByRole("button", { name: "Cerrar Caja", exact: true })
      .click()
    const closeResponse = await closeResponsePromise
    expect(closeResponse.ok()).toBeTruthy()
    const closeBody = (await closeResponse.json()) as { cashRecord?: { closedAt?: string | null } }
    expect(closeBody.cashRecord?.closedAt).toBeTruthy()


    await expect(page.getByText("Cerrada", { exact: true })).toBeVisible({
      timeout: 15_000,
    })




    const cashResponse = await page.request.get("/api/cash-records")
    expect(cashResponse.ok()).toBeTruthy()
    const records = (await cashResponse.json()) as any[]
    const record = records.find((r) => r.id === openedCashRecord.id)
    expect(record, "debe existir una caja cerrada").toBeTruthy()
    expect(Number(record.closingBalance)).toBe(expectedBalance)
    expect(record.closedAt).toBeTruthy()


    expect(Number(record.cashIncome)).toBeGreaterThanOrEqual(E2E.salePrice)
  })

  test("verificar que la caja del seed inicia con saldo correcto", async ({
    page,
  }) => {
    await loginAs(page)

    await page.goto("/cash")


    const branchFilter = page.locator("#cash-branch-filter")
    await expect(branchFilter).toBeVisible({ timeout: 15_000 })
    await branchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()


    await expect(page.getByText("Abierta", { exact: true })).toBeVisible({
      timeout: 10_000,
    })


    await expect(
      page.getByTitle(new RegExp(`^Bs\\s*${E2E.openingBalance}$`)),
    ).toBeVisible()
  })
})
