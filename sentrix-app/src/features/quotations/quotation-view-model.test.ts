import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  calculateQuotationStats,
  calculateQuotationTotals,
  filterQuotations,
  getEffectiveQuotationStatus,
  getQuotationWizardStepError,
  sanitizeQuotationNumberInput,
} from "./quotation-view-model"
import type { MobileQuotation } from "../../types/mobile"

const quotations: MobileQuotation[] = [
  {
    id: "quotation-active",
    date: "2026-12-05",
    clientId: "client-1",
    clientName: "Ana Pérez",
    clientPhone: "70000000",
    sellerUserId: "user-1",
    sellerName: "Luis Flores",
    items: [{ id: "item-1", productId: "product-1", productName: "Equipo", quantity: 2, price: 50, subtotal: 100 }],
    subtotal: 100,
    tax: 0,
    discount: 0,
    shippingCost: 0,
    installationCost: 0,
    iva: 0,
    installationDetail: null,
    notes: null,
    total: 100,
    validUntil: "2026-12-10",
    status: "activa",
    convertedToSaleId: null,
    createdAt: "2026-12-05",
  },
  {
    id: "quotation-expired",
    date: "2026-11-30",
    clientId: null,
    clientName: "Cliente anterior",
    clientPhone: "",
    sellerUserId: "user-2",
    sellerName: "María Rojas",
    items: [],
    subtotal: 50,
    tax: 0,
    discount: 0,
    shippingCost: 0,
    installationCost: 0,
    iva: 0,
    installationDetail: null,
    notes: null,
    total: 50,
    validUntil: "2026-12-01",
    status: "vencida",
    convertedToSaleId: null,
    createdAt: "2026-11-30",
  },
  {
    id: "quotation-converted",
    date: "2026-12-03",
    clientId: null,
    clientName: "Tienda Central",
    clientPhone: "",
    sellerUserId: "user-3",
    sellerName: "Pedro Soliz",
    items: [],
    subtotal: 200,
    tax: 0,
    discount: 0,
    shippingCost: 0,
    installationCost: 0,
    iva: 0,
    installationDetail: null,
    notes: null,
    total: 200,
    validUntil: "2026-12-20",
    status: "convertida",
    convertedToSaleId: "sale-1",
    createdAt: "2026-12-03",
  },
]

describe("quotation view model", () => {
  it("calculates item, shipping, installation, tax, discount, and total consistently with ERP", () => {
    assert.deepEqual(
      calculateQuotationTotals(
        [{ quantity: 2, price: 50 }, { quantity: 1, price: 20 }],
        { discount: 5, shippingCost: 10, installationCost: 5, iva: 10 },
      ),
      { subtotal: 120, tax: 13.5, total: 143.5 },
    )
  })

  it("filters by status, inclusive date ranges, and case-insensitive text", () => {
    assert.deepEqual(
      filterQuotations(quotations, { search: "ANA", status: "activa", dateFrom: "2026-12-05", dateTo: "2026-12-05" }, "2026-12-05")
        .map(({ id }) => id),
      ["quotation-active"],
    )
    assert.deepEqual(
      filterQuotations(quotations, { search: "", status: "vencida", dateFrom: null, dateTo: null }, "2026-12-05")
        .map(({ id }) => id),
      ["quotation-expired"],
    )
    assert.deepEqual(
      filterQuotations(quotations, { search: "", status: "all", dateFrom: "2026-12-03", dateTo: "2026-12-05" }, "2026-12-05")
        .map(({ id }) => id),
      ["quotation-active", "quotation-converted"],
    )
  })

  it("derives expired and sold statuses from validity dates and sale links", () => {
    assert.equal(getEffectiveQuotationStatus(quotations[0], "2026-12-10"), "activa")
    assert.equal(getEffectiveQuotationStatus(quotations[0], "2026-12-11"), "vencida")
    assert.equal(getEffectiveQuotationStatus({
      ...quotations[0],
      convertedToSaleId: "sale-2",
      validUntil: "2026-12-01",
    }, "2026-12-05"), "vendida")
  })

  it("filters quotations by their effective status", () => {
    const activeButExpired = { ...quotations[0], id: "quotation-expired-active", validUntil: "2026-12-01" }
    assert.deepEqual(
      filterQuotations([...quotations, activeButExpired], { search: "", status: "vencida", dateFrom: null, dateTo: null }, "2026-12-05")
        .map(({ id }) => id),
      ["quotation-expired", "quotation-expired-active"],
    )
    assert.deepEqual(
      filterQuotations(quotations, { search: "", status: "vendida", dateFrom: null, dateTo: null }, "2026-12-05")
        .map(({ id }) => id),
      ["quotation-converted"],
    )
  })

  it("counts active, expired, and sold quotations by their effective status", () => {
    const activeButExpired = { ...quotations[0], id: "quotation-expired-active", validUntil: "2026-12-01" }
    assert.deepEqual(calculateQuotationStats([...quotations, activeButExpired], "2026-12-05"), {
      total: 4,
      active: 1,
      expired: 2,
      sold: 1,
      totalValue: 450,
    })
  })

  it("validates products before advancing and date and amounts before saving", () => {
    const draft = {
      clientId: "client-1",
      clientName: "Ana Pérez",
      isManualClient: false,
      validUntil: "2026-12-20",
      items: [{ productName: "Servicio", quantity: "1", price: "50" }],
      discount: "0",
      shippingCost: "0",
      installationCost: "0",
      iva: "0",
    }

    assert.equal(getQuotationWizardStepError(0, draft), null)
    assert.equal(getQuotationWizardStepError(1, { ...draft, items: [] }), "Agrega al menos un producto a la cotización.")
    assert.equal(getQuotationWizardStepError(1, { ...draft, items: [{ ...draft.items[0], quantity: "0" }] }), "La cantidad debe ser un número entero mayor a cero.")
    assert.equal(getQuotationWizardStepError(2, { ...draft, validUntil: "2026-02-30" }), "Ingresa una fecha válida con formato AAAA-MM-DD.")
    assert.equal(getQuotationWizardStepError(2, { ...draft, iva: "101" }), "Revisa los cargos, el descuento y el porcentaje de IVA.")
    assert.equal(getQuotationWizardStepError(2, { ...draft, discount: "51" }), "El total de la cotización no puede ser negativo.")
  })

  it("does not allow a quotation validity date before today", () => {
    const draft = {
      clientId: "client-1",
      clientName: "Ana Pérez",
      isManualClient: false,
      validUntil: "2026-12-04",
      items: [{ productName: "Servicio", quantity: "1", price: "50" }],
      discount: "0",
      shippingCost: "0",
      installationCost: "0",
      iva: "0",
    }

    assert.equal(
      getQuotationWizardStepError(2, draft, "2026-12-05"),
      "La fecha de validez no puede ser anterior a hoy.",
    )
    assert.equal(getQuotationWizardStepError(2, { ...draft, validUntil: "2026-12-05" }, "2026-12-05"), null)
  })

  it("requires a selected client or a non-empty manual client name", () => {
    const draft = {
      clientId: null,
      clientName: "",
      isManualClient: false,
      validUntil: "2026-12-20",
      items: [{ productName: "Servicio", quantity: "1", price: "50" }],
      discount: "0",
      shippingCost: "0",
      installationCost: "0",
      iva: "0",
    }

    assert.equal(getQuotationWizardStepError(0, { ...draft, clientId: "client-1" }), null)
    assert.equal(getQuotationWizardStepError(0, draft), "Selecciona un cliente registrado o ingresa el nombre del cliente.")
    assert.equal(getQuotationWizardStepError(0, { ...draft, isManualClient: true }), "Ingresa el nombre del cliente.")
    assert.equal(getQuotationWizardStepError(0, { ...draft, isManualClient: true, clientName: "Cliente nuevo" }), null)
  })

  it("keeps quotation quantities and prices numeric while allowing one decimal separator for prices", () => {
    assert.equal(sanitizeQuotationNumberInput("2a.5"), "25")
    assert.equal(sanitizeQuotationNumberInput("12,50", true), "12.50")
    assert.equal(sanitizeQuotationNumberInput("1.2.3", true), "1.23")
  })
})