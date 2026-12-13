import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { MobileInstallationVehicleProduct } from "../../lib/mobile-modules-api"
import type { MobileModuleRecord } from "./module-view-model"
import {
  buildMobileUsedProducts,
  getAvailableVehicleProducts,
  getMobileInstallationCompletionError,
  getMobileInstallationDateCounts,
  getMobileInstallationStatusStats,
  getMobileInstallationsForDate,
} from "./mobile-installations-view-model"

function installationRecord(
  id: string,
  source: Record<string, unknown>,
): MobileModuleRecord {
  return { id, source } as MobileModuleRecord
}

function vehicleProduct(
  productId: string,
  stock: number,
): MobileInstallationVehicleProduct {
  return {
    productId,
    stock,
    product: { id: productId, name: `Product ${productId}`, code: productId },
  } as MobileInstallationVehicleProduct
}

describe("mobile installations view model", () => {
  it("counts and filters installations by their scheduled date", () => {
    const records = [
      installationRecord("one", { scheduledAt: "2026-12-01T12:00:00.000Z" }),
      installationRecord("two", { installationScheduledAt: "2026-12-01T16:00:00.000Z" }),
      installationRecord("three", { date: "2026-12-02T12:00:00.000Z" }),
    ]

    const counts = getMobileInstallationDateCounts(records)
    assert.equal(counts.get("2026-12-01"), 2)
    assert.equal(counts.get("2026-12-02"), 1)
    assert.deepEqual(
      getMobileInstallationsForDate(records, "2026-12-01").map((record) => record.id),
      ["one", "two"],
    )
    assert.equal(getMobileInstallationsForDate(records, null), records)
  })

  it("normalizes statuses and summarizes a selected day", () => {
    const stats = getMobileInstallationStatusStats([
      installationRecord("one", { status: "scheduled" }),
      installationRecord("two", { installationStatus: "completed" }),
      installationRecord("three", { status: "cancelled" }),
    ])

    assert.deepEqual(stats, {
      pendiente: 0,
      programada: 1,
      "en-progreso": 0,
      completada: 1,
      cancelada: 1,
      sin_instalacion: 0,
    })
  })

  it("filters unavailable vehicle products and includes only requested quantities", () => {
    const products = [
      vehicleProduct("available-1", 4),
      vehicleProduct("unavailable", 0),
      vehicleProduct("available-2", 2),
    ]

    assert.deepEqual(
      getAvailableVehicleProducts(products).map((product) => product.productId),
      ["available-1", "available-2"],
    )
    assert.deepEqual(
      buildMobileUsedProducts(getAvailableVehicleProducts(products), {
        "available-1": 2,
        unavailable: 3,
      }),
      [
        {
          productId: "available-1",
          name: "Product available-1",
          code: "available-1",
          quantity: 2,
          price: 0,
        },
      ],
    )
  })

  it("validates installation products, technical-visit notes and session token", () => {
    const installation = installationRecord("installation-1", {
      serviceType: "installation",
    })
    const visit = installationRecord("visit-1", { serviceType: "technical_visit" })

    assert.equal(
      getMobileInstallationCompletionError({
        record: installation,
        usedProductCount: 0,
        notes: "",
        hasToken: true,
      }),
      "Selecciona al menos un producto utilizado.",
    )
    assert.equal(
      getMobileInstallationCompletionError({
        record: visit,
        usedProductCount: 0,
        notes: " ",
        hasToken: true,
      }),
      "Las notas son obligatorias para finalizar una visita técnica.",
    )
    assert.equal(
      getMobileInstallationCompletionError({
        record: visit,
        usedProductCount: 0,
        notes: "Diagnóstico completado",
        hasToken: false,
      }),
      "Inicia sesión nuevamente para finalizar la instalación.",
    )
    assert.equal(
      getMobileInstallationCompletionError({
        record: installation,
        usedProductCount: 1,
        notes: "",
        hasToken: true,
      }),
      null,
    )
  })
})