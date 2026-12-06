import * as Crypto from "expo-crypto"
import { getMobileDatabase } from "./database"
import type { OfflineOperation, OfflineOperationType } from "./operation-sync"
import { SQLiteOperationStore } from "./operation-store"

const operationStore = new SQLiteOperationStore(getMobileDatabase)

export async function enqueueOfflineOperation(input: {
  ownerId: string
  type: OfflineOperationType
  branchId?: string | null
  payload: Record<string, unknown>
  occurredAt?: string
}): Promise<OfflineOperation> {
  const now = new Date().toISOString()
  const operation: OfflineOperation = {
    ownerId: input.ownerId,
    operationId: Crypto.randomUUID(),
    type: input.type,
    occurredAt: input.occurredAt || now,
    branchId: input.branchId || null,
    payload: input.payload,
    status: "pending",
    attempts: 0,
    lastError: null,
    serverResult: null,
    createdAt: now,
    updatedAt: now,
  }

  await operationStore.insert(operation)
  return operation
}

export { operationStore }