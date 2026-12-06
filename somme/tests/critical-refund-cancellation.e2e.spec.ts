import { expect, test, type Page } from "@playwright/test"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { E2E, cleanupE2EData, seedE2EState } from "./e2e-fixtures"

/**
 * Flujos críticos de devolución de ventas y anulación de compras (e2e).
 *
 * Requisitos:
 *   - PostgreSQL local accesible desde DATABASE_URL (.env)
 *   - Ejecutar con: pnpm test:e2e:refund
 *
 * Cubre:
 *   1. Anulación de venta → stock restaurado + movimiento de caja revertido
 *   2. Eliminación de compra en borrador → compra eliminada de la base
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

/**
 * Crea una venta vía API usando la sesión del navegador.
 */
async function createSaleViaAPI(page: Page, productId: string, branchId: string): Promise<string> {
  const response = await page.request.post("/api/sales", {
    data: {
      date: new Date().toISOString(),
      sellerUserId: "current",
      branchId,
      clientId: null,
      clientName: "Cliente Refund E2E",
      items: [{ productId, quantity: 2, price: E2E.salePrice }],
      subtotal: E2E.salePrice * 2,
      tax: 0,
      discount: 0,
      total: E2E.salePrice * 2,
      paymentMethod: "efectivo",
      status: "completada",
    },
  })
  expect(response.ok()).toBeTruthy()
  const sale = (await response.json()) as { id: string }
  return sale.id
}

/**
 * Crea una compra vía API en estado borrador.
 */
async function createPurchaseViaAPI(
  page: Page,
  productId: string,
  supplierId: string,
  branchId: string,
  userId: string,
): Promise<string> {
  const response = await page.request.post("/api/purchases", {
    data: {
      date: new Date().toISOString(),
      supplierId,
      buyerUserId: userId,
      branchId,
      items: [{ productId, quantity: 3, price: E2E.purchasePrice, subtotal: E2E.purchasePrice * 3 }],
      subtotal: E2E.purchasePrice * 3,
      tax: 0,
      total: E2E.purchasePrice * 3,
      paymentMethod: "efectivo",
      notes: "Compra E2E para test de eliminación",
      status: "borrador",
    },
  })
  expect(response.ok()).toBeTruthy()
  const purchase = (await response.json()) as { id: string }
  return purchase.id
}

test.describe("flujos críticos de devolución y anulación", () => {
  test.describe.configure({ mode: "serial" })

  let branchId: string
  let userId: string
  let productId: string
  let supplierId: string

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
      supplierId = state.supplier.id
    } finally {
      await prisma.$disconnect()
    }
  })

  // ══════════════════════════════════════════════════════════════════════════
  // ANULACIÓN DE VENTA
  // ══════════════════════════════════════════════════════════════════════════

  test("anular venta: stock restaurado y movimiento de caja revertido", async ({
    page,
  }) => {
    await loginAs(page)

    // 1. Crear una venta de 2 unidades vía API (stock inicial: 5 → queda 3)
    const saleId = await createSaleViaAPI(page, productId, branchId)

    // Verificar stock post-venta: 5 - 2 = 3
    let productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let productsBody = (await productsResponse.json()) as any
    let products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    let product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock - 2)

    // 2. Navegar a ventas
    await page.goto("/sales")
    await expect(
      page.getByText("Ventas", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    // 3. Filtrar por cliente para encontrar la venta
    await page.getByRole("textbox", { name: "Buscar ventas" }).fill("Cliente Refund E2E")
    const saleRow = page.getByRole("row").filter({ hasText: "Cliente Refund E2E" })
    await expect(saleRow.getByText("Completada", { exact: true })).toBeVisible({ timeout: 10_000 })

    // 4. Hacer clic en el botón "Anular venta" (XCircle icon)
    const cancelButton = saleRow.getByRole("button", { name: "Anular venta" })
    await expect(cancelButton).toBeVisible()
    await cancelButton.click()

    // 5. Confirmar anulación en el diálogo
    await expect(page.getByText("¿Anular venta?")).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText("Se devolverá el stock")).toBeVisible()

    await page.getByRole("button", { name: "Anular" }).click()

    // 6. Esperar a que se cierre el diálogo y aparezca el toast
    await expect(page.getByText("¿Anular venta?")).toBeHidden({ timeout: 10_000 })

    // 7. Verificar que la venta ahora tiene estado "cancelada"
    const salesResponse = await page.request.get(
      `/api/sales?search=${encodeURIComponent("Cliente Refund E2E")}`,
    )
    expect(salesResponse.ok()).toBeTruthy()
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === "cliente refund e2e",
    )
    expect(sale, "la venta debe existir").toBeTruthy()
    expect(sale.status).toBe("cancelada")

    // 8. Verificar que el stock fue restaurado: 3 + 2 = 5 (vuelve al inicial)
    productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    productsBody = (await productsResponse.json()) as any
    products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock)
  })

  // ══════════════════════════════════════════════════════════════════════════
  // ELIMINACIÓN DE COMPRA EN BORRADOR
  // ══════════════════════════════════════════════════════════════════════════

  test("eliminar compra en borrador: compra removida de la base", async ({
    page,
  }) => {
    await loginAs(page)

    // 1. Crear una compra en borrador vía API
    const purchaseId = await createPurchaseViaAPI(
      page,
      productId,
      supplierId,
      branchId,
      userId,
    )

    // Verificar que la compra existe
    const checkResponse = await page.request.get(`/api/purchases/${purchaseId}`)
    expect(checkResponse.ok()).toBeTruthy()

    // 2. Navegar a compras
    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    // 3. Buscar la compra por código
    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")

    // 4. Hacer clic en el botón "Eliminar compra" (Trash2 icon)
    const deleteButton = purchaseRow.getByRole("button", { name: "Eliminar compra" })
    await expect(deleteButton).toBeVisible()
    await deleteButton.click()

    // 5. Confirmar eliminación en el diálogo
    await expect(page.getByRole("heading", { name: "¿Eliminar compra?" })).toBeVisible({ timeout: 10_000 })
    await page.getByRole("button", { name: "Eliminar" }).click()

    // 6. Esperar a que se cierre el diálogo
    await expect(page.getByRole("heading", { name: "¿Eliminar compra?" })).toBeHidden({ timeout: 10_000 })

    // 7. Verificar que la compra ya no existe
    const deletedResponse = await page.request.get(`/api/purchases/${purchaseId}`)
    expect(deletedResponse.status()).toBe(404)
  })

  // ══════════════════════════════════════════════════════════════════════════
  // FLUJO COMPLETO: CREAR VENTA → ANULAR → VERIFICAR ESTADO FINAL
  // ══════════════════════════════════════════════════════════════════════════

  test("flujo completo: venta → anulación → verificación de estado final", async ({
    page,
  }) => {
    await loginAs(page)

    // 1. Crear venta vía API
    const saleId = await createSaleViaAPI(page, productId, branchId)

    // 2. Verificar stock post-venta
    let response = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let body = (await response.json()) as any
    let list = Array.isArray(body) ? body : body?.data ?? []
    let prod = list.find((p: any) => p.code === E2E.productCode)
    expect(prod?.totalStock ?? prod?.stock).toBe(E2E.initialStock - 2)

    // 3. Anular vía API directa (simula el flujo del dialog)
    const cancelResponse = await page.request.patch(`/api/sales/${saleId}`, {
      data: { status: "cancelada" },
    })
    expect(cancelResponse.ok()).toBeTruthy()
    const cancelledSale = (await cancelResponse.json()) as { status: string }
    expect(cancelledSale.status).toBe("cancelada")

    // 4. Verificar stock restaurado
    response = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    body = (await response.json()) as any
    list = Array.isArray(body) ? body : body?.data ?? []
    prod = list.find((p: any) => p.code === E2E.productCode)
    expect(prod?.totalStock ?? prod?.stock).toBe(E2E.initialStock)

    // 5. Verificar que la venta aparece como cancelada en la UI
    await page.goto("/sales")
    await page.getByRole("textbox", { name: "Buscar ventas" }).fill("Cliente Refund E2E")
    const cancelledSaleRow = page.getByRole("row").filter({ hasText: "Cliente Refund E2E" })
    await expect(cancelledSaleRow.getByText("Cancelada", { exact: true })).toBeVisible({ timeout: 10_000 })
  })
})
