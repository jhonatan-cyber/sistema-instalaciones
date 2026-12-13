import { StockTransferDomainError } from "./errors";

export interface TransferItemInput {
  catalogProductId: string;
  quantity: number;
}

export interface CreateCompletedTransferInput {
  fromBranchId: string;
  toBranchId: string;
  userId: string;
  notes?: string | null;
  items: TransferItemInput[];
  preferredDestinationProductId?: string | null;
}

export function validateTransferItems(
  items: unknown,
): items is TransferItemInput[] {
  return (
    Array.isArray(items) &&
    items.every((item) => {
      const candidate = item as TransferItemInput;
      return (
        Boolean(candidate?.catalogProductId) && Number(candidate?.quantity) > 0
      );
    })
  );
}

export function assertValidCompletedTransferInput(
  input: CreateCompletedTransferInput,
) {
  if (!input.userId || typeof input.userId !== "string") {
    throw new StockTransferDomainError(
      "Usuario no identificado para registrar la transferencia",
    );
  }

  assertValidTransferDetails(input);
}

export function assertValidTransferDetails(
  input: Pick<
    CreateCompletedTransferInput,
    "fromBranchId" | "toBranchId" | "items"
  >,
) {
  if (!input.fromBranchId || !input.toBranchId) {
    throw new StockTransferDomainError("Datos incompletos");
  }

  if (input.fromBranchId === input.toBranchId) {
    throw new StockTransferDomainError(
      "Las sucursales de origen y destino deben ser diferentes",
    );
  }

  if (!validateTransferItems(input.items)) {
    throw new StockTransferDomainError(
      "Todos los items deben incluir un producto de catalogo y una cantidad valida",
    );
  }
}
