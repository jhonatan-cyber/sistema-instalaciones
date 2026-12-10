import { createHash } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import { auth } from "@/lib/auth"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"
import {
  AttendanceConflictError,
  AttendanceNotFoundError,
  AttendanceValidationError,
} from "@/modules/attendances/domain/attendance"
import { checkInAttendanceWithPrisma, checkOutAttendanceWithPrisma } from "@/modules/attendances/interface/api/attendances"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { closeCashRecordWithPrisma } from "@/modules/cash/interface/api/close-cash-record"
import { createCashRecordWithPrisma } from "@/modules/cash/interface/api/create-cash-record"
import { createCashWithdrawalWithPrisma } from "@/modules/cash/interface/api/create-cash-withdrawal"
import { getOpenCashRecordWithPrisma } from "@/modules/cash/interface/api/get-open-cash-record"
import { ExpenseDomainError } from "@/modules/expenses/domain/errors"
import { createExpenseWithPrisma } from "@/modules/expenses/interface/api/create-expense"
import { InventoryDomainError } from "@/modules/inventory/domain/errors"
import { applyInventoryStockAdjustment } from "@/modules/inventory/infrastructure/prisma/stock-adjustments"
import { SalesDomainError } from "@/modules/sales/domain/errors"
import { createSaleWithPrisma } from "@/modules/sales/interface/api/create-sale"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import { BranchNotFoundError, BranchValidationError } from "@/modules/branches/domain/branch"
import { BranchSchema } from "@/modules/branches/application/validations/branch"
import { BrandValidationError } from "@/modules/brands/domain/brand"
import { BrandSchema } from "@/modules/brands/application/validations/brand"
import {
  createBranch,
  deleteBranch,
  toggleBranchActive,
  updateBranch,
} from "@/modules/branches/interface/api/branches"
import {
  createBrandWithPrisma,
  deleteBrandWithPrisma,
  toggleBrandWithPrisma,
  updateBrandWithPrisma,
} from "@/modules/brands/interface/api/brands"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { prepareMobileSale } from "../_lib/sales"

export const dynamic = "force-dynamic"

const MAX_OPERATIONS_PER_REQUEST = 25

type MobileOperationType =
  | "sale.create"
  | "inventory.adjust"
  | "attendance.check-in"
  | "attendance.check-out"
  | "cash.open"
  | "cash.close"
  | "cash.withdrawal"
  | "expense.create"
  | "branch.create"
  | "branch.update"
  | "branch.set-active"
  | "branch.delete"
  | "brand.create"
  | "brand.update"
  | "brand.set-active"
  | "brand.delete"

type MobileSyncOperation = {
  operationId: string
  type: MobileOperationType
  occurredAt: string
  branchId: string | null
  payload: Record<string, unknown>
}

type MobileAccess = { userId: string; userRole?: string }

class MobileSyncRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = "MobileSyncRequestError"
  }
}

class MobileSyncConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "MobileSyncConflictError"
  }
}

class MobileSyncRejectionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "MobileSyncRejectionError"
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value))
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(",")}}`
  }
  return JSON.stringify(value) ?? "null"
}

function hashOperation(operation: MobileSyncOperation): string {
  return createHash("sha256")
    .update(stableStringify({
      type: operation.type,
      occurredAt: operation.occurredAt,
      branchId: operation.branchId,
      payload: operation.payload,
    }))
    .digest("hex")
}

function boliviaDate(occurredAt: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(new Date(occurredAt))
    .reduce((values, part) => {
      if (part.type !== "literal") values[part.type] = part.value
      return values
    }, {} as Record<string, string>)
  return `${parts.year}-${parts.month}-${parts.day}`
}

function validateOperation(value: unknown): MobileSyncOperation {
  if (!isRecord(value)) throw new Error("Operación inválida")
  if (typeof value.operationId !== "string" || !value.operationId.trim() || value.operationId.length > 128) {
    throw new Error("operationId inválido")
  }

  const types: MobileOperationType[] = [
    "sale.create",
    "inventory.adjust",
    "attendance.check-in",
    "attendance.check-out",
    "cash.open",
    "cash.close",
    "cash.withdrawal",
    "expense.create",
    "branch.create",
    "branch.update",
    "branch.set-active",
    "branch.delete",
    "brand.create",
    "brand.update",
    "brand.set-active",
    "brand.delete",
  ]
  if (typeof value.type !== "string" || !types.includes(value.type as MobileOperationType)) {
    throw new Error("Tipo de operación inválido")
  }
  if (typeof value.occurredAt !== "string" || Number.isNaN(Date.parse(value.occurredAt))) {
    throw new Error("occurredAt inválido")
  }
  if (value.branchId !== null && value.branchId !== undefined && typeof value.branchId !== "string") {
    throw new Error("branchId inválido")
  }
  if (
    ["branch.update", "branch.set-active", "branch.delete", "cash.withdrawal"].includes(String(value.type)) &&
    (typeof value.branchId !== "string" || !value.branchId)
  ) {
    throw new Error("branchId es requerido para esta operación")
  }
  if (!isRecord(value.payload)) throw new Error("payload inválido")
  if (value.type === "brand.create" && (typeof value.payload.id !== "string" || !value.payload.id.trim())) {
    throw new Error("ID de marca requerido para sincronizar la creación")
  }
  if (
    value.type === "cash.withdrawal" &&
    (typeof value.payload.cashRecordId !== "string" ||
      !value.payload.cashRecordId.trim() ||
      !Number.isFinite(Number(value.payload.amount)) ||
      typeof value.payload.reason !== "string" ||
      typeof value.payload.idempotencyKey !== "string")
  ) {
    throw new Error("Datos de retiro de caja inválidos")
  }
  if (
    ["brand.update", "brand.set-active", "brand.delete"].includes(String(value.type)) &&
    (typeof value.payload.brandId !== "string" || !value.payload.brandId.trim())
  ) {
    throw new Error("brandId es requerido para esta operación")
  }

  return {
    operationId: value.operationId,
    type: value.type as MobileOperationType,
    occurredAt: new Date(value.occurredAt).toISOString(),
    branchId: typeof value.branchId === "string" ? value.branchId : null,
    payload: value.payload,
  }
}

function permissionFor(type: MobileOperationType, payload: Record<string, unknown>): [string, string] {
  switch (type) {
    case "sale.create":
      return ["sales", "create"]
    case "inventory.adjust":
      return ["inventory", "edit"]
    case "attendance.check-in":
      return ["asistencias", "create"]
    case "attendance.check-out":
      return ["asistencias", "edit"]
    case "cash.open":
      return ["cash", "create"]
    case "cash.close":
      return ["cash", "edit"]
    case "cash.withdrawal":
      return ["cash", "edit"]
    case "expense.create":
      return ["expenses", "create"]
    case "branch.create":
      return ["branches", "create"]
    case "branch.update":
    case "branch.set-active":
      return ["branches", "edit"]
    case "branch.delete":
      return ["branches", "delete"]
    case "brand.create":
      return ["brands", "create"]
    case "brand.update":
      return ["brands", "edit"]
    case "brand.set-active":
      return ["brands", payload.active === true ? "activate" : "deactivate"]
    case "brand.delete":
      return ["brands", "delete"]
  }
}

function parseBranchInput(payload: Record<string, unknown>) {
  const parsed = BranchSchema.safeParse(payload)
  if (!parsed.success) {
    throw new MobileSyncRejectionError(parsed.error.issues[0]?.message || "Datos de sucursal inválidos")
  }
  return parsed.data
}

function parseBrandInput(payload: Record<string, unknown>) {
  const parsed = BrandSchema.safeParse({ name: payload.name, logo: payload.logo })
  if (!parsed.success) {
    throw new MobileSyncRejectionError(parsed.error.issues[0]?.message || "Datos de marca inválidos")
  }
  return parsed.data
}

async function checkOperationPermission(
  request: NextRequest,
  type: MobileOperationType,
  payload: Record<string, unknown>,
): Promise<{ error: string } | { access: MobileAccess }> {
  const [resource, action] = permissionFor(type, payload)
  const access = await requirePermission(request, resource, action)
  if (isPermissionError(access)) {
    if (access.status === 401) throw new MobileSyncRequestError("Sesión expirada", 401)
    return { error: "Permiso insuficiente para esta operación" }
  }
  return { access: access as MobileAccess }
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue
}

async function saveReceiptResult(
  userId: string,
  operationId: string,
  status: "synced" | "conflict" | "rejected",
  result: Record<string, unknown>,
  message: string | null = null,
) {
  await prisma.mobileSyncReceipt.update({
    where: { userId_operationId: { userId, operationId } },
    data: {
      status,
      result: asJson(result),
      errorMessage: message,
      updatedAt: new Date(),
    },
  })
}

async function executeOperation(
  userId: string,
  operation: MobileSyncOperation,
  branchId: string | undefined,
): Promise<{ status: "synced" | "conflict" | "rejected"; message?: string; result?: Record<string, unknown> }> {
  try {
    const payload = operation.payload
    const occurredAt = new Date(operation.occurredAt)
    const operationDate = boliviaDate(operation.occurredAt)

    switch (operation.type) {
      case "sale.create": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para registrar ventas")
        if (typeof payload.clientName !== "string" || !Array.isArray(payload.items) || !payload.items.length) {
          throw new MobileSyncRejectionError("Cliente y productos son requeridos")
        }

        const saleInput = await prepareMobileSale(
          prisma,
          userId,
          branchId,
          payload,
          occurredAt.toISOString(),
        )
        const sale = (await createSaleWithPrisma(prisma, saleInput)) as {
          id: string
          total: number
        }
        return { status: "synced", result: { saleId: sale.id, total: sale.total, branchId } }
      }

      case "inventory.adjust": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para ajustar inventario")
        if (typeof payload.productId !== "string" || !Number.isSafeInteger(payload.delta) || payload.delta === 0) {
          throw new MobileSyncRejectionError("Ajuste de inventario inválido")
        }
        const product = await prisma.$transaction((transaction) =>
          applyInventoryStockAdjustment(transaction, {
            productId: payload.productId as string,
            delta: payload.delta as number,
            branchId,
            requireActive: true,
          }),
        )
        return { status: "synced", result: { productId: product.id, branchId, stock: product.stock } }
      }

      case "attendance.check-in": {
        const attendance = await checkInAttendanceWithPrisma({
          userId,
          location: typeof payload.location === "string" ? payload.location : null,
          date: operationDate,
          occurredAt: operation.occurredAt,
        })
        return {
          status: "synced",
          result: { attendanceId: attendance.id, date: attendance.date, checkIn: attendance.checkIn },
        }
      }

      case "attendance.check-out": {
        const date = typeof payload.date === "string" ? payload.date : operationDate
        const attendance = await checkOutAttendanceWithPrisma({
          userId,
          date,
          occurredAt: operation.occurredAt,
        })
        return {
          status: "synced",
          result: { attendanceId: attendance.id, date: attendance.date, checkOut: attendance.checkOut },
        }
      }

      case "cash.open": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para abrir caja")
        const openingBalance = Number(payload.openingBalance)
        if (!Number.isFinite(openingBalance) || openingBalance < 0) {
          throw new MobileSyncRejectionError("Saldo inicial de caja inválido")
        }
        const openCash = (await getOpenCashRecordWithPrisma(prisma, {
          branchId,
        })) as { isOpen: boolean }
        if (openCash.isOpen) throw new MobileSyncConflictError("Ya existe una caja abierta para esta sucursal")
        const cashRecord = (await createCashRecordWithPrisma(prisma, {
          date: operationDate,
          openingBalance,
          cashIncome: 0,
          cashExpenses: 0,
          closingBalance: openingBalance,
          userId,
          branchId,
          status: "open",
          notes: typeof payload.notes === "string" ? payload.notes : null,
        })) as { id: string; closingBalance: number | string }
        return {
          status: "synced",
          result: { cashRecordId: cashRecord.id, branchId, closingBalance: cashRecord.closingBalance },
        }
      }

      case "cash.close": {
        if (!branchId || typeof payload.cashRecordId !== "string") {
          throw new MobileSyncRejectionError("Registro de caja o sucursal inválidos")
        }
        const finalCashCount = Number(payload.finalCashCount)
        if (!Number.isFinite(finalCashCount) || finalCashCount < 0) {
          throw new MobileSyncRejectionError("Monto final de caja inválido")
        }

        let cashRecordId = payload.cashRecordId
        if (cashRecordId.startsWith("offline:")) {
          const openOperationId = cashRecordId.slice("offline:".length)
          const openingReceipt = await prisma.mobileSyncReceipt.findUnique({
            where: { userId_operationId: { userId, operationId: openOperationId } },
          })
          if (openingReceipt?.status !== "synced" || !isRecord(openingReceipt.result)) {
            throw new MobileSyncConflictError("La apertura de caja todavía no se ha sincronizado")
          }
          if (openingReceipt.branchId !== branchId) {
            throw new MobileSyncConflictError("La caja abierta pertenece a otra sucursal")
          }
          cashRecordId = String(openingReceipt.result.cashRecordId || "")
        }

        const existingCashRecord = await prisma.cashRecord.findUnique({
          where: { id: cashRecordId },
          select: { id: true, branchId: true },
        })
        if (!existingCashRecord || existingCashRecord.branchId !== branchId) {
          throw new MobileSyncConflictError("La caja no existe en la sucursal seleccionada")
        }

        const closed = (await closeCashRecordWithPrisma(prisma, {
          cashRecordId,
          finalCashCount,
          notes: typeof payload.notes === "string" ? payload.notes : null,
          discrepancies: Array.isArray(payload.discrepancies) ? payload.discrepancies : [],
          closedByUserId: userId,
          closedByLabel: userId,
        })) as { id: string; status: string }
        return { status: "synced", result: { cashRecordId: closed.id, branchId, status: closed.status } }
      }

      case "cash.withdrawal": {
        if (!branchId || typeof payload.cashRecordId !== "string") {
          throw new MobileSyncRejectionError("Registro de caja o sucursal inválidos")
        }
        const amount = Number(payload.amount)
        if (
          !Number.isFinite(amount) ||
          amount <= 0 ||
          typeof payload.reason !== "string" ||
          typeof payload.idempotencyKey !== "string"
        ) {
          throw new MobileSyncRejectionError("Datos de retiro de caja inválidos")
        }

        let cashRecordId = payload.cashRecordId
        if (cashRecordId.startsWith("offline:")) {
          const openOperationId = cashRecordId.slice("offline:".length)
          const openingReceipt = await prisma.mobileSyncReceipt.findUnique({
            where: { userId_operationId: { userId, operationId: openOperationId } },
          })
          if (openingReceipt?.status !== "synced" || !isRecord(openingReceipt.result)) {
            throw new MobileSyncConflictError("La apertura de caja todavía no se ha sincronizado")
          }
          if (openingReceipt.branchId !== branchId) {
            throw new MobileSyncConflictError("La caja abierta pertenece a otra sucursal")
          }
          cashRecordId = String(openingReceipt.result.cashRecordId || "")
        }

        const existingCashRecord = await prisma.cashRecord.findUnique({
          where: { id: cashRecordId },
          select: { id: true, branchId: true },
        })
        if (!existingCashRecord || existingCashRecord.branchId !== branchId) {
          throw new MobileSyncConflictError("La caja no existe en la sucursal seleccionada")
        }

        const withdrawal = await createCashWithdrawalWithPrisma(prisma, {
          cashRecordId,
          branchId,
          userId,
          amount,
          reason: payload.reason,
          notes: typeof payload.notes === "string" ? payload.notes : null,
          idempotencyKey: payload.idempotencyKey,
        })
        return { status: "synced", result: { cashRecordId, branchId, withdrawal } }
      }

      case "expense.create": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para registrar gastos")
        const expense = (await createExpenseWithPrisma(prisma, {
          date: operationDate,
          description: payload.description as string,
          amount: payload.amount as number,
          category: payload.category as string,
          notes: typeof payload.notes === "string" ? payload.notes : null,
          branchId,
          responsibleUserId: userId,
        })) as { id: string }
        return { status: "synced", result: { expenseId: expense.id, branchId } }
      }

      case "branch.create": {
        const input = parseBranchInput(payload)
        if (!input.id) throw new MobileSyncRejectionError("ID de sucursal requerido para sincronizar la creación")
        const branch = await createBranch(input)
        return { status: "synced", result: { branchId: branch.id, branch } }
      }

      case "branch.update": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para actualizarla")
        const branch = await updateBranch(branchId, parseBranchInput(payload))
        return { status: "synced", result: { branchId: branch.id, branch } }
      }

      case "branch.set-active": {
        if (!branchId || typeof payload.active !== "boolean") {
          throw new MobileSyncRejectionError("El estado y la sucursal son requeridos")
        }
        const branch = await toggleBranchActive(branchId, payload.active)
        return { status: "synced", result: { branchId: branch.id, branch } }
      }

      case "branch.delete": {
        if (!branchId) throw new MobileSyncRejectionError("La sucursal es requerida para eliminarla")
        await deleteBranch(branchId)
        return { status: "synced", result: { branchId, deleted: true } }
      }

      case "brand.create": {
        const id = typeof payload.id === "string" ? payload.id : ""
        if (!id.trim()) throw new MobileSyncRejectionError("ID de marca requerido para sincronizar la creación")
        const brand = await createBrandWithPrisma({ ...parseBrandInput(payload), id })
        notifyStorefrontSync("brands", { action: "created", brandId: brand.id })
        return { status: "synced", result: { brandId: brand.id, brand } }
      }

      case "brand.update": {
        const brandId = typeof payload.brandId === "string" ? payload.brandId : ""
        if (!brandId) throw new MobileSyncRejectionError("La marca es requerida para actualizarla")
        const brand = await updateBrandWithPrisma(brandId, parseBrandInput(payload))
        notifyStorefrontSync("brands", { action: "updated", brandId })
        return { status: "synced", result: { brandId: brand.id, brand } }
      }

      case "brand.set-active": {
        const brandId = typeof payload.brandId === "string" ? payload.brandId : ""
        if (!brandId || typeof payload.active !== "boolean") {
          throw new MobileSyncRejectionError("El estado y la marca son requeridos")
        }
        const brand = await toggleBrandWithPrisma(brandId, payload.active)
        notifyStorefrontSync("brands", { action: "toggled", brandId, active: payload.active })
        return { status: "synced", result: { brandId: brand.id, brand } }
      }

      case "brand.delete": {
        const brandId = typeof payload.brandId === "string" ? payload.brandId : ""
        if (!brandId) throw new MobileSyncRejectionError("La marca es requerida para eliminarla")
        await deleteBrandWithPrisma(brandId)
        notifyStorefrontSync("brands", { action: "deleted", brandId })
        return { status: "synced", result: { brandId, deleted: true } }
      }
    }
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return { status: "rejected", message: error.message }
    }
    if (error instanceof BranchValidationError || error instanceof BranchNotFoundError) {
      return { status: "rejected", message: error.message }
    }
    if (error instanceof BrandValidationError) {
      return { status: "rejected", message: error.message }
    }
    if (isRecord(error) && error.code === "P2002") {
      if (operation.type.startsWith("brand.")) {
        return { status: "conflict", message: "Ya existe una marca con ese nombre" }
      }
      return { status: "conflict", message: "Ya existe una sucursal con esos datos" }
    }
    if (isRecord(error) && error.code === "P2025" && operation.type.startsWith("brand.")) {
      return { status: "rejected", message: "Marca no encontrada" }
    }
    if (isRecord(error) && error.code === "P2003") {
      return { status: "conflict", message: "No se puede eliminar la sucursal porque tiene datos asociados" }
    }
    if (error instanceof MobileSyncRejectionError) {
      return { status: "rejected", message: error.message }
    }
    if (
      error instanceof MobileSyncConflictError ||
      error instanceof AttendanceConflictError ||
      error instanceof AttendanceNotFoundError ||
      error instanceof InventoryDomainError ||
      (error instanceof CashDomainError && error.statusCode === 409) ||
      (error instanceof SalesDomainError &&
        (error.statusCode === 409 || /stock|inventario/i.test(error.message)))
    ) {
      return { status: "conflict", message: error.message }
    }
    if (
      error instanceof SalesDomainError ||
      error instanceof CashDomainError ||
      error instanceof ExpenseDomainError ||
      error instanceof AttendanceValidationError
    ) {
      return { status: "rejected", message: error.message }
    }
    throw error
  }
}

async function processOperation(
  request: NextRequest,
  userId: string,
  operation: MobileSyncOperation,
) {
  const permission = await checkOperationPermission(request, operation.type, operation.payload)
  if ("error" in permission) {
    return { operationId: operation.operationId, status: "rejected" as const, message: permission.error }
  }

  let branchId: string | undefined
  if (!operation.type.startsWith("brand.")) {
    try {
      branchId = await resolveMobileBranchId(permission.access, operation.branchId)
    } catch (error) {
      if (error instanceof BranchAccessError) {
        return { operationId: operation.operationId, status: "rejected" as const, message: error.message }
      }
      throw error
    }
  }

  const scopedOperation = { ...operation, branchId: branchId || null }
  const payloadHash = hashOperation(operation)
  const receiptKey = { userId, operationId: operation.operationId }
  let receipt = await prisma.mobileSyncReceipt.findUnique({
    where: { userId_operationId: receiptKey },
  })

  if (receipt) {
    if (receipt.payloadHash !== payloadHash || receipt.type !== operation.type) {
      return {
        operationId: operation.operationId,
        status: "rejected" as const,
        message: "operationId ya fue utilizado con otro contenido",
      }
    }
    if (receipt.status === "synced") {
      return {
        operationId: operation.operationId,
        status: "synced" as const,
        result: receipt.result,
      }
    }
    if (receipt.status === "processing") {
      return {
        operationId: operation.operationId,
        status: "conflict" as const,
        message: "La operación ya está en proceso; no se repetirá para evitar duplicados",
      }
    }

    const claimed = await prisma.mobileSyncReceipt.updateMany({
      where: {
        ...receiptKey,
        status: receipt.status,
        payloadHash,
      },
      data: { status: "processing", errorMessage: null, updatedAt: new Date() },
    })
    if (claimed.count !== 1) {
      return {
        operationId: operation.operationId,
        status: "conflict" as const,
        message: "La operación está siendo procesada por otro intento",
      }
    }
  } else {
    try {
      receipt = await prisma.mobileSyncReceipt.create({
        data: {
          ...receiptKey,
          type: operation.type,
          occurredAt: new Date(operation.occurredAt),
          branchId: scopedOperation.branchId,
          payloadHash,
          status: "processing",
        },
      })
    } catch (error) {
      if (isRecord(error) && error.code === "P2002") {
        return {
          operationId: operation.operationId,
          status: "conflict" as const,
          message: "La operación ya está siendo procesada",
        }
      }
      throw error
    }
  }

  try {
    const result = await executeOperation(userId, scopedOperation, branchId)
    await saveReceiptResult(
      userId,
      operation.operationId,
      result.status,
      result.result || { message: result.message || "" },
      result.message || null,
    )
    return { operationId: operation.operationId, ...result }
  } catch (error) {
    if (error instanceof MobileSyncRequestError) throw error
    logger.error("Mobile sync operation failed:", {
      operationId: operation.operationId,
      type: operation.type,
      error,
    })
    await prisma.mobileSyncReceipt.update({
      where: { userId_operationId: receiptKey },
      data: { errorMessage: "No se pudo confirmar el resultado; requiere revisión.", updatedAt: new Date() },
    })
    return {
      operationId: operation.operationId,
      status: "conflict" as const,
      message: "No se pudo confirmar el resultado; requiere revisión para evitar duplicados.",
    }
  }
}

export async function POST(request: NextRequest) {
  const session = await auth(request)
  if (!session?.user) {
    return NextResponse.json({ error: "Sesión inválida o expirada" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
  }
  if (!isRecord(body) || !Array.isArray(body.operations) || !body.operations.length) {
    return NextResponse.json({ error: "Se requiere una lista de operaciones" }, { status: 400 })
  }
  if (body.operations.length > MAX_OPERATIONS_PER_REQUEST) {
    return NextResponse.json({ error: `El máximo por solicitud es ${MAX_OPERATIONS_PER_REQUEST}` }, { status: 400 })
  }

  let operations: MobileSyncOperation[]
  try {
    operations = body.operations.map(validateOperation)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Operación inválida" },
      { status: 400 },
    )
  }

  try {
    const results = []
    for (const operation of operations) {
      results.push(await processOperation(request, session.user.id, operation))
    }
    return NextResponse.json({ results })
  } catch (error) {
    if (error instanceof MobileSyncRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    logger.error("Failed to process mobile sync batch:", error)
    return NextResponse.json({ error: "No se pudo sincronizar la cola móvil" }, { status: 500 })
  }
}