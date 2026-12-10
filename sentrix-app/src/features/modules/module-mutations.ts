import type { MobileModuleId } from "./module-view-model"

export type MobileModuleAction = "create" | "edit" | "process" | "upload" | "calculate" | "generate" | "payment" | "export"
export type ModuleFormFieldType = "text" | "number" | "date" | "textarea" | "select" | "json" | "branch" | "user" | "users" | "product" | "product-list" | "sale" | "vehicle" | "quotation" | "kit-list"
export type MobileModuleOptionSource = "branches" | "users" | "products" | "sales" | "vehicles" | "quotations" | "kits"

export type ModuleFormField = {
  name: string
  label: string
  type?: ModuleFormFieldType
  required?: boolean
  placeholder?: string
  help?: string
  defaultValue?: string
  options?: { value: string; label: string }[]
  productIdField?: "productId" | "catalogProductId"
  productOptionValue?: "product" | "catalogProductId"
  productNameField?: string
  productBranchField?: string
  productBranchRequired?: boolean
  referenceIdField?: string
  optionItemLabel?: string
}

export type ModuleActionAvailability = {
  createLabel?: string
  recordActionLabel?: string
  createAction?: MobileModuleAction
  recordAction?: MobileModuleAction
  operationActions?: { label: string; action: MobileModuleAction }[]
  recordSecondaryActionLabel?: string
  recordSecondaryAction?: MobileModuleAction
  recordToggleAction?: boolean
  recordDeleteActionLabel?: string
  readOnlyMessage?: string
}

export type MobileModuleMutation = {
  path: string
  method: "GET" | "POST" | "PUT" | "PATCH"
  body: Record<string, unknown>
}

const options = (...values: string[]) => values.map((value) => ({ value, label: value }))

const today = () => new Date().toISOString().slice(0, 10)
const monthStart = () => `${today().slice(0, 7)}-01`

const availability: Partial<Record<MobileModuleId, ModuleActionAvailability>> = {
  commissions: { createLabel: "Nueva comisión", createAction: "create" },
  "store-orders": { recordActionLabel: "Procesar pedido", recordAction: "process" },
  "store-quote-requests": { recordActionLabel: "Actualizar solicitud", recordAction: "edit" },
  "attendance-management": {
    createLabel: "Registrar asistencia",
    createAction: "create",
    recordActionLabel: "Corregir registro",
    recordAction: "edit",
    recordDeleteActionLabel: "Eliminar",
  },
  installations: { createLabel: "Programar instalación", createAction: "create", recordActionLabel: "Editar instalación", recordAction: "edit", recordDeleteActionLabel: "Eliminar" },
  "installation-kits": { createLabel: "Nuevo kit", createAction: "create", recordActionLabel: "Editar kit", recordAction: "edit", recordDeleteActionLabel: "Eliminar" },
  vehicles: { createLabel: "Nuevo vehículo", createAction: "create", recordActionLabel: "Editar vehículo", recordAction: "edit", recordToggleAction: true, recordDeleteActionLabel: "Eliminar", recordSecondaryActionLabel: "Ver reportes" },
  "products-vehicles": { createLabel: "Asignar producto", createAction: "create", recordActionLabel: "Editar stock", recordAction: "edit", recordDeleteActionLabel: "Eliminar" },
  "inventory-transfers": { createLabel: "Nueva transferencia", createAction: "create" },
  "inventory-traceability": { createLabel: "Registrar lote", createAction: "create" },
  promotions: { recordActionLabel: "Editar promoción", recordAction: "edit" },
  ads: { createLabel: "Subir publicidad", createAction: "upload", recordDeleteActionLabel: "Eliminar" },
  withdrawals: { createLabel: "Nuevo retiro", createAction: "create", recordActionLabel: "Editar retiro", recordAction: "edit" },
  payrolls: {
    createLabel: "Nueva planilla",
    createAction: "create",
    recordActionLabel: "Editar planilla",
    recordAction: "edit",
    recordSecondaryActionLabel: "Registrar pago",
    recordSecondaryAction: "payment",
    operationActions: [
      { label: "Calcular desde asistencia", action: "calculate" },
      { label: "Generar planillas", action: "generate" },
      { label: "Exportar CSV del periodo", action: "export" },
    ],
  },
  "payroll-settings": {
    createLabel: "Configurar empleado",
    createAction: "create",
    recordActionLabel: "Editar configuración",
    recordAction: "edit",
  },
  reports: {
    createLabel: "Programar reporte",
    createAction: "create",
    recordActionLabel: "Ejecutar ahora",
    recordAction: "process",
    recordToggleAction: true,
    recordDeleteActionLabel: "Eliminar",
  },
}

export function getModuleActionAvailability(moduleId: MobileModuleId): ModuleActionAvailability {
  return availability[moduleId] ?? {
    readOnlyMessage: "Este módulo no tiene operaciones de creación o edición disponibles en la API.",
  }
}

const fieldsByModule: Partial<Record<MobileModuleId, Partial<Record<MobileModuleAction, ModuleFormField[]>>>> = {
  commissions: {
    create: [
      { name: "userId", label: "Responsable", type: "user", required: true },
      { name: "saleId", label: "Venta", type: "sale", required: true },
      { name: "amount", label: "Monto", type: "number", required: true },
      { name: "percentage", label: "Porcentaje", type: "number", defaultValue: "0" },
      { name: "type", label: "Tipo", type: "select", defaultValue: "sale", options: options("sale", "installation") },
      { name: "status", label: "Estado", type: "select", defaultValue: "pendiente", options: options("pendiente", "pagada") },
      { name: "date", label: "Fecha", type: "date", defaultValue: today() },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "installerId", label: "Instalador", type: "user", help: "Opcional; se usa para comisiones de instalación." },
      { name: "installerName", label: "Nombre del instalador" },
      { name: "installerCommission", label: "Comisión del instalador", type: "number" },
      { name: "installationDate", label: "Fecha de instalación", type: "date" },
      { name: "clientName", label: "Cliente" },
    ],
  },
  "store-orders": {
    process: [
      { name: "branchId", label: "Sucursal", type: "branch", help: "Opcional; deja vacío para usar la sucursal por defecto." },
      { name: "paymentMethod", label: "Método de pago", type: "select", options: options("cash", "qr", "transfer") },
      { name: "paymentReference", label: "Referencia de pago" },
      { name: "paymentNotes", label: "Notas de pago", type: "textarea" },
      { name: "tax", label: "Impuesto", type: "number" },
    ],
  },
  "store-quote-requests": {
    edit: [
      { name: "status", label: "Estado", type: "select", required: true, defaultValue: "in_progress", options: options("new", "in_progress", "closed") },
      { name: "statusNotes", label: "Notas de estado", type: "textarea" },
      { name: "quotationId", label: "Cotización vinculada", type: "quotation" },
    ],
  },
  "attendance-management": {
    create: [
      { name: "userId", label: "Empleado", type: "user", required: true },
      { name: "date", label: "Fecha", type: "date", required: true, defaultValue: today() },
      { name: "status", label: "Estado", type: "select", defaultValue: "present", options: options("present", "absent", "late", "permission", "sick_leave") },
      { name: "checkIn", label: "Hora de entrada", placeholder: "2026-12-05T08:30:00" },
      { name: "checkOut", label: "Hora de salida", placeholder: "2026-12-05T17:30:00" },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "location", label: "Ubicación" },
    ],
    edit: [
      { name: "status", label: "Estado", type: "select", options: options("present", "absent", "late", "permission", "sick_leave") },
      { name: "checkIn", label: "Hora de entrada (ISO)", placeholder: "2026-12-05T08:30:00" },
      { name: "checkOut", label: "Hora de salida (ISO)", placeholder: "2026-12-05T17:30:00" },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "location", label: "Ubicación" },
      { name: "approvedBy", label: "Aprobado por", type: "user" },
    ],
  },
  installations: {
    create: [
      { name: "serviceType", label: "Tipo de servicio", type: "select", defaultValue: "installation", options: options("installation", "technical_visit") },
      { name: "shift", label: "Turno", type: "select", defaultValue: "morning", options: options("morning", "afternoon") },
      { name: "scheduledAt", label: "Fecha programada", type: "date", required: true, defaultValue: today() },
      { name: "timeStart", label: "Hora de inicio", placeholder: "09:00" },
      { name: "timeEnd", label: "Hora de término", placeholder: "12:00" },
      { name: "clientName", label: "Nombre del cliente", required: true },
      { name: "clientPhone", label: "Teléfono" },
      { name: "clientCi", label: "Documento de identidad" },
      { name: "clientAddress", label: "Dirección", type: "textarea" },
      { name: "saleId", label: "Venta asociada", type: "sale" },
      { name: "vehicleId", label: "Vehículo", type: "vehicle" },
      { name: "installerIds", label: "Instaladores", type: "users", help: "Selecciona uno o varios instaladores." },
      { name: "installerCommission", label: "Comisión del instalador", type: "number" },
      { name: "installationCost", label: "Costo de instalación", type: "number" },
      { name: "installationDetails", label: "Detalle del trabajo", type: "textarea" },
      { name: "technicalDescription", label: "Descripción técnica / motivo de visita", type: "textarea" },
      { name: "technicalDiagnosis", label: "Diagnóstico / hallazgos", type: "textarea" },
      { name: "workToDo", label: "Trabajo o materiales por realizar", type: "textarea" },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "extraChargesApplicable", label: "¿Aplican cargos extra?", type: "select", defaultValue: "false", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "extraChargesNote", label: "Detalle de cargos extra", type: "textarea" },
      { name: "kits", label: "Kits", type: "kit-list", defaultValue: "[]", referenceIdField: "kitId", optionItemLabel: "Kit", help: "Lista opcional de kits y cantidades." },
    ],
    edit: [
      { name: "status", label: "Estado", type: "select", options: options("pendiente", "en-progreso", "completada", "cancelada") },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "workToDo", label: "Trabajo por realizar", type: "textarea" },
      { name: "saleId", label: "Venta asociada", type: "sale" },
      { name: "extraChargesApplicable", label: "¿Aplican cargos extra?", type: "select", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "extraChargesNote", label: "Detalle de cargos extra", type: "textarea" },
    ],
  },
  "installation-kits": {
    create: [
      { name: "name", label: "Nombre", required: true },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "price", label: "Precio", type: "number", required: true, defaultValue: "0" },
      { name: "components", label: "Componentes", type: "product-list", required: true, defaultValue: '[{"name":"","quantity":1}]', productIdField: "productId", productNameField: "name" },
      { name: "features", label: "Características", type: "textarea", help: "Una característica por línea." },
      { name: "warranty", label: "Garantía", defaultValue: "1" },
      { name: "installationIncluded", label: "¿Incluye instalación?", type: "select", defaultValue: "true", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "status", label: "Estado", type: "select", defaultValue: "active", options: options("active", "inactive", "discontinued") },
    ],
    edit: [
      { name: "name", label: "Nombre", required: true },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "price", label: "Precio", type: "number", required: true },
      { name: "components", label: "Componentes", type: "product-list", required: true, productIdField: "productId", productNameField: "name" },
      { name: "features", label: "Características", type: "textarea", help: "Una característica por línea." },
      { name: "warranty", label: "Garantía" },
      { name: "installationIncluded", label: "¿Incluye instalación?", type: "select", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "status", label: "Estado", type: "select", options: options("active", "inactive", "discontinued") },
    ],
  },
  vehicles: {
    create: [
      { name: "placa", label: "Placa", required: true },
      { name: "marca", label: "Marca", required: true },
      { name: "modelo", label: "Modelo", required: true },
      { name: "color", label: "Color" },
      { name: "anio", label: "Año", type: "number" },
      { name: "descripcion", label: "Descripción", type: "textarea" },
      { name: "operatorIds", label: "Operadores", type: "users", help: "Selecciona uno o varios operadores." },
    ],
    edit: [
      { name: "placa", label: "Placa", required: true },
      { name: "marca", label: "Marca", required: true },
      { name: "modelo", label: "Modelo", required: true },
      { name: "color", label: "Color" },
      { name: "anio", label: "Año", type: "number" },
      { name: "descripcion", label: "Descripción", type: "textarea" },
      { name: "operatorIds", label: "Operadores", type: "users", help: "Selecciona uno o varios operadores." },
    ],
  },
  "products-vehicles": {
    create: [
      { name: "vehicleId", label: "Vehículo", type: "vehicle", required: true },
      { name: "productId", label: "Producto", type: "product", required: true, productBranchField: "sourceBranchId" },
      { name: "stock", label: "Stock a asignar", type: "number", required: true, defaultValue: "0" },
      { name: "sourceBranchId", label: "Sucursal de origen", type: "branch" },
      { name: "reason", label: "Motivo" },
    ],
    edit: [{ name: "stock", label: "Stock", type: "number", required: true }],
  },
  "inventory-transfers": {
    create: [
      { name: "fromBranchId", label: "Sucursal de origen", type: "branch", required: true },
      { name: "toBranchId", label: "Sucursal de destino", type: "branch", required: true },
      { name: "items", label: "Productos", type: "product-list", required: true, defaultValue: '[{"catalogProductId":"","quantity":1}]', productIdField: "catalogProductId", productOptionValue: "catalogProductId", productBranchField: "fromBranchId", productBranchRequired: true },
      { name: "notes", label: "Notas", type: "textarea" },
    ],
  },
  "inventory-traceability": {
    create: [
      { name: "branchId", label: "Sucursal", type: "branch", required: true },
      { name: "productId", label: "Producto", type: "product", required: true, productBranchField: "branchId", productBranchRequired: true },
      { name: "lotCode", label: "Código de lote", required: true },
      { name: "quantity", label: "Cantidad", type: "number", required: true, defaultValue: "1" },
      { name: "expiresAt", label: "Fecha de vencimiento", type: "date" },
      { name: "serials", label: "Números de serie", type: "textarea", help: "Separa las series por coma o salto de línea." },
    ],
  },
  promotions: {
    edit: [
      { name: "onSale", label: "Promoción activa", type: "select", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "discountPercent", label: "Descuento (%)", type: "number" },
      { name: "originalPrice", label: "Precio original", type: "number" },
      { name: "salePrice", label: "Precio promocional", type: "number" },
      { name: "saleEndDate", label: "Fin de promoción", type: "date" },
    ],
  },
  withdrawals: {
    create: [
      { name: "products", label: "Productos", type: "product-list", required: true, defaultValue: '[{"productId":"","quantity":1}]', productIdField: "productId", productBranchField: "branchId" },
      { name: "reason", label: "Motivo", required: true },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "userId", label: "Quién recibe", type: "user", required: true },
      { name: "branchId", label: "Sucursal", type: "branch" },
      { name: "status", label: "Estado", type: "select", defaultValue: "completed", options: options("pending", "completed", "cancelled") },
    ],
    edit: [
      { name: "products", label: "Productos", type: "product-list", productIdField: "productId", productBranchField: "branchId" },
      { name: "reason", label: "Motivo" },
      { name: "notes", label: "Notas", type: "textarea" },
      { name: "userId", label: "Quién recibe", type: "user" },
      { name: "status", label: "Estado", type: "select", options: options("pending", "completed", "cancelled") },
    ],
  },
  payrolls: {
    create: [
      { name: "userId", label: "Empleado", type: "user", required: true },
      { name: "periodStart", label: "Inicio del periodo", type: "date", required: true, defaultValue: monthStart() },
      { name: "periodEnd", label: "Fin del periodo", type: "date", required: true, defaultValue: today() },
      { name: "baseSalary", label: "Salario base", type: "number", defaultValue: "0" },
      { name: "hoursWorked", label: "Horas trabajadas", type: "number", defaultValue: "0" },
      { name: "hourlyRate", label: "Tarifa por hora", type: "number", defaultValue: "0" },
      { name: "overtimeHours", label: "Horas extra", type: "number", defaultValue: "0" },
      { name: "overtimeRate", label: "Tarifa de hora extra", type: "number", defaultValue: "0" },
      { name: "salesCommissions", label: "Comisiones de ventas", type: "number", defaultValue: "0" },
      { name: "installCommissions", label: "Comisiones de instalación", type: "number", defaultValue: "0" },
      { name: "bonuses", label: "Bonos", type: "number", defaultValue: "0" },
      { name: "deductions", label: "Deducciones", type: "number", defaultValue: "0" },
      { name: "type", label: "Frecuencia", type: "select", defaultValue: "monthly", options: options("monthly", "biweekly", "weekly", "extra") },
      { name: "status", label: "Estado", type: "select", defaultValue: "pending", options: options("pending", "approved", "paid") },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "notes", label: "Notas", type: "textarea" },
    ],
    edit: [
      { name: "userId", label: "Empleado", type: "user", required: true },
      { name: "periodStart", label: "Inicio del periodo", type: "date", required: true },
      { name: "periodEnd", label: "Fin del periodo", type: "date", required: true },
      { name: "baseSalary", label: "Salario base", type: "number" },
      { name: "hoursWorked", label: "Horas trabajadas", type: "number" },
      { name: "hourlyRate", label: "Tarifa por hora", type: "number" },
      { name: "overtimeHours", label: "Horas extra", type: "number" },
      { name: "overtimeRate", label: "Tarifa de hora extra", type: "number" },
      { name: "salesCommissions", label: "Comisiones de ventas", type: "number" },
      { name: "installCommissions", label: "Comisiones de instalación", type: "number" },
      { name: "bonuses", label: "Bonos", type: "number" },
      { name: "deductions", label: "Deducciones", type: "number" },
      { name: "type", label: "Frecuencia", type: "select", options: options("monthly", "biweekly", "weekly", "extra") },
      { name: "status", label: "Estado", type: "select", options: options("pending", "approved", "paid") },
      { name: "description", label: "Descripción", type: "textarea" },
      { name: "notes", label: "Notas", type: "textarea" },
    ],
    calculate: [
      { name: "userId", label: "Empleado", type: "user", required: true },
      { name: "periodStart", label: "Inicio del periodo", type: "date", required: true, defaultValue: monthStart() },
      { name: "periodEnd", label: "Fin del periodo", type: "date", required: true, defaultValue: today() },
    ],
    generate: [
      { name: "periodStart", label: "Inicio del periodo", type: "date", required: true, defaultValue: monthStart() },
      { name: "periodEnd", label: "Fin del periodo", type: "date", required: true, defaultValue: today() },
      { name: "userIds", label: "Empleados", type: "users", help: "Opcional; vacío genera planillas para todos los usuarios activos." },
      { name: "bonuses", label: "Bonos", type: "number", defaultValue: "0" },
      { name: "deductions", label: "Deducciones", type: "number", defaultValue: "0" },
    ],
    payment: [
      { name: "paymentMethod", label: "Método de pago", type: "select", required: true, defaultValue: "bank_transfer", options: options("cash", "bank_transfer", "check", "qr_wallet") },
      { name: "paymentDate", label: "Fecha de pago", type: "date", required: true, defaultValue: today() },
      { name: "bankName", label: "Banco", help: "Requerido para transferencia bancaria." },
      { name: "accountNumber", label: "Número de cuenta", help: "Requerido para transferencia bancaria." },
      { name: "transactionReference", label: "Referencia de transacción", help: "Requerida para transferencia bancaria." },
      { name: "checkNumber", label: "Número de cheque" },
      { name: "walletName", label: "Billetera digital" },
      { name: "walletNumber", label: "Número de billetera" },
      { name: "walletReference", label: "Referencia de billetera" },
      { name: "notes", label: "Notas", type: "textarea" },
    ],
  },
  "payroll-settings": {
    create: [
      { name: "userId", label: "Empleado", type: "user", required: true },
      { name: "salaryType", label: "Tipo de salario", type: "select", defaultValue: "monthly", options: options("monthly", "hourly", "daily") },
      { name: "baseSalary", label: "Salario base", type: "number", defaultValue: "0" },
      { name: "hourlyRate", label: "Tarifa por hora", type: "number", defaultValue: "0" },
      { name: "standardHoursPerDay", label: "Horas por día", type: "number", defaultValue: "8" },
      { name: "standardDaysPerWeek", label: "Días por semana", type: "number", defaultValue: "5" },
      { name: "overtimeEnabled", label: "Horas extra habilitadas", type: "select", defaultValue: "true", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "overtimeMultiplier", label: "Multiplicador de horas extra", type: "number", defaultValue: "1.5" },
      { name: "salesCommissionRate", label: "Comisión de ventas (%)", type: "number", defaultValue: "0" },
      { name: "installCommissionRate", label: "Comisión de instalación (%)", type: "number", defaultValue: "0" },
      { name: "taxRate", label: "Impuesto (%)", type: "number", defaultValue: "0" },
      { name: "socialSecurityRate", label: "Seguridad social (%)", type: "number", defaultValue: "0" },
      { name: "transportAllowance", label: "Asignación de transporte", type: "number", defaultValue: "0" },
      { name: "foodAllowance", label: "Asignación de alimentación", type: "number", defaultValue: "0" },
    ],
    edit: [
      { name: "salaryType", label: "Tipo de salario", type: "select", options: options("monthly", "hourly", "daily") },
      { name: "baseSalary", label: "Salario base", type: "number" },
      { name: "hourlyRate", label: "Tarifa por hora", type: "number" },
      { name: "standardHoursPerDay", label: "Horas por día", type: "number" },
      { name: "standardDaysPerWeek", label: "Días por semana", type: "number" },
      { name: "overtimeEnabled", label: "Horas extra habilitadas", type: "select", options: [{ value: "true", label: "Sí" }, { value: "false", label: "No" }] },
      { name: "overtimeMultiplier", label: "Multiplicador de horas extra", type: "number" },
      { name: "salesCommissionRate", label: "Comisión de ventas (%)", type: "number" },
      { name: "installCommissionRate", label: "Comisión de instalación (%)", type: "number" },
      { name: "taxRate", label: "Impuesto (%)", type: "number" },
      { name: "socialSecurityRate", label: "Seguridad social (%)", type: "number" },
      { name: "transportAllowance", label: "Asignación de transporte", type: "number" },
      { name: "foodAllowance", label: "Asignación de alimentación", type: "number" },
    ],
  },
  reports: {
    create: [
      { name: "name", label: "Nombre", required: true, placeholder: "Resumen semanal" },
      { name: "reportType", label: "Reporte", type: "select", required: true, defaultValue: "sales", options: [{ value: "sales", label: "Ventas" }, { value: "web-sales", label: "Ventas web" }, { value: "inventory", label: "Inventario" }, { value: "financial", label: "Financiero" }, { value: "analytics", label: "Analítica" }] },
      { name: "frequency", label: "Frecuencia", type: "select", required: true, defaultValue: "weekly", options: [{ value: "daily", label: "Diaria" }, { value: "weekly", label: "Semanal" }, { value: "monthly", label: "Mensual" }] },
      { name: "deliveryEmail", label: "Correo de entrega", placeholder: "equipo@empresa.com" },
    ],
  },
}

export function getModuleFormFields(moduleId: MobileModuleId, action: MobileModuleAction): ModuleFormField[] {
  return fieldsByModule[moduleId]?.[action] ?? []
}

export function getModuleFormOptionSources(fields: ModuleFormField[]): MobileModuleOptionSource[] {
  const sources = new Set<MobileModuleOptionSource>()
  for (const field of fields) {
    if (field.type === "branch") sources.add("branches")
    if (field.type === "user" || field.type === "users") sources.add("users")
    if (field.type === "product" || field.type === "product-list") sources.add("products")
    if (field.type === "sale") sources.add("sales")
    if (field.type === "vehicle") sources.add("vehicles")
    if (field.type === "quotation") sources.add("quotations")
    if (field.type === "kit-list") sources.add("kits")
    if (field.productBranchField) sources.add("branches")
  }
  return [...sources]
}

export function getInitialModuleFormValues(
  moduleId: MobileModuleId,
  action: MobileModuleAction,
  source?: Record<string, unknown>,
): Record<string, string> {
  return Object.fromEntries(getModuleFormFields(moduleId, action).map((field) => {
    const value = source?.[field.name]
    if (value === null || value === undefined) return [field.name, field.defaultValue ?? ""]
    if (field.type === "json" || field.type === "product-list" || field.type === "kit-list") return [field.name, JSON.stringify(value, null, 2)]
    if (field.type === "date") return [field.name, String(value).slice(0, 10)]
    if (Array.isArray(value)) return [field.name, value.join(", ")]
    return [field.name, String(value)]
  }))
}

function parseJsonField(values: Record<string, string>, name: string): unknown {
  const value = values[name]?.trim()
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) throw new Error()
    return parsed
  } catch {
    throw new Error(`El campo ${name} debe contener una lista JSON válida.`)
  }
}

function numberField(values: Record<string, string>, name: string, fallback = 0): number {
  const value = values[name]?.trim()
  if (!value) return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new Error(`Ingresa un número válido para ${name}.`)
  return parsed
}

function positiveIntegerField(values: Record<string, string>, name: string): number {
  const parsed = numberField(values, name)
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`${name} debe ser un entero mayor que cero.`)
  return parsed
}

function listField(value: string | undefined): string[] {
  return (value ?? "").split(/[\n,]+/).map((item) => item.trim()).filter(Boolean)
}

function requiredRecordId(recordId: string | undefined): string {
  if (!recordId) throw new Error("No se encontró el identificador del registro para editarlo.")
  return encodeURIComponent(recordId)
}

export function buildMobileModuleMutation(
  moduleId: MobileModuleId,
  action: MobileModuleAction,
  recordId: string | undefined,
  values: Record<string, string>,
): MobileModuleMutation {
  for (const field of getModuleFormFields(moduleId, action)) {
    if (field.required && !values[field.name]?.trim()) throw new Error(`Completa el campo ${field.label}.`)
  }

  switch (moduleId) {
    case "reports":
      if (action === "create") {
        if (values.name.trim().length < 3) throw new Error("El nombre del reporte debe tener al menos 3 caracteres.")
        return {
          path: "/api/reports/schedules",
          method: "POST",
          body: {
            name: values.name.trim(),
            reportType: values.reportType,
            frequency: values.frequency,
            deliveryEmail: values.deliveryEmail.trim(),
          },
        }
      }
      if (action === "edit") {
        if (values.enabled !== "true" && values.enabled !== "false") throw new Error("El estado del reporte no es válido.")
        return {
          path: "/api/reports/schedules",
          method: "PATCH",
          body: { id: recordId, enabled: values.enabled === "true" },
        }
      }
      if (action === "process") {
        if (!recordId) throw new Error("No se encontró el identificador de la programación.")
        return {
          path: "/api/reports/schedules/run",
          method: "POST",
          body: { id: recordId },
        }
      }
      throw new Error("Esta operación no está disponible para programaciones de reportes.")
    case "commissions": {
      const amount = numberField(values, "amount")
      if (amount <= 0) throw new Error("El monto debe ser mayor que cero.")
      return {
        path: "/api/commissions",
        method: "POST",
        body: {
          ...values,
          amount,
          percentage: numberField(values, "percentage"),
          installerCommission: values.installerCommission ? numberField(values, "installerCommission") : undefined,
          date: values.date ? new Date(values.date).toISOString() : undefined,
          installationDate: values.installationDate ? new Date(values.installationDate).toISOString() : undefined,
        },
      }
    }
    case "store-orders":
      return {
        path: `/api/store-admin/orders/${requiredRecordId(recordId)}/process`,
        method: "POST",
        body: { ...values, tax: values.tax ? numberField(values, "tax") : undefined },
      }
    case "store-quote-requests":
      return { path: `/api/store-admin/quote-requests/${requiredRecordId(recordId)}`, method: "PATCH", body: values }
    case "installations":
      if (action === "edit") {
        return {
          path: `/api/installations/${requiredRecordId(recordId)}`,
          method: "PATCH",
          body: {
            ...values,
            extraChargesApplicable: values.extraChargesApplicable ? values.extraChargesApplicable === "true" : undefined,
          },
        }
      }
      const kits = (parseJsonField(values, "kits") as Record<string, unknown>[]).map((kit) => ({
        kitId: String(kit.kitId ?? "").trim(),
        quantity: Number(kit.quantity ?? 1),
      }))
      if (kits.some((kit) => !kit.kitId || !Number.isInteger(kit.quantity) || kit.quantity < 1)) {
        throw new Error("Cada kit debe incluir una selección y una cantidad entera mayor que cero.")
      }
      return {
        path: "/api/installations",
        method: "POST",
        body: {
          ...(recordId && values.serviceType === "technical_visit" ? { id: recordId } : {}),
          ...values,
          scheduledAt: values.scheduledAt ? new Date(`${values.scheduledAt}T${values.timeStart || "09:00"}:00`).toISOString() : undefined,
          installerCommission: values.installerCommission ? numberField(values, "installerCommission") : undefined,
          installationCost: values.installationCost ? numberField(values, "installationCost") : undefined,
          extraChargesApplicable: values.extraChargesApplicable === "true",
          installerIds: listField(values.installerIds),
          kits,
        },
      }
    case "installation-kits":
      {
        type KitComponentPayload = { name?: unknown; quantity: number; [key: string]: unknown }
        const components: KitComponentPayload[] = (parseJsonField(values, "components") as Record<string, unknown>[]).map((component) => ({
          ...component,
          quantity: Number(component.quantity),
        }))
        if (components.length === 0 || components.some((component) => typeof component.name !== "string" || !component.name.trim() || !Number.isFinite(component.quantity) || component.quantity < 1)) {
          throw new Error("Cada componente debe tener nombre y cantidad mayor que cero.")
        }
        return {
          path: action === "edit" ? `/api/installation-kits/${requiredRecordId(recordId)}` : "/api/installation-kits",
          method: action === "edit" ? "PUT" : "POST",
          body: {
            ...values,
            price: numberField(values, "price"),
            components,
            features: listField(values.features),
            installationIncluded: values.installationIncluded !== "false",
          },
        }
      }
    case "vehicles":
      return {
        path: action === "edit" ? `/api/vehicles/${requiredRecordId(recordId)}` : "/api/vehicles",
        method: action === "edit" ? "PUT" : "POST",
        body: { ...values, anio: values.anio ? numberField(values, "anio") : null, operatorIds: listField(values.operatorIds) },
      }
    case "products-vehicles":
      return action === "edit"
        ? { path: `/api/products-vehicles/${requiredRecordId(recordId)}`, method: "PUT", body: { stock: numberField(values, "stock") } }
        : {
            path: "/api/products-vehicles",
            method: "POST",
            body: { ...values, stock: numberField(values, "stock") },
          }
    case "inventory-transfers":
      {
        const items = (parseJsonField(values, "items") as Record<string, unknown>[]).map((item) => ({
          catalogProductId: String(item.catalogProductId ?? "").trim(),
          quantity: Number(item.quantity),
        }))
        if (values.fromBranchId === values.toBranchId) throw new Error("Las sucursales de origen y destino deben ser diferentes.")
        if (items.length === 0 || items.some((item) => !item.catalogProductId || !Number.isFinite(item.quantity) || item.quantity <= 0)) {
          throw new Error("Cada producto transferido debe incluir un ID de catálogo y una cantidad válida.")
        }
        return { path: "/api/stock-transfers", method: "POST", body: { ...values, items } }
      }
    case "inventory-traceability":
      return {
        path: "/api/inventory/traceability",
        method: "POST",
        body: {
          ...values,
          quantity: positiveIntegerField(values, "quantity"),
          expiresAt: values.expiresAt || null,
          serials: listField(values.serials),
        },
      }
    case "promotions": {
      const onSale = values.onSale === "true"
      const originalPrice = numberField(values, "originalPrice")
      const discountPercent = numberField(values, "discountPercent")
      return {
        path: `/api/admin/products-catalog/${requiredRecordId(recordId)}/promotion`,
        method: "PATCH",
        body: {
          onSale,
          discountPercent: onSale ? discountPercent : null,
          originalPrice: onSale ? originalPrice : null,
          salePrice: onSale ? numberField(values, "salePrice", Math.round(originalPrice * (1 - discountPercent / 100) * 100) / 100) : originalPrice,
          saleEndDate: onSale ? values.saleEndDate || null : null,
        },
      }
    }
    case "withdrawals": {
      const products = values.products?.trim() ? parseJsonField(values, "products") as Record<string, unknown>[] : undefined
      if (action !== "edit" && (!products?.length || products.some((product) => !String(product.productId ?? "").trim() || !Number.isInteger(Number(product.quantity)) || Number(product.quantity) <= 0))) {
        throw new Error("Agrega al menos un producto con una cantidad entera mayor que cero.")
      }
      return {
        path: action === "edit" ? `/api/withdrawals/${requiredRecordId(recordId)}` : "/api/withdrawals",
        method: action === "edit" ? "PUT" : "POST",
        body: { ...values, products },
      }
    }
    case "payrolls": {
      if (action === "calculate") {
        return {
          path: "/api/payrolls/calculate-from-attendance",
          method: "POST",
          body: { userId: values.userId, periodStart: values.periodStart, periodEnd: values.periodEnd },
        }
      }
      if (action === "generate") {
        const userIds = listField(values.userIds)
        return {
          path: "/api/payrolls/generate",
          method: "POST",
          body: {
            periodStart: values.periodStart,
            periodEnd: values.periodEnd,
            userIds: userIds.length ? userIds : undefined,
            bonuses: numberField(values, "bonuses"),
            deductions: numberField(values, "deductions"),
          },
        }
      }
      if (action === "payment") {
        if (!recordId) throw new Error("No se encontró la planilla para registrar el pago.")
        return {
          path: `/api/payrolls/${requiredRecordId(recordId)}/payment`,
          method: "POST",
          body: {
            paymentMethod: values.paymentMethod,
            paymentDate: values.paymentDate,
            bankName: values.bankName || undefined,
            accountNumber: values.accountNumber || undefined,
            transactionReference: values.transactionReference || undefined,
            checkNumber: values.checkNumber || undefined,
            walletName: values.walletName || undefined,
            walletNumber: values.walletNumber || undefined,
            walletReference: values.walletReference || undefined,
            notes: values.notes || undefined,
          },
        }
      }
      if (action === "export") {
        return { path: "/api/payrolls/export", method: "GET", body: {} }
      }
      const baseSalary = numberField(values, "baseSalary")
      const hoursWorked = numberField(values, "hoursWorked")
      const hourlyRate = numberField(values, "hourlyRate")
      const overtimeHours = numberField(values, "overtimeHours")
      const overtimeRate = numberField(values, "overtimeRate")
      const salesCommissions = numberField(values, "salesCommissions")
      const installCommissions = numberField(values, "installCommissions")
      const bonuses = numberField(values, "bonuses")
      const deductions = numberField(values, "deductions")
      const grossPay = Math.round((baseSalary + hoursWorked * hourlyRate + overtimeHours * overtimeRate + salesCommissions + installCommissions + bonuses) * 100) / 100
      return {
        path: action === "edit" ? `/api/payrolls/${requiredRecordId(recordId)}` : "/api/payrolls",
        method: action === "edit" ? "PUT" : "POST",
        body: {
          ...values,
          baseSalary,
          hoursWorked,
          hourlyRate,
          overtimeHours,
          overtimeRate,
          salesCommissions,
          installCommissions,
          bonuses,
          deductions,
          grossPay,
          netPay: Math.round((grossPay - deductions) * 100) / 100,
        },
      }
    }
    case "payroll-settings": {
      const overtimeEnabled = values.overtimeEnabled || "true"
      if (overtimeEnabled !== "true" && overtimeEnabled !== "false") {
        throw new Error("El estado de horas extra no es válido.")
      }
      const salaryType = values.salaryType || "monthly"
      if (!options("monthly", "hourly", "daily").some((option) => option.value === salaryType)) {
        throw new Error("El tipo de salario no es válido.")
      }
      const settings = {
        salaryType,
        baseSalary: numberField(values, "baseSalary"),
        hourlyRate: numberField(values, "hourlyRate"),
        standardHoursPerDay: numberField(values, "standardHoursPerDay", 8),
        standardDaysPerWeek: numberField(values, "standardDaysPerWeek", 5),
        overtimeEnabled: overtimeEnabled === "true",
        overtimeMultiplier: numberField(values, "overtimeMultiplier", 1.5),
        salesCommissionRate: numberField(values, "salesCommissionRate"),
        installCommissionRate: numberField(values, "installCommissionRate"),
        taxRate: numberField(values, "taxRate"),
        socialSecurityRate: numberField(values, "socialSecurityRate"),
        transportAllowance: numberField(values, "transportAllowance"),
        foodAllowance: numberField(values, "foodAllowance"),
      }
      for (const [field, value] of Object.entries(settings)) {
        if (typeof value === "number" && value < 0) {
          throw new Error(`El campo ${field} no puede ser negativo.`)
        }
      }
      if (!Number.isInteger(settings.standardDaysPerWeek)) {
        throw new Error("Los días por semana deben ser un número entero.")
      }
      if (settings.overtimeMultiplier < 1) {
        throw new Error("El multiplicador de horas extra debe ser al menos 1.")
      }
      return action === "edit"
        ? {
            path: `/api/payroll-settings/${requiredRecordId(recordId)}`,
            method: "PATCH",
            body: settings,
          }
        : {
            path: "/api/payroll-settings",
            method: "POST",
            body: { userId: values.userId, ...settings },
          }
    }
    case "attendance-management":
      return action === "edit"
        ? {
            path: `/api/attendances/${requiredRecordId(recordId)}`,
            method: "PATCH",
            body: {
              status: values.status || undefined,
              checkIn: values.checkIn || null,
              checkOut: values.checkOut || null,
              notes: values.notes || null,
              location: values.location || null,
              approvedBy: values.approvedBy || null,
            },
          }
        : {
            path: "/api/attendances",
            method: "POST",
            body: {
              userId: values.userId,
              date: values.date,
              status: values.status || undefined,
              checkIn: values.checkIn || null,
              checkOut: values.checkOut || null,
              notes: values.notes || null,
              location: values.location || null,
            },
          }
    default:
      throw new Error("Este módulo no permite esta operación.")
  }
}