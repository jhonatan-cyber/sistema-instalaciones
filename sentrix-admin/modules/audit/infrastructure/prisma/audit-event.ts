import type { Prisma } from "@prisma/client"

type AuditTx = Prisma.TransactionClient

export async function recordAuditEvent(tx: AuditTx, input: {
  entityType: string; entityId: string; action: string; userId?: string | null;
  before?: unknown; after?: unknown; metadata?: unknown; correlationId?: string | null
}) {
  return tx.auditEvent.create({ data: {
    entityType: input.entityType, entityId: input.entityId, action: input.action,
    userId: input.userId ?? null,
    before: input.before as Prisma.InputJsonValue | undefined,
    after: input.after as Prisma.InputJsonValue | undefined,
    metadata: input.metadata as Prisma.InputJsonValue | undefined,
    correlationId: input.correlationId ?? null,
  } })
}
