import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  calculatePurchaseStats,
  filterPurchases,
  getPurchaseBranchProduct,
  getPurchaseStatusLabel,
  getRemainingPurchaseQuantity,
  normalizePurchaseStatus,
} from "./purchase-view-model"
import type { MobileProduct, MobilePurchase } from "../../types/mobile"

const purchases: MobilePurchase[] = [
  {
    id: "purchase-1",
    date: "2026-12-05T12:00:00.000Z",
    status: "pendiente",
    supplierId: "supplier-1",
    supplier: { id: "supplier-1", name: "Cámaras Andinas", phone: "70000000", company: null },
    buyerUserId: "buyer-1",
    branchId: "branch-1",
    branch: { id: "branch-1", name: "Central" },
    items: [{ id: "item-1", productId: "product-1", productName: "Cámara analógica", quantity: 3, receivedQuantity: 1, price: "10", subtotal: "30" }],
    subtotal: "30",
    tax: "0",
    total: "30",
    paymentMethod: "efectivo",
    notes: "Entrega urgente",
  },
  {
    id: "purchase-2",
    date: "2026-11-01T12:00:00.000Z",
    status: "finalizado",
    supplierId: "supplier-2",
    supplier: { id: "supplier-2", name: "Otro proveedor", phone: "70000001", company: null },
    buyerUserId: "buyer-1",
    branchId: "branch-1",
    items: [],
    subtotal: 50,
    tax: 0,
    total: 50,
    paymentMethod: "qr",
  },
]

describe("purchase-view-model", () => {
  it("normalizes legacy purchase statuses for labels and filters", () => {
    assert.equal(normalizePurchaseStatus("pendiente"), "borrador")
    assert.equal(normalizePurchaseStatus("cancelada"), "anulada")
    assert.equal(normalizePurchaseStatus("finalizado"), "pagada")
    assert.equal(getPurchaseStatusLabel("finalizado"), "Pagada")
    assert.deepEqual(filterPurchases(purchases, { search: "", status: "borrador", date: "all" }).map(({ id }) => id), ["purchase-1"])
    assert.deepEqual(filterPurchases(purchases, { search: "", status: "pendiente", date: "all" }).map(({ id }) => id), ["purchase-1"])
  })

  it("searches purchase supplier, product and notes without accents", () => {
    assert.deepEqual(filterPurchases(purchases, { search: "camara analogica", status: "all", date: "all" }).map(({ id }) => id), ["purchase-1"])
    assert.deepEqual(filterPurchases(purchases, { search: "ENTREGA URGENTE", status: "all", date: "all" }).map(({ id }) => id), ["purchase-1"])
  })

  it("calculates real stats and received quantities", () => {
    assert.deepEqual(calculatePurchaseStats(purchases), { total: 2, completed: 1, pending: 1, totalAmount: 80 })
    assert.equal(getRemainingPurchaseQuantity(5, 2), 3)
    assert.equal(getRemainingPurchaseQuantity(5, 8), 0)
  })

  it("selects a product only from the branch version matching the purchase branch", () => {
    const product: MobileProduct = {
      id: "catalog-1",
      name: "Cámara",
      stock: 0,
      branchProducts: [
        { id: "branch-product-1", branchId: "branch-1", stock: 5, purchasePrice: 42 },
        { id: "branch-product-2", branchId: "branch-2", stock: 8, purchasePrice: 40 },
      ],
    }
    assert.equal(getPurchaseBranchProduct(product, "branch-1")?.id, "branch-product-1")
    assert.equal(getPurchaseBranchProduct(product, "branch-3"), null)
  })

  it("uses calendar-based date ranges in Bolivia", () => {
    const now = new Date("2026-12-05T12:00:00.000Z")
    assert.deepEqual(filterPurchases(purchases, { search: "", status: "all", date: "thisMonth", now }).map(({ id }) => id), ["purchase-1"])
    assert.deepEqual(filterPurchases(purchases, { search: "", status: "all", date: "lastMonth", now }).map(({ id }) => id), ["purchase-2"])
  })
})