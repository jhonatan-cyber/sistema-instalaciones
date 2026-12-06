// @ts-expect-error Bun provides the test module at runtime; app TypeScript omits Bun ambient types.
import { describe, expect, it } from "bun:test"
import { normalizeModuleRecords } from "./module-view-model"
import {
  buildMobileModuleMutation,
  getInitialModuleFormValues,
  getModuleFormFields,
  getModuleFormOptionSources,
} from "./module-mutations"
import {
  deleteMobileReportSchedule,
  getMobileModuleEndpoint,
  getMobileModuleData,
  getMobileModuleFormOptions,
  mapMobileModuleProductOption,
  saveMobileModuleData,
  updateMobileReportSchedule,
} from "../../lib/mobile-modules-api"

describe("mobile module form catalogs", () => {
  it("maps payroll settings to the protected create and update endpoints", () => {
    expect(buildMobileModuleMutation("payroll-settings", "create", undefined, {
      userId: "employee-1",
      salaryType: "monthly",
      baseSalary: "2500",
      hourlyRate: "0",
      standardHoursPerDay: "8",
      standardDaysPerWeek: "5",
      overtimeEnabled: "true",
      overtimeMultiplier: "1.5",
      salesCommissionRate: "2",
      installCommissionRate: "0",
      taxRate: "0",
      socialSecurityRate: "0",
      transportAllowance: "100",
      foodAllowance: "50",
    })).toEqual({
      path: "/api/payroll-settings",
      method: "POST",
      body: {
        userId: "employee-1",
        salaryType: "monthly",
        baseSalary: 2500,
        hourlyRate: 0,
        standardHoursPerDay: 8,
        standardDaysPerWeek: 5,
        overtimeEnabled: true,
        overtimeMultiplier: 1.5,
        salesCommissionRate: 2,
        installCommissionRate: 0,
        taxRate: 0,
        socialSecurityRate: 0,
        transportAllowance: 100,
        foodAllowance: 50,
      },
    })

    expect(buildMobileModuleMutation("payroll-settings", "edit", "employee-1", {
      baseSalary: "2750",
      overtimeEnabled: "false",
    })).toMatchObject({
      path: "/api/payroll-settings/employee-1",
      method: "PATCH",
      body: { baseSalary: 2750, overtimeEnabled: false },
    })
  })

  it("rejects payroll settings outside the backend validation range", () => {
    expect(() => buildMobileModuleMutation("payroll-settings", "edit", "employee-1", {
      baseSalary: "-1",
    })).toThrow("El campo baseSalary no puede ser negativo.")
    expect(() => buildMobileModuleMutation("payroll-settings", "edit", "employee-1", {
      standardDaysPerWeek: "2.5",
    })).toThrow("Los días por semana deben ser un número entero.")
    expect(() => buildMobileModuleMutation("payroll-settings", "edit", "employee-1", {
      overtimeMultiplier: "0.5",
    })).toThrow("El multiplicador de horas extra debe ser al menos 1.")
  })

  it("points administrative read-only modules to their protected APIs", () => {
    expect(getMobileModuleEndpoint("audit-events")).toBe("/api/audit/events?page=1&limit=100")
    expect(getMobileModuleEndpoint("system-health")).toBe("/api/health-prod")
    expect(getMobileModuleEndpoint("reconciliation")).toMatch(/^\/api\/reconciliation\/daily\?date=\d{4}-\d{2}-\d{2}$/)
    expect(getModuleFormFields("audit-events", "edit")).toEqual([])
  })
  it("marks branch, user, and product references for catalog selection", () => {
    const transferFields = getModuleFormFields("inventory-transfers", "create")
    const withdrawalFields = getModuleFormFields("withdrawals", "create")

    expect(transferFields.find((field) => field.name === "fromBranchId")?.type).toBe("branch")
    expect(transferFields.find((field) => field.name === "items")?.productIdField).toBe("catalogProductId")
    expect(withdrawalFields.find((field) => field.name === "userId")?.type).toBe("user")
    expect(withdrawalFields.find((field) => field.name === "products")?.type).toBe("product-list")
    expect(getModuleFormOptionSources(transferFields)).toEqual(["branches", "products"])
  })

  it("loads selectors for linked sales, vehicles, quotations, and installation kits", () => {
    const commissionFields = getModuleFormFields("commissions", "create")
    const installationFields = getModuleFormFields("installations", "create")
    const vehicleProductFields = getModuleFormFields("products-vehicles", "create")
    const quoteRequestFields = getModuleFormFields("store-quote-requests", "edit")

    expect(commissionFields.find((field) => field.name === "saleId")?.type).toBe("sale")
    expect(installationFields.find((field) => field.name === "vehicleId")?.type).toBe("vehicle")
    expect(installationFields.find((field) => field.name === "kits")?.type).toBe("kit-list")
    expect(vehicleProductFields.find((field) => field.name === "vehicleId")?.type).toBe("vehicle")
    expect(quoteRequestFields.find((field) => field.name === "quotationId")?.type).toBe("quotation")
    expect(getModuleFormOptionSources(installationFields)).toEqual(["sales", "vehicles", "users", "kits"])
  })

  it("loads related entity options from their protected APIs", async () => {
    const previousBaseUrl = process.env.EXPO_PUBLIC_API_URL
    const previousFetch = globalThis.fetch
    const requests: string[] = []
    process.env.EXPO_PUBLIC_API_URL = "https://somme.test"
    globalThis.fetch = async (input) => {
      const url = new URL(String(input))
      requests.push(`${url.pathname}${url.search}`)
      const payload = url.pathname === "/api/mobile/v1/sales"
        ? { data: [{ id: "sale-1", date: "2026-04-04", clientName: "Ana", total: 25, paymentMethod: "cash", status: "completed" }], pagination: { totalPages: 1 } }
        : url.pathname === "/api/vehicles"
          ? [{ id: "vehicle-active", placa: "ABC123", activo: true }, { id: "vehicle-inactive", placa: "XYZ987", activo: false }]
          : url.pathname === "/api/quotations"
            ? [{ id: "quote-1", date: "2026-04-03", clientName: "Luis", total: 50, status: "activa" }]
            : { kits: [{ id: "kit-active", name: "Kit activo", status: "active" }, { id: "kit-inactive", name: "Kit inactivo", status: "inactive" }], pagination: { pages: 1 } }
      return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    try {
      const [sales, vehicles, quotations, kits] = await Promise.all([
        getMobileModuleFormOptions("session-token", "sales"),
        getMobileModuleFormOptions("session-token", "vehicles"),
        getMobileModuleFormOptions("session-token", "quotations"),
        getMobileModuleFormOptions("session-token", "kits"),
      ])

      expect(sales).toEqual([{ value: "sale-1", label: "Ana · 2026-04-04 · 25" }])
      expect(vehicles).toEqual([{ value: "vehicle-active", label: "ABC123" }])
      expect(quotations).toEqual([{ value: "quote-1", label: "Luis · 2026-04-03 · 50" }])
      expect(kits).toEqual([{ value: "kit-active", label: "Kit activo" }])
      expect(requests).toEqual([
        "/api/mobile/v1/sales?page=1&limit=100",
        "/api/vehicles",
        "/api/quotations",
        "/api/installation-kits?page=1&limit=100",
      ])
    } finally {
      globalThis.fetch = previousFetch
      if (previousBaseUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
      else process.env.EXPO_PUBLIC_API_URL = previousBaseUrl
    }
  })

  it("keeps selected branch and catalog product IDs in transfer payloads", () => {
    const mutation = buildMobileModuleMutation("inventory-transfers", "create", undefined, {
      fromBranchId: "branch-from",
      toBranchId: "branch-to",
      items: JSON.stringify([{ catalogProductId: "catalog-product", quantity: 2 }]),
      notes: "",
    })

    expect(mutation.body.fromBranchId).toBe("branch-from")
    expect(mutation.body.toBranchId).toBe("branch-to")
    expect(mutation.body.items).toEqual([{ catalogProductId: "catalog-product", quantity: 2 }])
  })

  it("maps grouped products to the branch row or shared catalog ID as required", () => {
    const product = {
      id: "primary-product",
      name: "Producto",
      catalogProductId: "catalog-product",
      stock: 5,
      branchProducts: [{ id: "branch-product", branchId: "branch-2", stock: 5 }],
    }

    expect(mapMobileModuleProductOption(product, "branch-2").value).toBe("branch-product")
    expect(mapMobileModuleProductOption(product, "branch-2", "catalogProductId").value).toBe("catalog-product")
    expect(mapMobileModuleProductOption(product).value).toBe("primary-product")
  })

  it("serializes multiple selected users and singular user selections as IDs", () => {
    const vehicleMutation = buildMobileModuleMutation("vehicles", "create", undefined, {
      placa: "ABC123",
      marca: "Marca",
      modelo: "Modelo",
      operatorIds: "user-one, user-two",
    })
    const commissionMutation = buildMobileModuleMutation("commissions", "create", undefined, {
      userId: "commission-user",
      saleId: "sale-1",
      amount: "10",
    })

    expect(vehicleMutation.body.operatorIds).toEqual(["user-one", "user-two"])
    expect(commissionMutation.body.userId).toBe("commission-user")
  })

  it("preserves product lists for editing and rejects empty required lists", () => {
    const initialValues = getInitialModuleFormValues("withdrawals", "edit", {
      products: [{ productId: "existing-product", quantity: 3 }],
    })

    expect(JSON.parse(initialValues.products)).toEqual([{ productId: "existing-product", quantity: 3 }])
    expect(() => buildMobileModuleMutation("inventory-transfers", "create", undefined, {
      fromBranchId: "branch-from",
      toBranchId: "branch-to",
      items: "[]",
    })).toThrow("Cada producto transferido")
  })

  it("keeps selected product and recipient IDs in withdrawal payloads", () => {
    const mutation = buildMobileModuleMutation("withdrawals", "create", undefined, {
      userId: "recipient-user",
      branchId: "branch-1",
      reason: "Entrega",
      products: JSON.stringify([{ productId: "product-1", quantity: 1 }]),
    })

    expect(mutation.body.userId).toBe("recipient-user")
    expect(mutation.body.branchId).toBe("branch-1")
    expect(mutation.body.products).toEqual([{ productId: "product-1", quantity: 1 }])
  })

  it("serializes linked installation records and kit quantities", () => {
    const mutation = buildMobileModuleMutation("installations", "create", undefined, {
      scheduledAt: "2026-04-04",
      clientName: "Ana",
      saleId: "sale-1",
      vehicleId: "vehicle-1",
      kits: JSON.stringify([{ kitId: "kit-1", quantity: 2 }]),
    })

    expect(mutation.body.saleId).toBe("sale-1")
    expect(mutation.body.vehicleId).toBe("vehicle-1")
    expect(mutation.body.kits).toEqual([{ kitId: "kit-1", quantity: 2 }])
  })

  it("rejects an incomplete installation kit selection", () => {
    expect(() => buildMobileModuleMutation("installations", "create", undefined, {
      scheduledAt: "2026-04-04",
      clientName: "Ana",
      kits: JSON.stringify([{ kitId: "", quantity: 1 }]),
    })).toThrow("Cada kit debe incluir una selección")
  })

  it("maps payroll calculation, generation, payment, and export to existing endpoints", () => {
    expect(buildMobileModuleMutation("payrolls", "calculate", undefined, {
      userId: "employee-1",
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
    })).toEqual({
      path: "/api/payrolls/calculate-from-attendance",
      method: "POST",
      body: { userId: "employee-1", periodStart: "2026-12-01", periodEnd: "2026-12-31" },
    })

    expect(buildMobileModuleMutation("payrolls", "generate", undefined, {
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
      userIds: "",
      bonuses: "0",
      deductions: "0",
    }).body).toEqual({ periodStart: "2026-12-01", periodEnd: "2026-12-31", userIds: undefined, bonuses: 0, deductions: 0 })

    expect(buildMobileModuleMutation("payrolls", "payment", "payroll-1", {
      paymentMethod: "bank_transfer",
      paymentDate: "2026-12-31",
    })).toEqual({
      path: "/api/payrolls/payroll-1/payment",
      method: "POST",
      body: { paymentMethod: "bank_transfer", paymentDate: "2026-12-31" },
    })
    expect(buildMobileModuleMutation("payrolls", "export", undefined, {}).path).toBe("/api/payrolls/export")
  })

  it("maps attendance administration to the protected attendance API", () => {
    expect(buildMobileModuleMutation("attendance-management", "create", undefined, {
      userId: "employee-1",
      date: "2026-12-05",
      status: "late",
      checkIn: "2026-12-05T08:30:00",
      notes: "Transporte",
    })).toEqual({
      path: "/api/attendances",
      method: "POST",
      body: {
        userId: "employee-1",
        date: "2026-12-05",
        status: "late",
        checkIn: "2026-12-05T08:30:00",
        checkOut: null,
        notes: "Transporte",
        location: null,
      },
    })
    expect(buildMobileModuleMutation("attendance-management", "edit", "attendance-1", {
      status: "present",
      checkIn: "",
    })).toMatchObject({
      path: "/api/attendances/attendance-1",
      method: "PATCH",
      body: { status: "present", checkIn: null, checkOut: null },
    })
  })

  it("loads analytics and scheduled reports, then submits schedule writes", async () => {
    const previousBaseUrl = process.env.EXPO_PUBLIC_API_URL
    const previousFetch = globalThis.fetch
    const requests: { path: string; method: string; body: unknown }[] = []
    process.env.EXPO_PUBLIC_API_URL = "https://somme.test"
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input))
      const method = init?.method ?? "GET"
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined
      requests.push({ path: `${url.pathname}${url.search}`, method, body })
      const response = url.pathname === "/api/reports/analytics"
        ? { customerRetention: 0.75 }
        : url.pathname === "/api/reports/runs" && method === "GET"
          ? [{ id: "run-1", filename: "report.xlsx", downloadUrl: "/api/reports/runs/run-1/download" }]
        : url.pathname === "/api/reports/schedules" && method === "GET"
          ? [{
              id: "schedule-1",
              name: "Resumen semanal",
              reportType: "sales",
              frequency: "weekly",
              deliveryEmail: null,
              enabled: true,
              nextRunAt: "2026-12-12T07:00:00.000Z",
              lastRunAt: null,
              lastStatus: null,
            }]
          : { ok: true }
      return new Response(JSON.stringify(response), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    try {
      const data = await getMobileModuleData("session-token", "reports")
      const records = normalizeModuleRecords(data, "reports")
      expect(records.map((record) => record.title)).toContain("Customer Retention")
      expect(records.find((record) => record.recordId === "schedule-1")?.title).toBe("Resumen semanal")

      await saveMobileModuleData("session-token", "reports", "create", undefined, {
        name: "Resumen mensual",
        reportType: "financial",
        frequency: "monthly",
        deliveryEmail: "finanzas@example.com",
      })
      await saveMobileModuleData("session-token", "reports", "process", "schedule-1", {})
      await updateMobileReportSchedule("session-token", "schedule-1", false)
      await deleteMobileReportSchedule("session-token", "schedule-1")

      expect(requests.map(({ path, method }) => [path.split("?")[0], method])).toEqual([
        ["/api/reports/analytics", "GET"],
        ["/api/reports/schedules", "GET"],
        ["/api/reports/runs", "GET"],
        ["/api/reports/schedules", "POST"],
        ["/api/reports/schedules/run", "POST"],
        ["/api/reports/schedules", "PATCH"],
        ["/api/reports/schedules", "DELETE"],
      ])
      expect(requests[6].path).toBe("/api/reports/schedules?id=schedule-1")
      expect(requests[3].body).toEqual({
        name: "Resumen mensual",
        reportType: "financial",
        frequency: "monthly",
        deliveryEmail: "finanzas@example.com",
      })
      expect(requests[4].body).toEqual({ id: "schedule-1" })
      expect(requests[5].body).toEqual({ id: "schedule-1", enabled: false })
    } finally {
      globalThis.fetch = previousFetch
      if (previousBaseUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL
      else process.env.EXPO_PUBLIC_API_URL = previousBaseUrl
    }
  })
})