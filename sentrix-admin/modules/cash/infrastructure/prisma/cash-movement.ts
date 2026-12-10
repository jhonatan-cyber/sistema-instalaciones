import { Prisma } from "@prisma/client";

export type CashMovementTransaction = Prisma.TransactionClient;

export interface CashMovementInput {
  idempotencyKey: string;
  type: string;
  direction: "IN" | "OUT";
  amount: number;
  paymentMethod?: string;
  cashRecordId: string;
  branchId?: string | null;
  userId?: string | null;
  referenceType: string;
  referenceId: string;
  metadata?: Prisma.InputJsonValue;
}






export async function postCashMovement(
  tx: CashMovementTransaction,
  input: CashMovementInput,
) {
  try {
    await tx.cashMovement.create({
      data: {
        idempotencyKey: input.idempotencyKey,
        type: input.type,
        direction: input.direction,
        amount: input.amount,
        paymentMethod: input.paymentMethod ?? "efectivo",
        cashRecordId: input.cashRecordId,
        branchId: input.branchId ?? null,
        userId: input.userId ?? null,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        metadata: input.metadata,
      },
    });
    return true;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return false;
    }
    throw error;
  }
}





export async function reverseCashMovements(
  tx: CashMovementTransaction,
  referenceType: string,
  referenceId: string,
) {
  await tx.cashMovement.updateMany({
    where: { referenceType, referenceId, status: "posted" },
    data: { status: "reversed" },
  });
}









export async function replaceCashMovements(
  tx: CashMovementTransaction,
  referenceType: string,
  referenceId: string,
  movements: Array<Omit<CashMovementInput, "referenceType" | "referenceId">>,
) {
  await reverseCashMovements(tx, referenceType, referenceId);

  let postedAmount = 0;

  for (const movement of movements) {
    const existing = await tx.cashMovement.findUnique({
      where: { idempotencyKey: movement.idempotencyKey },
      select: { id: true, status: true },
    });

    if (existing) {
      const archivedMovement = await tx.cashMovement.findFirst({
        where: {
          referenceType,
          referenceId,
          id: { not: existing.id },
          idempotencyKey: { startsWith: `${movement.idempotencyKey}:reversed:` },
        },
        select: { id: true },
      });

      if (!archivedMovement) {


        await tx.cashMovement.update({
          where: { id: existing.id },
          data: {
            idempotencyKey: `${movement.idempotencyKey}:reversed:${existing.id}`,
          },
        });
        await tx.cashMovement.create({
          data: {
            idempotencyKey: movement.idempotencyKey,
            type: movement.type,
            direction: movement.direction,
            amount: movement.amount,
            paymentMethod: movement.paymentMethod ?? "efectivo",
            cashRecordId: movement.cashRecordId,
            branchId: movement.branchId ?? null,
            userId: movement.userId ?? null,
            referenceType,
            referenceId,
            metadata: movement.metadata,
          },
        });
      } else {


        await tx.cashMovement.update({
          where: { id: existing.id },
          data: {
            status: "posted",
            type: movement.type,
            direction: movement.direction,
            amount: movement.amount,
            paymentMethod: movement.paymentMethod ?? "efectivo",
            cashRecordId: movement.cashRecordId,
            branchId: movement.branchId ?? null,
            userId: movement.userId ?? null,
            metadata: movement.metadata,
          },
        });
      }
    } else {
      await tx.cashMovement.create({
        data: {
          idempotencyKey: movement.idempotencyKey,
          type: movement.type,
          direction: movement.direction,
          amount: movement.amount,
          paymentMethod: movement.paymentMethod ?? "efectivo",
          cashRecordId: movement.cashRecordId,
          branchId: movement.branchId ?? null,
          userId: movement.userId ?? null,
          referenceType,
          referenceId,
          metadata: movement.metadata,
        },
      });
    }

    postedAmount += Math.abs(Number(movement.amount));
  }

  return { postedAmount };
}
