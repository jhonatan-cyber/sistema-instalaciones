// @ts-expect-error Bun provides the test module at runtime; app TypeScript omits Bun ambient types.
import { describe, expect, it } from "bun:test"
import { getMobileModule, normalizeModuleRecords } from "./module-view-model"
import {
  buildMobileModuleMutation,
  getInitialModuleFormValues,
  getModuleFormFields,
  getModuleActionAvailability,
} from "./module-mutations"

describe("mobile module view model", () => {
  it("provides a definition for each ERP module entry", () => {
    expect(getMobileModule("commissions")?.endpoint).toBe("/api/commissions")
    expect(getMobileModule("installers")?.endpoint).toBe("/api/installers")
    expect(getMobileModule("operational-events")?.endpoint).toBe("/api/operations/events")
    expect(getMobileModule("audit-events")?.endpoint).toBe("/api/audit/events?page=1&limit=100")
    expect(getMobileModule("payroll-settings")?.endpoint).toBe("/api/payroll-settings?page=1&limit=100")
    expect(getMobileModule("unknown")).toBeUndefined()
  })

  it("normalizes audit events without requiring private before/after payloads", () => {
    const records = normalizeModuleRecords({
      data: [{ id: "event-1", action: "updated", entityType: "product", entityId: "product-1", userId: "user-1", createdAt: "2026-12-05T12:00:00.000Z" }],
      pagination: { total: 1 },
    }, "audit-events")

    expect(records).toHaveLength(1)
    expect(records[0].title).toBe("updated")
    expect(records[0].details).toContain("Tipo de entidad: product")
  })

  it("shows installer names and assignments without exposing personal contact details", () => {
    const records = normalizeModuleRecords([{
      id: "installer-1",
      ci: "1234567",
      firstName: "Ana",
      lastName: "Pérez",
      email: "ana@example.com",
      phone: "70000000",
      address: "Calle 1",
      status: "active",
      role: "Instalador",
      branch: { name: "Centro" },
    }], "installers")

    expect(records).toHaveLength(1)
    expect(records[0].title).toBe("Ana Pérez")
    expect(records[0].subtitle).toBe("active")
    expect(records[0].details).toContain("Rol: Instalador")
    expect(records[0].details).toContain("Sucursal: Centro")
    expect(records[0].searchableText).not.toContain("1234567")
    expect(records[0].searchableText).not.toContain("ana@example.com")
    expect(records[0].searchableText).not.toContain("70000000")
    expect(records[0].searchableText).not.toContain("Calle 1")
  })

  it("normalizes operational events and summary without exposing metadata or user IDs", () => {
    const records = normalizeModuleRecords({
      events: [{
        id: "operation-1",
        level: "error",
        category: "sync",
        message: "La sincronización falló",
        route: "/api/mobile/v1/sync",
        userId: "user-1",
        metadata: { accessToken: "secret-token" },
        createdAt: "2026-12-05T12:00:00.000Z",
      }],
      summary: { errors: 2, syncErrors: 1, periodHours: 24 },
    }, "operational-events")

    expect(records.map((record) => record.title)).toContain("La sincronización falló")
    expect(records.map((record) => record.title)).toContain("Errores")
    const event = records.find((record) => record.recordId === "operation-1")
    expect(event?.subtitle).toBe("Evento operativo · error")
    expect(event?.details).toContain("Categoría: sync")
    expect(event?.details).toContain("Ruta: /api/mobile/v1/sync")
    expect(event?.searchableText).not.toContain("user-1")
    expect(event?.searchableText).not.toContain("secret-token")
    expect(Object.keys(event?.source ?? {})).not.toContain("metadata")
    expect(Object.keys(event?.source ?? {})).not.toContain("userId")
  })

  it("shows system health and missing configuration keys as read-only records", () => {
    const records = normalizeModuleRecords({ ok: false, missing: ["DATABASE_URL"] }, "system-health")

    expect(records.map((record) => record.title)).toEqual(["Estado del sistema", "DATABASE_URL"])
    expect(records[0].subtitle).toBe("Revisar")
    expect(records[1].subtitle).toBe("Variable sin configurar")
  })

  it("normalizes paginated list responses into searchable cards", () => {
    const records = normalizeModuleRecords({
      data: [{ id: "order-1", orderNumber: "WEB-42", status: "pending", total: 125 }],
      pagination: { total: 1 },
    }, "store-orders")

    expect(records).toHaveLength(1)
    expect(records[0].title).toBe("WEB-42")
    expect(records[0].searchableText).toContain("pending")
    expect(records[0].details).toContain("Total: 125")
  })

  it("keeps lot, serial, and reservation collections distinct", () => {
    const records = normalizeModuleRecords({
      lots: [{ id: "lot-1", code: "L-10" }],
      serials: [{ id: "serial-1", serial: "SN-20" }],
      reservations: [{ id: "reservation-1", status: "active" }],
    }, "inventory-traceability")

    expect(records.map((record) => record.subtitle)).toEqual(["Lotes", "Series", "Reservas · active"])
  })

  it("turns nested analytics metrics into readable records", () => {
    const records = normalizeModuleRecords({ sales: { total: 12 } }, "reports")

    expect(records).toHaveLength(1)
    expect(records[0].title).toBe("Sales · Total")
    expect(records[0].subtitle).toBe("12")
  })

  it("keeps analytics metrics alongside trend collections", () => {
    const records = normalizeModuleRecords({
      customerRetention: 0.75,
      salesTrend: [{ date: "2026-12-01", sales: 9, forecast: 10 }],
      withdrawalStats: { total: 2, items: 3, byReason: [] },
    }, "reports")

    expect(records.map((record) => record.title)).toContain("Customer Retention")
    expect(records.map((record) => record.title)).toContain("2026-12-01")
    expect(records.map((record) => record.title)).toContain("Withdrawal Stats · Total")
  })

  it("normalizes scheduled reports into manageable records alongside analytics", () => {
    const records = normalizeModuleRecords({
      customerRetention: 0.75,
      scheduledReports: [{
        id: "schedule-1",
        name: "Resumen semanal",
        reportType: "sales",
        frequency: "weekly",
        deliveryEmail: null,
        enabled: true,
        nextRunAt: "2026-12-12T07:00:00.000Z",
        lastRunAt: null,
        lastStatus: null,
      }],
    }, "reports")

    const schedule = records.find((record) => record.recordId === "schedule-1")
    expect(schedule?.title).toBe("Resumen semanal")
    expect(schedule?.details).toContain("Tipo de reporte: sales")
    expect(schedule?.details).toContain("Activo: true")
  })

  it("normalizes generated reports with their authenticated download references", () => {
    const records = normalizeModuleRecords({
      scheduledReports: [],
      generatedReports: [{
        id: "run-1",
        name: "Resumen semanal",
        reportType: "sales",
        filename: "resumen-semanal.xlsx",
        deliveryStatus: "delivered",
        generatedAt: "2026-12-05T07:00:00.000Z",
        downloadUrl: "/api/reports/runs/run-1/download",
      }],
    }, "reports")

    const generatedReport = records.find((record) => record.recordId === "run-1")
    expect(generatedReport?.title).toBe("Resumen semanal")
    expect(generatedReport?.source?.downloadUrl).toBe("/api/reports/runs/run-1/download")
  })

  it("combines the payroll period report with editable payroll records", () => {
    const records = normalizeModuleRecords({
      payrollReport: { totalGross: 1500, totalNet: 1200 },
      data: [{ id: "payroll-1", user: { firstName: "Ana", lastName: "Pérez" }, status: "approved", netPay: 1200 }],
    }, "payrolls")

    expect(records.map((record) => record.title)).toContain("Total Gross")
    expect(records.find((record) => record.recordId === "payroll-1")?.title).toBe("Ana Pérez")
  })

  it("uses ad alternative text as the card title", () => {
    const records = normalizeModuleRecords({ data: [{ alt: "Banner de verano", url: "https://example.test/banner.jpg" }] }, "ads")

    expect(records[0].title).toBe("Banner de verano")
    expect(records[0].details).toContain("Enlace: https://example.test/banner.jpg")
  })

  it("exposes supported report schedule write actions", () => {
    expect(getModuleActionAvailability("vehicles").createAction).toBe("create")
    expect(getModuleActionAvailability("payrolls").recordAction).toBe("edit")
    expect(getModuleActionAvailability("reports")).toMatchObject({
      createAction: "create",
      recordAction: "process",
      recordDeleteActionLabel: "Eliminar",
    })
    expect(getModuleActionAvailability("payrolls").operationActions?.map(({ action }) => action)).toEqual([
      "calculate",
      "generate",
      "export",
    ])
    expect(getModuleActionAvailability("attendance-management")).toMatchObject({
      createAction: "create",
      recordAction: "edit",
      recordDeleteActionLabel: "Eliminar",
    })
    expect(getModuleFormFields("reports", "create").map(({ name }) => name)).toEqual([
      "name",
      "reportType",
      "frequency",
      "deliveryEmail",
    ])
  })

  it("builds report schedule creation and execution requests", () => {
    const createMutation = buildMobileModuleMutation("reports", "create", undefined, {
      name: "Resumen semanal",
      reportType: "sales",
      frequency: "weekly",
      deliveryEmail: "equipo@example.com",
    })
    const runMutation = buildMobileModuleMutation("reports", "process", "schedule-1", {})

    expect(createMutation).toEqual({
      path: "/api/reports/schedules",
      method: "POST",
      body: {
        name: "Resumen semanal",
        reportType: "sales",
        frequency: "weekly",
        deliveryEmail: "equipo@example.com",
      },
    })
    expect(runMutation).toEqual({
      path: "/api/reports/schedules/run",
      method: "POST",
      body: { id: "schedule-1" },
    })
  })

  it("initializes edit fields from an existing record", () => {
    expect(getInitialModuleFormValues("vehicles", "edit", {
      anio: 2024,
      operatorIds: ["operator-1", "operator-2"],
    })).toMatchObject({ anio: "2024", operatorIds: "operator-1, operator-2" })
  })

  it("builds vehicle updates with the expected endpoint and converted fields", () => {
    const mutation = buildMobileModuleMutation("vehicles", "edit", "vehicle/1", {
      placa: "ABC-123",
      marca: "Toyota",
      modelo: "Hilux",
      color: "Blanco",
      anio: "2022",
      descripcion: "Camioneta",
      operatorIds: "operator-1, operator-2",
    })

    expect(mutation.path).toBe("/api/vehicles/vehicle%2F1")
    expect(mutation.method).toBe("PUT")
    expect(mutation.body.anio).toBe(2022)
    expect(mutation.body.operatorIds).toEqual(["operator-1", "operator-2"])
  })

  it("builds a completed stock transfer with numeric catalog items", () => {
    const mutation = buildMobileModuleMutation("inventory-transfers", "create", undefined, {
      fromBranchId: "branch-1",
      toBranchId: "branch-2",
      items: '[{"catalogProductId":"catalog-1","quantity":"3"}]',
      notes: "Reposición",
    })

    expect(mutation.path).toBe("/api/stock-transfers")
    expect(mutation.body.items).toEqual([{ catalogProductId: "catalog-1", quantity: 3 }])
  })

  it("calculates payroll totals before submitting create or edit requests", () => {
    const mutation = buildMobileModuleMutation("payrolls", "create", undefined, {
      userId: "user-1",
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
      baseSalary: "100",
      hoursWorked: "10",
      hourlyRate: "5",
      overtimeHours: "2",
      overtimeRate: "10",
      salesCommissions: "4",
      installCommissions: "3",
      bonuses: "1",
      deductions: "8",
      type: "monthly",
      status: "pending",
      description: "",
      notes: "",
    })

    expect(mutation.body.grossPay).toBe(178)
    expect(mutation.body.netPay).toBe(170)
  })

  it("rejects incomplete or invalid values before calling the API", () => {
    expect(() => buildMobileModuleMutation("commissions", "create", undefined, {
      userId: "user-1",
      saleId: "sale-1",
      amount: "0",
    })).toThrow("mayor que cero")

    expect(() => buildMobileModuleMutation("inventory-transfers", "create", undefined, {
      fromBranchId: "branch-1",
      toBranchId: "branch-1",
      items: "[]",
    })).toThrow("diferentes")

    expect(() => buildMobileModuleMutation("inventory-traceability", "create", undefined, {
      branchId: "branch-1",
      productId: "product-1",
      lotCode: "LOT-1",
      quantity: "1.5",
    })).toThrow("entero")
  })
})