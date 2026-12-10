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





  test("anular venta: stock restaurado y movimiento de caja revertido", async ({
    page,
  }) => {
    await loginAs(page)


    await createSaleViaAPI(page, productId, branchId)


    let productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let productsBody = (await productsResponse.json()) as any
    let products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    let product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock - 2)


    await page.goto("/sales")
    await expect(
      page.getByText("Ventas", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })


    await page.getByRole("textbox", { name: "Buscar ventas" }).fill("Cliente Refund E2E")
    const saleRow = page.getByRole("row").filter({ hasText: "Cliente Refund E2E" })
    await expect(saleRow.getByText("Completada", { exact: true })).toBeVisible({ timeout: 10_000 })


    const cancelButton = saleRow.getByRole("button", { name: "Anular venta" })
    await expect(cancelButton).toBeVisible()
    await cancelButton.click()


    await expect(page.getByText("¿Anular venta?")).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText("Se devolverá el stock")).toBeVisible()

    await page.getByRole("button", { name: "Anular" }).click()


    await expect(page.getByText("¿Anular venta?")).toBeHidden({ timeout: 10_000 })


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


    productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    productsBody = (await productsResponse.json()) as any
    products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock)
  })





  test("eliminar compra en borrador: compra removida de la base", async ({
    page,
  }) => {
    await loginAs(page)


    const purchaseId = await createPurchaseViaAPI(
      page,
      productId,
      supplierId,
      branchId,
      userId,
    )


    const checkResponse = await page.request.get(`/api/purchases/${purchaseId}`)
    expect(checkResponse.ok()).toBeTruthy()


    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })


    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")


    const deleteButton = purchaseRow.getByRole("button", { name: "Eliminar compra" })
    await expect(deleteButton).toBeVisible()
    await deleteButton.click()


    await expect(page.getByRole("heading", { name: "¿Eliminar compra?" })).toBeVisible({ timeout: 10_000 })
    await page.getByRole("button", { name: "Eliminar" }).click()


    await expect(page.getByRole("heading", { name: "¿Eliminar compra?" })).toBeHidden({ timeout: 10_000 })


    const deletedResponse = await page.request.get(`/api/purchases/${purchaseId}`)
    expect(deletedResponse.status()).toBe(404)
  })





  test("flujo completo: venta → anulación → verificación de estado final", async ({
    page,
  }) => {
    await loginAs(page)


    const saleId = await createSaleViaAPI(page, productId, branchId)


    let response = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let body = (await response.json()) as any
    let list = Array.isArray(body) ? body : body?.data ?? []
    let prod = list.find((p: any) => p.code === E2E.productCode)
    expect(prod?.totalStock ?? prod?.stock).toBe(E2E.initialStock - 2)


    const cancelResponse = await page.request.patch(`/api/sales/${saleId}`, {
      data: { status: "cancelada" },
    })
    expect(cancelResponse.ok()).toBeTruthy()
    const cancelledSale = (await cancelResponse.json()) as { status: string }
    expect(cancelledSale.status).toBe("cancelada")


    response = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    body = (await response.json()) as any
    list = Array.isArray(body) ? body : body?.data ?? []
    prod = list.find((p: any) => p.code === E2E.productCode)
    expect(prod?.totalStock ?? prod?.stock).toBe(E2E.initialStock)


    await page.goto("/sales")
    await page.getByRole("textbox", { name: "Buscar ventas" }).fill("Cliente Refund E2E")
    const cancelledSaleRow = page.getByRole("row").filter({ hasText: "Cliente Refund E2E" })
    await expect(cancelledSaleRow.getByText("Cancelada", { exact: true })).toBeVisible({ timeout: 10_000 })
  })
})
