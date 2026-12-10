import { getMobileModule, type MobileModuleId, type MobileModuleRecord } from "../features/modules/module-view-model"
import { buildMobileModuleMutation, type MobileModuleAction, type MobileModuleOptionSource } from "../features/modules/module-mutations"
import { apiRequest } from "./api-client"
import { getBranches, getProducts, getQuotations, getUserManagementData } from "./mobile-api"
import type { MobileProduct, MobileQuotation, MobileSale } from "../types/mobile"

export type MobileModuleFormOption = { value: string; label: string }
export type MobileModuleProductIdentifier = "product" | "catalogProductId"
export type MobileInstallationVehicleProduct = {
  id: string
  productId: string
  stock: number
  product: { id: string; name: string; code: string; price: number }
}
export type MobileInstallationStatusUpdate = {
  status: "en-progreso" | "completada" | "cancelada"
  completedAt?: string
  notes?: string
  usedProducts?: { productId: string; name: string; code: string; quantity: number; price: number }[]
  warrantyPhotoUrl?: string
}
export type MobileReportSchedule = {
  id: string
  name: string
  reportType: string
  frequency: string
  deliveryEmail: string | null
  enabled: boolean
  nextRunAt: string
  lastRunAt: string | null
  lastStatus: string | null
}

export type MobileReportsAnalytics = {
  customerRetention: number
  averageOrderValue: number
  conversionRate: number
  salesTrend: { date: string; sales: number; forecast: number }[]
  branchPerformance: { branch: string; sales: number; customers: number; orders: number }[]
  productPerformance: { product: string; sales: number; profit: number; stock: number; quantity: number }[]
}

export type MobileFinancialReport = {
  totalIncome: number
  totalExpenses: number
  totalPurchases: number
  netProfit: number
  profitMargin: number
  incomeByDay: { date: string; income: number; expenses: number; profit: number }[]
}

type MobileModuleVehicleOption = { id: string; placa: string; activo?: boolean }
type MobileModuleKitOption = { id: string; name: string; price?: number | string; status?: string }

export function mapMobileModuleProductOption(
  product: MobileProduct,
  branchId?: string,
  identifier: MobileModuleProductIdentifier = "product",
): MobileModuleFormOption {
  const branchProduct = branchId
    ? product.branchProducts?.find((item) => item.branchId === branchId || item.branch?.id === branchId)
    : undefined
  return {
    value: identifier === "catalogProductId" ? product.catalogProductId || product.id : branchProduct?.id ?? product.id,
    label: product.name,
  }
}

export function getMobileModuleEndpoint(moduleId: MobileModuleId, now = new Date()): string {
  const module = getMobileModule(moduleId)
  if (!module) throw new Error("El módulo solicitado no está disponible.")
  if (moduleId === "attendance-management") {
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const endDate = now.toISOString().slice(0, 10)
    return `${module.endpoint}?startDate=${startDate}&endDate=${endDate}`
  }
  if (moduleId === "reconciliation") {
    const date = now.toISOString().slice(0, 10)
    return `${module.endpoint}?date=${date}`
  }
  if (moduleId !== "reports") return module.endpoint

  const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const endDate = now.toISOString().slice(0, 10)
  return `${module.endpoint}?startDate=${startDate}&endDate=${endDate}`
}

export function getMobileReportsAnalytics(token: string): Promise<MobileReportsAnalytics> {
  return apiRequest(getMobileModuleEndpoint("reports"), {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function getMobileFinancialReport(token: string): Promise<MobileFinancialReport> {
  const now = new Date()
  const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const endDate = now.toISOString().slice(0, 10)
  return apiRequest(`/api/reports/financial?startDate=${startDate}&endDate=${endDate}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export async function getMobileModuleData(token: string, moduleId: MobileModuleId): Promise<unknown> {
  const headers = { Authorization: `Bearer ${token}` }
  if (moduleId === "payrolls") {
    const now = new Date()
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const endDate = now.toISOString().slice(0, 10)
    const [payrolls, payrollReport] = await Promise.all([
      apiRequest(getMobileModuleEndpoint(moduleId), { headers }),
      apiRequest(`/api/payrolls/report?startDate=${startDate}&endDate=${endDate}`, { headers }),
    ])
    return { data: payrolls, payrollReport }
  }
  if (moduleId !== "reports") {
    return apiRequest(getMobileModuleEndpoint(moduleId), { headers })
  }

  const [analytics, schedules, generatedReports] = await Promise.all([
    apiRequest<Record<string, unknown>>(getMobileModuleEndpoint(moduleId), { headers }),
    apiRequest<MobileReportSchedule[]>("/api/reports/schedules", { headers }),
    apiRequest<Record<string, unknown>[]>("/api/reports/runs", { headers }),
  ])
  return {
    ...analytics,
    scheduledReports: schedules,
    generatedReports,
  }
}

export function getMobileInstallationVehicleProducts(
  token: string,
  installationId: string,
): Promise<MobileInstallationVehicleProduct[]> {
  return apiRequest(`/api/installations/${encodeURIComponent(installationId)}/vehicle-products`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export async function updateMobileInstallationStatus(
  token: string,
  installationId: string,
  saleId: string | undefined,
  update: MobileInstallationStatusUpdate,
): Promise<void> {
  const completedAt = update.status === "completada"
    ? update.completedAt ?? new Date().toISOString()
    : undefined
  await apiRequest(`/api/installations/${encodeURIComponent(installationId)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...update, completedAt }),
  })

  if (saleId) {
    await apiRequest(`/api/sales/${encodeURIComponent(saleId)}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        installationStatus: update.status,
        ...(update.status === "completada" ? {
          installationCompletedAt: completedAt,
          ...(update.notes ? { installationDetails: update.notes } : {}),
        } : {}),
      }),
    })
  }
}

export function updateMobileReportSchedule(
  token: string,
  scheduleId: string,
  enabled: boolean,
): Promise<unknown> {
  return saveMobileModuleData(token, "reports", "edit", scheduleId, { enabled: String(enabled) })
}

export function deleteMobileReportSchedule(token: string, scheduleId: string): Promise<unknown> {
  return apiRequest(`/api/reports/schedules?id=${encodeURIComponent(scheduleId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function deleteMobileModuleRecord(
  token: string,
  moduleId: MobileModuleId,
  record: MobileModuleRecord,
): Promise<unknown> {
  const path = moduleId === "ads"
    ? `/api/admin/ads?filename=${encodeURIComponent(String(record.source?.filename ?? ""))}`
    : `/api/${moduleId === "installation-kits" ? "installation-kits" : moduleId === "attendance-management" ? "attendances" : moduleId}/${encodeURIComponent(record.recordId ?? "")}`
  return apiRequest(path, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
}

export function toggleMobileModuleRecord(
  token: string,
  moduleId: MobileModuleId,
  record: MobileModuleRecord,
): Promise<unknown> {
  const active = moduleId === "vehicles"
    ? !(record.source?.activo === true || record.source?.active === true)
    : record.source?.status !== "active"
  const path = moduleId === "vehicles"
    ? `/api/vehicles/${encodeURIComponent(record.recordId ?? "")}/toggle`
    : `/api/installation-kits/${encodeURIComponent(record.recordId ?? "")}`
  return apiRequest(path, {
    method: moduleId === "vehicles" ? "PATCH" : "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(moduleId === "vehicles" ? { active } : { status: active ? "active" : "inactive" }),
  })
}

export function getMobileVehicleReports(token: string, vehicleId: string): Promise<unknown> {
  return apiRequest(`/api/vehicles/${encodeURIComponent(vehicleId)}/reports`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function saveMobileModuleData(
  token: string,
  moduleId: MobileModuleId,
  action: MobileModuleAction,
  recordId: string | undefined,
  values: Record<string, string>,
): Promise<unknown> {
  const mutation = buildMobileModuleMutation(moduleId, action, recordId, values)
  return apiRequest(mutation.path, {
    method: mutation.method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(mutation.body),
  })
}

export function uploadMobileAdvertisement(
  token: string,
  asset: { uri: string; fileName?: string | null; mimeType?: string | null; file?: Blob | null },
): Promise<unknown> {
  const formData = new FormData()
  const fileName = asset.fileName || `advertisement-${Date.now()}.jpg`
  const mimeType = asset.mimeType || "image/jpeg"

  if (asset.file) {
    formData.append("file", asset.file, fileName)
  } else {
    formData.append("file", {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob)
  }

  return apiRequest("/api/admin/ads", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
}

export function uploadMobileStorefrontQr(
  token: string,
  asset: { uri: string; fileName?: string | null; mimeType?: string | null; file?: Blob | null },
): Promise<{ data?: { checkoutQrImageUrl?: string } }> {
  const formData = new FormData()
  const fileName = asset.fileName || `checkout-qr-${Date.now()}.jpg`
  const mimeType = asset.mimeType || "image/jpeg"

  if (asset.file) {
    formData.append("qrImage", asset.file, fileName)
  } else {
    formData.append("qrImage", {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob)
  }

  return apiRequest("/api/settings/storefront", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
}

export async function getMobileModuleFormOptions(
  token: string,
  source: MobileModuleOptionSource,
  branchId?: string,
  productIdentifier: MobileModuleProductIdentifier = "product",
): Promise<MobileModuleFormOption[]> {
  if (source === "branches") {
    const branches = await getBranches(token)
    return branches
      .filter((branch) => branch.active !== false)
      .map((branch) => ({ value: branch.id, label: branch.name }))
  }

  if (source === "users") {
    const { users } = await getUserManagementData(token)
    return users
      .filter((user) => user.status.toLocaleLowerCase() !== "inactive")
      .map((user) => ({
        value: user.id,
        label: `${user.firstName} ${user.lastName}`.trim() || user.email,
      }))
  }

  if (source === "sales") {
    const firstPage = await apiRequest<{ data: MobileSale[]; pagination?: { totalPages?: number } }>(
      "/api/mobile/v1/sales?page=1&limit=100",
      { headers: { Authorization: `Bearer ${token}` } },
    )
    const otherPages = await Promise.all(
      Array.from({ length: Math.max(0, (firstPage.pagination?.totalPages ?? 1) - 1) }, (_, index) =>
        apiRequest<{ data: MobileSale[] }>(`/api/mobile/v1/sales?page=${index + 2}&limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ),
    )
    return [firstPage, ...otherPages].flatMap((page) => page.data).map((sale) => ({
      value: sale.id,
      label: `${sale.clientName || "Venta"} · ${sale.date.slice(0, 10)} · ${sale.total}`,
    }))
  }

  if (source === "vehicles") {
    const vehicles = await apiRequest<MobileModuleVehicleOption[]>("/api/vehicles", {
      headers: { Authorization: `Bearer ${token}` },
    })
    return vehicles
      .filter((vehicle) => vehicle.activo !== false)
      .map((vehicle) => ({ value: vehicle.id, label: vehicle.placa }))
  }

  if (source === "quotations") {
    const quotations: MobileQuotation[] = await getQuotations(token)
    return quotations.map((quotation) => ({
      value: quotation.id,
      label: `${quotation.clientName || "Cotización"} · ${quotation.date.slice(0, 10)} · ${quotation.total}`,
    }))
  }

  if (source === "kits") {
    const firstPage = await apiRequest<{ kits: MobileModuleKitOption[]; pagination?: { pages?: number } }>(
      "/api/installation-kits?page=1&limit=100",
      { headers: { Authorization: `Bearer ${token}` } },
    )
    const otherPages = await Promise.all(
      Array.from({ length: Math.max(0, (firstPage.pagination?.pages ?? 1) - 1) }, (_, index) =>
        apiRequest<{ kits: MobileModuleKitOption[] }>(`/api/installation-kits?page=${index + 2}&limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ),
    )
    return [firstPage, ...otherPages]
      .flatMap((page) => page.kits)
      .filter((kit) => !["inactive", "discontinued"].includes(kit.status?.toLocaleLowerCase() ?? ""))
      .map((kit) => ({ value: kit.id, label: kit.name }))
  }

  const firstPage = await getProducts(token, { branchId, limit: 100, page: 1 })
  const otherPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.pagination.totalPages - 1) }, (_, index) =>
      getProducts(token, { branchId, limit: 100, page: index + 2 }),
    ),
  )
  return [firstPage, ...otherPages]
    .flatMap((page) => page.data)
    .filter((product) => product.active !== false)
    .map((product) => mapMobileModuleProductOption(product, branchId, productIdentifier))
}
