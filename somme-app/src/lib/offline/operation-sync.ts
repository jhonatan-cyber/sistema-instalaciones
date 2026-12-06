export type OfflineOperationType =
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

export type OfflineOperationStatus = "pending" | "syncing" | "synced" | "conflict" | "rejected"

export type OfflineOperation = {
  ownerId: string
  operationId: string
  type: OfflineOperationType
  occurredAt: string
  branchId: string | null
  payload: Record<string, unknown>
  status: OfflineOperationStatus
  attempts: number
  lastError: string | null
  serverResult: unknown | null
  createdAt: string
  updatedAt: string
}

export type OfflineOperationUpdate = {
  status?: OfflineOperationStatus
  lastError?: string | null
  serverResult?: unknown | null
}

export interface OfflineOperationStore {
  insert(operation: OfflineOperation): Promise<void>
  listForUser(ownerId: string, status?: OfflineOperationStatus): Promise<OfflineOperation[]>
  markSyncing(ownerId: string, operationId: string): Promise<void>
  updateOperation(
    ownerId: string,
    operationId: string,
    update: OfflineOperationUpdate,
  ): Promise<void>
  retryFailed(ownerId: string, operationId: string): Promise<void>
  recoverInterrupted(ownerId: string): Promise<void>
}

export type SyncRequestOperation = Pick<
  OfflineOperation,
  "operationId" | "type" | "occurredAt" | "branchId" | "payload"
>

export type SyncOperationResult = {
  operationId: string
  status: "synced" | "conflict" | "rejected"
  message?: string
  serverId?: string
  result?: unknown
}

export type SyncSummary = {
  synced: number
  conflicts: number
  rejected: number
  pending: number
}

const syncsByUser = new Map<string, Promise<SyncSummary>>()

async function syncPendingBatch(
  store: OfflineOperationStore,
  ownerId: string,
  send: (operations: SyncRequestOperation[]) => Promise<SyncOperationResult[]>,
): Promise<SyncSummary> {
  await store.recoverInterrupted(ownerId)
  const pending = await store.listForUser(ownerId, "pending")
  const summary: SyncSummary = { synced: 0, conflicts: 0, rejected: 0, pending: 0 }

  for (let offset = 0; offset < pending.length; offset += 25) {
    const batch = pending.slice(offset, offset + 25)
    for (const operation of batch) {
      await store.markSyncing(ownerId, operation.operationId)
    }

    let results: SyncOperationResult[]
    try {
      results = await send(
        batch.map(({ operationId, type, occurredAt, branchId, payload }) => ({
          operationId,
          type,
          occurredAt,
          branchId,
          payload,
        })),
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo sincronizar la operación."
      await Promise.all(
        batch.map((operation) =>
          store.updateOperation(ownerId, operation.operationId, {
            status: "pending",
            lastError: message,
          }),
        ),
      )
      throw error
    }

    const resultsById = new Map(results.map((result) => [result.operationId, result]))
    for (const operation of batch) {
      const result = resultsById.get(operation.operationId)
      if (!result) {
        summary.pending += 1
        await store.updateOperation(ownerId, operation.operationId, {
          status: "pending",
          lastError: "El servidor no devolvió resultado para esta operación.",
        })
        continue
      }

      if (result.status === "synced") {
        summary.synced += 1
        await store.updateOperation(ownerId, operation.operationId, {
          status: "synced",
          lastError: null,
          serverResult: result.result ?? (result.serverId ? { id: result.serverId } : null),
        })
      } else if (result.status === "conflict") {
        summary.conflicts += 1
        await store.updateOperation(ownerId, operation.operationId, {
          status: "conflict",
          lastError: result.message || "La operación requiere revisión.",
          serverResult: result.result ?? null,
        })
      } else {
        summary.rejected += 1
        await store.updateOperation(ownerId, operation.operationId, {
          status: "rejected",
          lastError: result.message || "El servidor rechazó la operación.",
          serverResult: result.result ?? null,
        })
      }
    }
  }

  summary.pending = (await store.listForUser(ownerId, "pending")).length
  return summary
}

export function syncPendingOperations(
  store: OfflineOperationStore,
  ownerId: string,
  send: (operations: SyncRequestOperation[]) => Promise<SyncOperationResult[]>,
): Promise<SyncSummary> {
  const existingSync = syncsByUser.get(ownerId)
  if (existingSync) return existingSync

  const currentSync = syncPendingBatch(store, ownerId, send)
  syncsByUser.set(ownerId, currentSync)
  void currentSync.finally(() => {
    if (syncsByUser.get(ownerId) === currentSync) syncsByUser.delete(ownerId)
  }).catch(() => undefined)
  return currentSync
}