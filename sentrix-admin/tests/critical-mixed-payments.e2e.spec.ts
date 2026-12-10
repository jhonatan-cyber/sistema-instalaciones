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





async function setupSaleForm(page: Page) {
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
  await page.getByPlaceholder("Nombre del cliente").fill("Cliente Mixto E2E")


  await expect(
    page
      .getByRole("complementary", { name: "Total y confirmación de la venta" })
      .getByText(`Bs ${E2E.salePrice.toLocaleString("es-BO")}`, { exact: true })
      .last(),
  ).toBeVisible()
}

test.describe("pagos mixtos en ventas", () => {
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





  test("pago mixto 50/50: efectivo + transferencia, verificar payments[] en BD", async ({
    page,
  }) => {
    await loginAs(page)
    await setupSaleForm(page)


    const efectivoInput = page.getByTestId("payment-amount-efectivo")
    await efectivoInput.fill("5")


    const transferCheckbox = page.getByRole("checkbox", { name: /Transferencia/ })
    await transferCheckbox.check()

    const transferenciaInput = page.getByTestId("payment-amount-transferencia")

    await expect(transferenciaInput).not.toBeDisabled()
    await expect(transferenciaInput).toHaveValue("5")


    await expect(page.getByText("Completo", { exact: true })).toBeVisible()


    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const search = encodeURIComponent("Cliente Mixto E2E")
    const salesResponse = await page.request.get(`/api/sales?search=${search}`)
    expect(salesResponse.ok()).toBeTruthy()
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === "cliente mixto e2e",
    )

    expect(sale, "la venta mixta debe existir").toBeTruthy()
    expect(sale.status).toBe("completada")
    expect(sale.paymentMethod).toBe("mixto")
    expect(Number(sale.total)).toBe(E2E.salePrice)


    expect(sale.payments).toHaveLength(2)
    const efectivoPayment = sale.payments.find((p: any) => p.method === "efectivo")
    const transferPayment = sale.payments.find((p: any) => p.method === "transferencia")
    expect(efectivoPayment).toBeTruthy()
    expect(transferPayment).toBeTruthy()
    expect(Number(efectivoPayment.amount)).toBe(5)
    expect(Number(transferPayment.amount)).toBe(5)


    const sum = sale.payments.reduce((s: number, p: any) => s + Number(p.amount), 0)
    expect(sum).toBe(E2E.salePrice)
  })





  test("pago mixto 70/30: efectivo + QR con montos personalizados", async ({
    page,
  }) => {
    await loginAs(page)
    await setupSaleForm(page)


    const efectivoInput = page.getByTestId("payment-amount-efectivo")
    await efectivoInput.fill("7")


    const qrCheckbox = page.getByRole("checkbox", { name: /QR/ })
    await qrCheckbox.check()

    const qrInput = page.getByTestId("payment-amount-qr")
    await expect(qrInput).toHaveValue("3")

    await expect(page.getByText("Completo", { exact: true })).toBeVisible()


    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const search = encodeURIComponent("Cliente Mixto E2E")
    const salesResponse = await page.request.get(`/api/sales?search=${search}`)
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === "cliente mixto e2e",
    )

    expect(sale).toBeTruthy()
    expect(sale.paymentMethod).toBe("mixto")
    expect(sale.payments).toHaveLength(2)

    const efectivoPayment = sale.payments.find((p: any) => p.method === "efectivo")
    const qrPayment = sale.payments.find((p: any) => p.method === "qr")
    expect(Number(efectivoPayment.amount)).toBe(7)
    expect(Number(qrPayment.amount)).toBe(3)
  })





  test("pago triple: efectivo + tarjeta + QR, verificar desglose completo", async ({
    page,
  }) => {
    await loginAs(page)
    await setupSaleForm(page)


    const efectivoInput = page.getByTestId("payment-amount-efectivo")
    const tarjetaInput = page.getByTestId("payment-amount-tarjeta")
    await efectivoInput.fill("4")
    await page.getByRole("checkbox", { name: /Tarjeta/ }).check()
    await tarjetaInput.fill("3")

    await page.getByRole("checkbox", { name: /QR/ }).check()
    const qrInput = page.getByTestId("payment-amount-qr")
    await expect(qrInput).toHaveValue("3")

    await expect(page.getByText("Completo", { exact: true })).toBeVisible()


    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const search = encodeURIComponent("Cliente Mixto E2E")
    const salesResponse = await page.request.get(`/api/sales?search=${search}`)
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === "cliente mixto e2e",
    )

    expect(sale).toBeTruthy()
    expect(sale.paymentMethod).toBe("mixto")
    expect(sale.payments).toHaveLength(3)

    const efectivo = sale.payments.find((p: any) => p.method === "efectivo")
    const tarjeta = sale.payments.find((p: any) => p.method === "tarjeta")
    const qr = sale.payments.find((p: any) => p.method === "qr")

    expect(Number(efectivo.amount)).toBe(4)
    expect(Number(tarjeta.amount)).toBe(3)
    expect(Number(qr.amount)).toBe(3)


    const sum = sale.payments.reduce((s: number, p: any) => s + Number(p.amount), 0)
    expect(sum).toBe(E2E.salePrice)


    const productsResponse = await page.request.get(
      `/api/products?search=${E2E.productCode}&grouped=true`,
    )
    const productsBody = (await productsResponse.json()) as any
    const products = Array.isArray(productsBody) ? productsBody : productsBody?.data ?? []
    const product = products.find((p: any) => p.code === E2E.productCode)
    expect(product?.totalStock ?? product?.stock).toBe(E2E.initialStock - 1)
  })





  test("vuelto: efectivo puro con monto recibido mayor al total", async ({
    page,
  }) => {
    await loginAs(page)
    await setupSaleForm(page)



    const cashTendered = page.locator("#cash-tendered")
    await expect(cashTendered).toHaveValue("10")


    await expect(page.getByRole("status", { name: "Cambio: Bs 0" })).toBeVisible()


    await cashTendered.clear()
    await cashTendered.fill("15")


    await expect(page.getByRole("status", { name: "Cambio: Bs 5" })).toBeVisible()


    await page.getByRole("button", { name: "Confirmar Venta" }).click()
    await expect(page).toHaveURL(/\/sales(?:\?.*)?$/, { timeout: 15_000 })


    const search = encodeURIComponent("Cliente Mixto E2E")
    const salesResponse = await page.request.get(`/api/sales?search=${search}`)
    const sales = (await salesResponse.json()) as any[]
    const sale = sales.find(
      (s) => s.clientName?.toLowerCase() === "cliente mixto e2e",
    )

    expect(sale).toBeTruthy()
    expect(sale.paymentMethod).toBe("efectivo")

    expect(sale.payments).toHaveLength(1)
    expect(sale.payments[0].method).toBe("efectivo")
    expect(Number(sale.payments[0].amount)).toBe(E2E.salePrice)
  })
})
