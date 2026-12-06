import { enqueueOfflineOperation, operationStore } from "./enqueue-operation"
import type { OfflineOperation, OfflineOperationType } from "./operation-sync"
import { MobileApiError } from "../api-client"

export type OperationSubmission<T> =
  | { queued: false; result: T }
  | { queued: true; operation: OfflineOperation }

export async function submitOrQueue<T>(input: {
  ownerId: string
  type: OfflineOperationType
  branchId?: string | null
  occurredAt?: string
  payload: Record<string, unknown>
  forceQueue?: boolean
  submit: () => Promise<T>
}): Promise<OperationSubmission<T>> {
  const pendingOperations = await operationStore.listForUser(input.ownerId).catch(() => [])
  const mustQueue =
    input.forceQueue ||
    pendingOperations.some(
      (operation) => operation.status === "pending" || operation.status === "syncing",
    )

  if (mustQueue) {
    const operation = await enqueueOfflineOperation({
      ownerId: input.ownerId,
      type: input.type,
      branchId: input.branchId,
      ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
      payload: input.payload,
    })
    return { queued: true, operation }
  }

  try {
    return { queued: false, result: await input.submit() }
  } catch (error) {
    if (!(error instanceof MobileApiError) || error.code !== "network") throw error

    const operation = await enqueueOfflineOperation({
      ownerId: input.ownerId,
      type: input.type,
      branchId: input.branchId,
      ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
      payload: input.payload,
    })
    return { queued: true, operation }
  }
}