import { expect, test, type Page } from "@playwright/test"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { E2E, cleanupE2EData, seedE2EState } from "./e2e-fixtures"

/**
 * Flujo crítico de caja: abrir → vender → cerrar → verificar conciliación.
 *
 * El test cubre el ciclo completo de una sucursal:
 *   1. Abrir una nueva caja con saldo inicial
 *   2. Registrar una venta (afecta la caja abierta)
 *   3. Cerrar la caja con el conteo correcto
 *   4. Verificar que el saldo final es consistente
 *
 * Requisitos:
 *   - PostgreSQL local accesible desde DATABASE_URL (.env)
 *   - Ejecutar con: pnpm test:e2e:cash
 */
test.setTimeout(120_000)

async function gotoLoginPage(page: Page) {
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
  await expect(
    page.getByText("Vendedor E2E", { exact: true }).first(),
  ).toBeVisible({ timeout: 15_000 })
}

test.describe("flujo crítico de caja: ciclo completo", () => {
  test.describe.configure({ mode: "serial" })

  let branchId: string
  let userId: string
  let productId: string

  test.beforeEach(async () => {
    loadEnv({ path: resolve(process.cwd(), ".env") })
    const prisma = new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL } },
    })
    try {
      await cleanupE2EData(prisma)
      const state = await seedE2EState(prisma)
      branchId = state.branch.id
      userId = state.user.id
      productId = state.product.id
    } finally {
      await prisma.$disconnect()
    }
  })

  test("abrir caja → vender 1 producto → cerrar caja → verificar conciliación", async ({
    page,
  }) => {
    await loginAs(page)

    // ==========================================
    // PASO 1: Cerrar la caja del seed (que ya está abierta)
    // para poder abrir una nueva después
    // ==========================================
    await page.goto("/cash")

    // Filtrar por sucursal E2E
    const branchFilter = page.locator("#cash-branch-filter")
    await expect(branchFilter).toBeVisible({ timeout: 15_000 })
    await branchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()

    // Cerrar la caja existente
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

    // Esperar que la caja quede cerrada
    await expect(page.getByText("Cerrada", { exact: true })).toBeVisible({
      timeout: 15_000,
    })

    // ==========================================
    // PASO 2: Abrir una nueva caja
    // ==========================================
    const openBtn = page.getByRole("button", { name: "Nuevo Caja" }).first()
    await expect(openBtn).toBeVisible({ timeout: 10_000 })
    await openBtn.click()

    // Dialog de apertura
    await expect(page.getByRole("heading", { name: "Nueva Apertura de Caja" })).toBeVisible({
      timeout: 10_000,
    })

    // Seleccionar sucursal y saldo inicial
    await page.getByRole("combobox", { name: /Sucursal/ }).click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()
    const openingInput = page.getByRole("spinbutton", { name: "Saldo Inicial *" })
    await openingInput.fill(String(E2E.openingBalance))

    // Confirmar apertura
    await page.getByRole("button", { name: "Registrar", exact: true }).click()

    // Esperar que la caja quede abierta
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

    // ==========================================
    // PASO 3: Registrar una venta desde la UI
    // ==========================================
    await page.goto("/sales/new")
    await expect(
      page.getByRole("heading", { name: "Nueva Venta" }),
    ).toBeVisible({ timeout: 15_000 })

    // Seleccionar sucursal
    await page.getByRole("combobox", { name: /Sucursal/ }).click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()

    // Buscar y agregar producto
    const productCombobox = page.getByRole("combobox", {
      name: /Producto/,
    })
    await expect(productCombobox).toBeEnabled()
    await productCombobox.click()
    await page
      .getByPlaceholder("Nombre, código, marca, modelo...")
      .fill(E2E.productName)
    await page.getByRole("option", { name: /Producto E2E/ }).click()

    // Cliente no registrado
    await page.getByRole("switch", { name: "Cliente no registrado" }).click()
    await page.getByPlaceholder("Nombre del cliente").fill("Cliente Ciclo Caja")

    // Confirmar venta
    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })

    // Verificar que la venta se creó vía API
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

    // ==========================================
    // PASO 4: Cerrar la caja y verificar conciliación
    // ==========================================
    await page.goto("/cash")

    // Filtrar por sucursal
    const cashBranchFilter = page.locator("#cash-branch-filter")
    await expect(cashBranchFilter).toBeVisible({ timeout: 15_000 })
    await cashBranchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()

    // Hacer clic en "Cerrar"
    const closeBtn = page
      .getByRole("button", { name: "Cerrar", exact: true })
      .first()
    await expect(closeBtn).toBeVisible({ timeout: 10_000 })
    await closeBtn.click()

    await expect(
      page.getByText("Cierre de Caja", { exact: true }),
    ).toBeVisible()

    // Saldo esperado: apertura (100) + venta (10) = 110
    const expectedBalance = E2E.openingBalance + E2E.salePrice
    await page.locator("#finalCashCount").fill(String(expectedBalance))

    // Confirmar cierre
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

    // Esperar cierre
    await expect(page.getByText("Cerrada", { exact: true })).toBeVisible({
      timeout: 15_000,
    })

    // ==========================================
    // PASO 5: Verificar conciliación vía API
    // ==========================================
    const cashResponse = await page.request.get("/api/cash-records")
    expect(cashResponse.ok()).toBeTruthy()
    const records = (await cashResponse.json()) as any[]
    const record = records.find((r) => r.id === openedCashRecord.id)
    expect(record, "debe existir una caja cerrada").toBeTruthy()
    expect(Number(record.closingBalance)).toBe(expectedBalance)
    expect(record.closedAt).toBeTruthy()

    // Verificar que el income se registró
    expect(Number(record.cashIncome)).toBeGreaterThanOrEqual(E2E.salePrice)
  })

  test("verificar que la caja del seed inicia con saldo correcto", async ({
    page,
  }) => {
    await loginAs(page)

    await page.goto("/cash")

    // Filtrar por sucursal
    const branchFilter = page.locator("#cash-branch-filter")
    await expect(branchFilter).toBeVisible({ timeout: 15_000 })
    await branchFilter.click()
    await page.getByRole("option", { name: "Sucursal E2E" }).click()

    // Verificar que la caja abierta muestra el saldo de apertura
    await expect(page.getByText("Abierta", { exact: true })).toBeVisible({
      timeout: 10_000,
    })

    // El saldo de apertura debe estar visible
    await expect(
      page.getByTitle(new RegExp(`^Bs\\s*${E2E.openingBalance}$`)),
    ).toBeVisible()
  })
})
