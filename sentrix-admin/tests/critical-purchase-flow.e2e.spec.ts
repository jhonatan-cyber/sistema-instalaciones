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


    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )


    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })


    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })


    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")


    const receiveButton = purchaseRow.getByRole("button", { name: "Recibir compra" })
    await expect(receiveButton).toBeVisible()
    await receiveButton.click()


    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })


    await page.getByRole("button", { name: "Recepción Parcial" }).click()


    const quantityInput = page.getByRole("spinbutton", {
      name: /Cantidad recibida/,
    })
    await quantityInput.fill("2")


    await page.getByRole("button", { name: "Marcar Parcial" }).click()


    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })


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


    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )


    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })


    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForLoadState("networkidle")


    const receiveButton = purchaseRow.getByRole("button", { name: "Recibir compra" })
    await expect(receiveButton).toBeVisible()
    await receiveButton.click()


    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })


    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Recibir Todo" })
      .last()
      .click()


    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })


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


    purchaseId = await createPurchaseViaAPI(
      page,
      { id: productId, name: E2E.productName },
      supplierId,
      branchId,
      userId,
      5,
    )


    await page.goto("/purchases")
    await expect(
      page.getByText("Compras", { exact: false }).first(),
    ).toBeVisible({ timeout: 15_000 })

    const purchaseCode = purchaseId.slice(0, 8)
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    const purchaseRow = page.getByRole("row").filter({ hasText: purchaseCode })
    await expect(purchaseRow.getByText("Borrador", { exact: true })).toBeVisible({ timeout: 10_000 })


    await purchaseRow.getByRole("button", { name: "Recibir compra" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })
    await page.getByRole("button", { name: "Recepción Parcial" }).click()

    const quantityInput1 = page.getByRole("spinbutton", {
      name: /Cantidad recibida/,
    })
    await quantityInput1.fill("2")
    await page.getByRole("button", { name: "Marcar Parcial" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })


    let productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    let productsBody = (await productsResponse.json()) as any
    let products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    let product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 2)


    let purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    let purchases = (await purchaseResponse.json()) as any[]
    let purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("parcial")



    await page.reload()
    await page.getByPlaceholder("Buscar por proveedor, código, notas...").first().fill(purchaseCode)
    await expect(purchaseRow.getByText("Parcial", { exact: true })).toBeVisible({ timeout: 10_000 })


    await purchaseRow.getByRole("button", { name: "Recibir compra" }).click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeVisible({ timeout: 10_000 })


    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Recibir Todo" })
      .last()
      .click()
    await expect(page.getByRole("heading", { name: "Recibir Compra" })).toBeHidden({ timeout: 10_000 })


    productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    productsBody = (await productsResponse.json()) as any
    products = Array.isArray(productsBody)
      ? productsBody
      : productsBody?.data ?? []
    product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock + 5)


    purchaseResponse = await page.request.get(
      `/api/purchases?search=${purchaseCode}`,
    )
    purchases = (await purchaseResponse.json()) as any[]
    purchase = purchases.find((p) => p.id === purchaseId)
    expect(purchase?.status).toBe("recibida")
  })
})
