import { createHash } from "node:crypto";

export type MobileOperationType =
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
  | "brand.delete";

export type MobileSyncOperation = {
  operationId: string;
  type: MobileOperationType;
  occurredAt: string;
  branchId: string | null;
  payload: Record<string, unknown>;
};

export type MobileAccess = { userId: string; userRole?: string };

export class MobileSyncRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "MobileSyncRequestError";
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function hashOperation(operation: MobileSyncOperation): string {
  return createHash("sha256")
    .update(
      stableStringify({
        type: operation.type,
        occurredAt: operation.occurredAt,
        branchId: operation.branchId,
        payload: operation.payload,
      }),
    )
    .digest("hex");
}

export function validateOperation(value: unknown): MobileSyncOperation {
  if (!isRecord(value)) throw new Error("Operación inválida");
  if (
    typeof value.operationId !== "string" ||
    !value.operationId.trim() ||
    value.operationId.length > 128
  ) {
    throw new Error("operationId inválido");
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
  ];
  if (
    typeof value.type !== "string" ||
    !types.includes(value.type as MobileOperationType)
  ) {
    throw new Error("Tipo de operación inválido");
  }
  if (
    typeof value.occurredAt !== "string" ||
    Number.isNaN(Date.parse(value.occurredAt))
  ) {
    throw new Error("occurredAt inválido");
  }
  if (
    value.branchId !== null &&
    value.branchId !== undefined &&
    typeof value.branchId !== "string"
  ) {
    throw new Error("branchId inválido");
  }
  if (
    [
      "branch.update",
      "branch.set-active",
      "branch.delete",
      "cash.withdrawal",
    ].includes(String(value.type)) &&
    (typeof value.branchId !== "string" || !value.branchId)
  ) {
    throw new Error("branchId es requerido para esta operación");
  }
  if (!isRecord(value.payload)) throw new Error("payload inválido");
  if (
    value.type === "brand.create" &&
    (typeof value.payload.id !== "string" || !value.payload.id.trim())
  ) {
    throw new Error("ID de marca requerido para sincronizar la creación");
  }
  if (
    value.type === "cash.withdrawal" &&
    (typeof value.payload.cashRecordId !== "string" ||
      !value.payload.cashRecordId.trim() ||
      !Number.isFinite(Number(value.payload.amount)) ||
      typeof value.payload.reason !== "string" ||
      typeof value.payload.idempotencyKey !== "string")
  ) {
    throw new Error("Datos de retiro de caja inválidos");
  }
  if (
    ["brand.update", "brand.set-active", "brand.delete"].includes(
      String(value.type),
    ) &&
    (typeof value.payload.brandId !== "string" || !value.payload.brandId.trim())
  ) {
    throw new Error("brandId es requerido para esta operación");
  }

  return {
    operationId: value.operationId,
    type: value.type as MobileOperationType,
    occurredAt: new Date(value.occurredAt).toISOString(),
    branchId: typeof value.branchId === "string" ? value.branchId : null,
    payload: value.payload,
  };
}

export function permissionFor(
  type: MobileOperationType,
  payload: Record<string, unknown>,
): [string, string] {
  switch (type) {
    case "sale.create":
      return ["sales", "create"];
    case "inventory.adjust":
      return ["inventory", "edit"];
    case "attendance.check-in":
      return ["asistencias", "create"];
    case "attendance.check-out":
      return ["asistencias", "edit"];
    case "cash.open":
      return ["cash", "create"];
    case "cash.close":
    case "cash.withdrawal":
      return ["cash", "edit"];
    case "expense.create":
      return ["expenses", "create"];
    case "branch.create":
      return ["branches", "create"];
    case "branch.update":
    case "branch.set-active":
      return ["branches", "edit"];
    case "branch.delete":
      return ["branches", "delete"];
    case "brand.create":
      return ["brands", "create"];
    case "brand.update":
      return ["brands", "edit"];
    case "brand.set-active":
      return ["brands", payload.active === true ? "activate" : "deactivate"];
    case "brand.delete":
      return ["brands", "delete"];
  }
}
