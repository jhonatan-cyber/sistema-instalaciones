import { expect, test, type Page } from "@playwright/test"
import { resolve } from "node:path"
import { config as loadEnv } from "dotenv"
import { PrismaClient } from "@prisma/client"
import { E2E, cleanupE2EData, seedE2EState } from "./e2e-fixtures"

/**
 * Flujo crítico de compras: recepción parcial y completa.
 *
 * Estrategia: la compra se crea vía API (setup), la recepción se hace
 * vía UI para cubrir el camino completo del usuario.
 *
 * Requisitos:
 *   - PostgreSQL local accesible desde DATABASE_URL (.env)
 *   - Ejecutar con: bun run test:e2e:purchases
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
 * Crea una compra en estado "borrador" vía API usando la sesión del navegador.
 */
async function createPurchaseViaAPI(
  page: Page,
  product: { id: string; name: string },
  supplierId: string,
  branchId: string,
  userId: string,
  quantity: number,
): Promise<string> {
  const response = await page.request.post("/api/purchases", {
    data: {
      date: new Date().toISOString(),
      supplierId,
      buyerUserId: userId,
      branchId,
      items: [
        {
          productId: product.id,
          quantity,
          price: E2E.purchasePrice,
          subtotal: quantity * E2E.purchasePrice,
        },
      ],
      subtotal: quantity * E2E.purchasePrice,
      tax: 0,
      total: quantity * E2E.purchasePrice,
      paymentMethod: "efectivo",
      notes: "Compra E2E para test de recepción",
      status: "borrador",
    },
  })
  expect(response.ok()).toBeTruthy()
  const purchase = (await response.json()) as { id: string }
  return purchase.id
}

test.describe("flujo crítico de compras: recepción", () => {
  test.describe.configure({ mode: "serial" })

  let branchId: string
  let userId: string
  let supplierId: string
  let productId: string
  let purchaseId: string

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
      supplierId = state.supplier.id
      productId = state.product.id
    } finally {
      await prisma.$disconnect()
    }
  })

  test("recepción parcial: recibir 2 de 5 unidades, verificar stock parcial", async ({
    page,
  }) => {
    await loginAs(page)

    // Crear compra de 5 unidades vía API
    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )

    // Navegar a compras
    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    // Buscar la compra por código
    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })

    // La compra debe aparecer con estado "Borrador"
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")

    // Hacer clic en el botón "Recibir" (PackageCheck icon)
    const receiveButton = purchaseRow.getByRole("button", { name: "Recibir compra" })
    await expect(receiveButton).toBeVisible()
    await receiveButton.click()

    // El diálogo de recepción debe abrirse
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })

    // Seleccionar modo parcial
    await page.getByRole("button", { name: "Recepción Parcial" }).click()

    // Ingresar cantidad parcial: 2 de 5
    const quantityInput = page.getByRole("spinbutton", {
      name: /Cantidad recibida/,
    })
    await quantityInput.fill("2")

    // Confirmar recepción parcial
    await page.getByRole("button", { name: "Marcar Parcial" }).click()

    // Esperar a que se cierre el diálogo
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })

    // Verificar que el stock se incrementó: 5 + 2 = 7
    const productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    expect(productsResponse.ok()).toBeTruthy()
    const productsBody = (await productsResponse.json()) as any
    const products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    const product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 2)

    // Verificar que la compra ahora tiene estado "parcial"
    const purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    expect(purchaseResponse.ok()).toBeTruthy()
    const purchases = (await purchaseResponse.json()) as any[]
    const purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("parcial")
  })

  test("recepción completa: recibir las 5 unidades, verificar stock final", async ({
    page,
  }) => {
    await loginAs(page)

    // Crear compra de 5 unidades vía API
    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )

    // Navegar a compras
    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    // Buscar la compra
    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")

    // Recibir
    const receiveButton = purchaseRow.getByRole("button", { name: "Recibir compra" })
    await expect(receiveButton).toBeVisible()
    await receiveButton.click()

    // Diálogo de recepción
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })

    // Modo "Recibir Todo" (default)
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Recibir Todo" })
      .last()
      .click()

    // Esperar a que se cierre
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })

    // Verificar stock: 5 + 5 = 10
    const productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    expect(productsResponse.ok()).toBeTruthy()
    const productsBody = (await productsResponse.json()) as any
    const products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    const product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 5)

    // Verificar estado "recibida"
    const purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    expect(purchaseResponse.ok()).toBeTruthy()
    const purchases = (await purchaseResponse.json()) as any[]
    const purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("recibida")
  })

  test("recepción parcial + completa: recibir 2 de 5, luego el resto", async ({
    page,
  }) => {
    await loginAs(page)

    // Crear compra de 5 unidades
    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )

    // --- PRIMERA RECEPCIÓN: parcial (2 unidades) ---
    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })

    // Recibir parcial
    await purchaseRow.getByRole("button", { name: "Recibir compra" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })
    await page.getByRole("button", { name: "Recepción Parcial" }).click()

    const quantityInput1 = page.getByRole("spinbutton", {
      name: /Cantidad recibida/,
    })
    await quantityInput1.fill("2")
    await page.getByRole("button", { name: "Marcar Parcial" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })

    // Verificar stock: 5 + 2 = 7
    let productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let productsBody = (await productsResponse.json()) as any
    let products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    let product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 2)

    // Verificar estado "parcial"
    let purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    let purchases = (await purchaseResponse.json()) as any[]
    let purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("parcial")

    // --- SEGUNDA RECEPCIÓN: completa (resto = 3 unidades) ---
    // Recargar la página para que aparezca el botón de recibir de nuevo
    await page.reload()
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    await expect(purchaseRow.getByText("Parcial", { exact: true })).toBeVisible({ timeout: 10_000 })

    // Recibir el resto
    await purchaseRow.getByRole("button", { name: "Recibir compra" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })

    // Cuando ya está en parcial, solo muestra "Recibir Todo" sin selector de modo
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Recibir Todo" })
      .last()
      .click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })

    // Verificar stock final: 5 + 2 + 3 = 10
    productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    productsBody = (await productsResponse.json()) as any
    products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 5)

    // Verificar estado final "recibida"
    purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    purchases = (await purchaseResponse.json()) as any[]
    purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("recibida")
  })
})
