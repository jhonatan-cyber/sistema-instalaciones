export const mobileModules = [
  {
    id: "commissions",
    title: "Comisiones",
    group: "Comercio",
    description: "Consulta comisiones y sus estados de pago.",
    endpoint: "/api/commissions",
  },
  {
    id: "store-orders",
    title: "Pedidos web",
    group: "Comercio",
    description: "Revisa pedidos recibidos desde la tienda en línea.",
    endpoint: "/api/store-admin/orders",
  },
  {
    id: "store-quote-requests",
    title: "Solicitudes de cotización",
    group: "Comercio",
    description: "Consulta solicitudes enviadas desde la tienda.",
    endpoint: "/api/store-admin/quote-requests?page=1&limit=50",
  },
  {
    id: "installations",
    title: "Instalaciones",
    group: "Operaciones y flota",
    description: "Consulta instalaciones programadas y su avance.",
    endpoint: "/api/installations",
  },
  {
    id: "installers",
    title: "Instaladores",
    group: "Operaciones y flota",
    description: "Consulta instaladores activos y sus asignaciones.",
    endpoint: "/api/installers",
  },
  {
    id: "installation-kits",
    title: "Kits de instalación",
    group: "Operaciones y flota",
    description: "Revisa kits y los productos que contienen.",
    endpoint: "/api/installation-kits?page=1&limit=100",
  },
  {
    id: "vehicles",
    title: "Vehículos",
    group: "Operaciones y flota",
    description: "Consulta la flota y sus responsables.",
    endpoint: "/api/vehicles",
  },
  {
    id: "products-vehicles",
    title: "Productos en vehículos",
    group: "Operaciones y flota",
    description: "Revisa existencias asignadas a vehículos.",
    endpoint: "/api/products-vehicles",
  },
  {
    id: "inventory-transfers",
    title: "Transferencias",
    group: "Inventario avanzado",
    description: "Consulta movimientos de stock entre sucursales.",
    endpoint: "/api/stock-transfers",
  },
  {
    id: "inventory-traceability",
    title: "Trazabilidad",
    group: "Inventario avanzado",
    description: "Consulta lotes, series y reservas de inventario.",
    endpoint: "/api/inventory/traceability",
  },
  {
    id: "promotions",
    title: "Promociones",
    group: "Inventario avanzado",
    description: "Consulta productos con y sin promoción activa.",
    endpoint: "/api/admin/products-catalog?limit=500",
  },
  {
    id: "ads",
    title: "Publicidad",
    group: "Inventario avanzado",
    description: "Consulta las piezas publicitarias de la tienda.",
    endpoint: "/api/store/ads",
  },
  {
    id: "withdrawals",
    title: "Retiros de inventario",
    group: "Inventario avanzado",
    description: "Consulta retiros y entregas de productos.",
    endpoint: "/api/withdrawals?page=1&limit=100",
  },
  {
    id: "attendance-management",
    title: "Asistencia del equipo",
    group: "Personas",
    description: "Consulta, registra y corrige asistencias con los permisos de tu cuenta.",
    endpoint: "/api/attendances",
  },
  {
    id: "payrolls",
    title: "Planillas",
    group: "Personas",
    description: "Consulta planillas y sus periodos de pago.",
    endpoint: "/api/payrolls",
  },
  {
    id: "reports",
    title: "Reportes y analítica",
    group: "Análisis",
    description: "Consulta indicadores del negocio para el mes actual.",
    endpoint: "/api/reports/analytics",
  },
  {
    id: "reconciliation",
    title: "Conciliación diaria",
    group: "Administración",
    description: "Revisa diferencias y resultados de la conciliación diaria.",
    endpoint: "/api/reconciliation/daily",
  },
  {
    id: "audit-events",
    title: "Auditoría",
    group: "Administración",
    description: "Consulta el historial de cambios autorizado para tu rol.",
    endpoint: "/api/audit/events?page=1&limit=100",
  },
  {
    id: "payroll-settings",
    title: "Ajustes de nómina",
    group: "Personas",
    description: "Consulta y configura las condiciones de pago por empleado.",
    endpoint: "/api/payroll-settings?page=1&limit=100",
  },
  {
    id: "system-health",
    title: "Salud del sistema",
    group: "Administración",
    description: "Comprueba el estado de configuración del entorno.",
    endpoint: "/api/health-prod",
  },
  {
    id: "operational-events",
    title: "Eventos operativos",
    group: "Administración",
    description: "Consulta errores y eventos recientes de la operación.",
    endpoint: "/api/operations/events",
  },
] as const

export type MobileModuleId = (typeof mobileModules)[number]["id"]
export type MobileModuleDefinition = (typeof mobileModules)[number]

export type MobileModuleRecord = {
  id: string
  recordId?: string
  title: string
  subtitle: string
  details: string[]
  searchableText: string
  source?: Record<string, unknown>
}

const titleFields = [
  "name",
  "title",
  "alt",
  "productName",
  "product",
  "branch",
  "segment",
  "hour",
  "method",
  "reason",
  "action",
  "orderNumber",
  "number",
  "code",
  "referenceCode",
  "reference",
  "customerName",
  "clientName",
  "vehicleName",
  "plate",
  "licensePlate",
  "serial",
  "lotCode",
  "period",
  "user",
  "userName",
  "fullName",
  "date",
  "createdAt",
  "id",
] as const

const fieldLabels: Record<string, string> = {
  amount: "Monto",
  availableQuantity: "Disponible",
  action: "Acción",
  baseSalary: "Salario base",
  branch: "Sucursal",
  branchName: "Sucursal",
  category: "Categoría",
  clientName: "Cliente",
  code: "Código",
  createdAt: "Creado",
  customerName: "Cliente",
  date: "Fecha",
  deliveryEmail: "Correo de entrega",
  deliveryStatus: "Estado de entrega",
  discountPercent: "Descuento",
  enabled: "Activo",
  entityId: "ID de entidad",
  entityType: "Tipo de entidad",
  errors: "Errores",
  dueDate: "Vence",
  expiresAt: "Vencimiento",
  frequency: "Frecuencia",
  foodAllowance: "Asignación de alimentación",
  hourlyRate: "Tarifa por hora",
  installCommissionRate: "Comisión de instalación",
  installerName: "Instalador",
  level: "Nivel",
  licensePlate: "Patente",
  lotCode: "Lote",
  minimumStock: "Stock mínimo",
  onSale: "En promoción",
  originalPrice: "Precio original",
  overtimeEnabled: "Horas extra habilitadas",
  overtimeMultiplier: "Multiplicador de horas extra",
  paymentStatus: "Estado de pago",
  period: "Periodo",
  periodHours: "Periodo (horas)",
  reportType: "Tipo de reporte",
  route: "Ruta",
  role: "Rol",
  salesCommissionRate: "Comisión de ventas",
  socialSecurityRate: "Seguridad social",
  syncErrors: "Errores de sincronización",
  standardDaysPerWeek: "Días por semana",
  standardHoursPerDay: "Horas por día",
  quantity: "Cantidad",
  salePrice: "Precio promocional",
  serial: "Serie",
  status: "Estado",
  taxRate: "Impuesto",
  total: "Total",
  transportAllowance: "Asignación de transporte",
  user: "Empleado",
  userId: "ID de usuario",
  updatedAt: "Actualizado",
  url: "Enlace",
  vehicleName: "Vehículo",
  lastRunAt: "Última ejecución",
  lastStatus: "Último estado",
  nextRunAt: "Próxima ejecución",
  scheduledReports: "Programaciones",
}

const groupLabels: Record<string, string> = {
  lots: "Lotes",
  reservations: "Reservas",
  serials: "Series",
  supplies: "Productos asignados",
  withdrawals: "Retiros de vehículo",
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function displayValue(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null
  if (typeof value === "number" || typeof value === "boolean") return String(value)

  const nested = asRecord(value)
  if (!nested) return null
  const firstName = displayValue(nested.firstName)
  const lastName = displayValue(nested.lastName)
  const fullName = [firstName, lastName].filter(Boolean).join(" ")
  if (fullName) return fullName
  for (const key of ["name", "title", "code", "serial", "status"]) {
    const candidate = displayValue(nested[key])
    if (candidate) return candidate
  }
  return null
}

function labelForField(field: string): string {
  if (fieldLabels[field]) return fieldLabels[field]
  return field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toLocaleUpperCase())
}

function makeRecord(value: unknown, index: number, group?: string): MobileModuleRecord {
  const source = asRecord(value)
  if (!source) {
    const text = displayValue(value) ?? `Registro ${index + 1}`
    return {
      id: `${group ?? "record"}-${index}-${text}`,
      title: text,
      subtitle: group ?? "",
      details: [],
      searchableText: `${group ?? ""} ${text}`.toLocaleLowerCase(),
    }
  }

  const title = titleFields.map((field) => displayValue(source[field])).find(Boolean) ?? `${group ?? "Registro"} ${index + 1}`
  const status = displayValue(source.statusLabel) ?? displayValue(source.status) ?? displayValue(source.paymentStatus)
  const subtitle = [group, status].filter(Boolean).join(" · ")
  const details = Object.entries(source)
    .filter(([key, value]) => key !== "id" && !titleFields.includes(key as (typeof titleFields)[number]) && value !== null)
    .map(([key, value]) => {
      const text = displayValue(value)
      return text ? `${labelForField(key)}: ${text}` : null
    })
    .filter((detail): detail is string => Boolean(detail))
    .slice(0, 4)

  const id = displayValue(source.id) ?? `${group ?? "record"}-${index}`
  return {
    id: `${group ?? "record"}-${id}`,
    recordId: displayValue(source.id) ?? undefined,
    title,
    subtitle,
    details,
    searchableText: [title, subtitle, ...details].join(" ").toLocaleLowerCase(),
    source,
  }
}

function flattenMetrics(value: Record<string, unknown>, prefix = ""): { label: string; value: string }[] {
  return Object.entries(value).flatMap(([key, entry]) => {
    if (key === "pagination" || key === "permissions" || entry === null || entry === undefined) return []
    const label = prefix ? `${prefix} · ${labelForField(key)}` : labelForField(key)
    if (Array.isArray(entry)) return []
    const nested = asRecord(entry)
    if (nested) return flattenMetrics(nested, label).slice(0, 20)
    const text = displayValue(entry)
    return text ? [{ label, value: text }] : []
  }).slice(0, 40)
}

export function getMobileModule(id: string | undefined): MobileModuleDefinition | undefined {
  return mobileModules.find((module) => module.id === id)
}

export function normalizeModuleRecords(payload: unknown, moduleId: MobileModuleId): MobileModuleRecord[] {
  if (moduleId === "operational-events") {
    const response = asRecord(payload)
    if (!response) return []
    const summary = asRecord(response.summary)
    const summaryRecords = summary
      ? flattenMetrics(summary).map(({ label, value }, index) => makeRecord({ name: label, value }, index, "Resumen (24 h)"))
      : []
    const events = Array.isArray(response.events)
      ? response.events.map((item, index) => {
        const event = asRecord(item)
        if (!event) return makeRecord(item, index, "Evento operativo")
        return makeRecord({
          id: event.id,
          name: event.message,
          status: event.level,
          category: event.category,
          route: event.route,
          createdAt: event.createdAt,
        }, index, "Evento operativo")
      })
      : []
    return [...summaryRecords, ...events]
  }

  if (moduleId === "installers") {
    if (!Array.isArray(payload)) return []
    return payload.map((item, index) => {
      const installer = asRecord(item)
      if (!installer) return makeRecord(item, index)
      const branch = asRecord(installer.branch)
      const fullName = [displayValue(installer.firstName), displayValue(installer.lastName)]
        .filter(Boolean)
        .join(" ")
      return makeRecord({
        id: installer.id,
        fullName,
        status: installer.status,
        role: installer.role,
        branchName: branch?.name,
      }, index)
    })
  }

  if (Array.isArray(payload)) return payload.map((item, index) => makeRecord(item, index))

  const response = asRecord(payload)
  if (!response) return []

  if (moduleId === "inventory-traceability") {
    return (["lots", "serials", "reservations"] as const).flatMap((key) => {
      const collection = response[key]
      return Array.isArray(collection)
        ? collection.map((item, index) => makeRecord(item, index, groupLabels[key]))
        : []
    })
  }

  if (moduleId === "system-health") {
    const healthRecords = typeof response.ok === "boolean"
      ? [makeRecord({ name: "Estado del sistema", status: response.ok ? "Correcto" : "Revisar" }, 0)]
      : []
    const missing = Array.isArray(response.missing) ? response.missing : []
    return [
      ...healthRecords,
      ...missing.map((item, index) => makeRecord(item, index, "Variable sin configurar")),
    ]
  }

  const arrayCollections = Object.entries(response).filter(([, value]) => Array.isArray(value))
  if (moduleId === "reports") {
    const metrics = flattenMetrics(response).map(({ label, value }, index) => makeRecord({ name: label, value }, index, value))
    const collections = arrayCollections.flatMap(([key, collection]) =>
      (collection as unknown[]).map((item, index) => makeRecord(item, index, labelForField(key))),
    )
    return [...metrics, ...collections]
  }

  if (moduleId === "payrolls") {
    const report = asRecord(response.payrollReport)
    const metrics = report
      ? flattenMetrics(report).map(({ label, value }, index) => makeRecord({ name: label, value }, index, "Resumen del periodo"))
      : []
    const payrolls = Array.isArray(response.data)
      ? response.data.map((item, index) => makeRecord(item, index, "Planilla"))
      : []
    return [...metrics, ...payrolls]
  }

  if (Array.isArray(response.data)) return response.data.map((item, index) => makeRecord(item, index))

  if (arrayCollections.length) {
    return arrayCollections.flatMap(([key, collection]) =>
      (collection as unknown[]).map((item, index) => makeRecord(item, index, groupLabels[key] ?? labelForField(key))),
    )
  }

  const data = asRecord(response.data) ?? response
  return flattenMetrics(data).map(({ label, value }, index) => makeRecord({ name: label, value }, index, value))
}