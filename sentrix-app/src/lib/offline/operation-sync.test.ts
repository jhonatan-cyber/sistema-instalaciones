import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  syncPendingOperations,
  type OfflineOperation,
  type OfflineOperationStatus,
  type OfflineOperationStore,
  type OfflineOperationUpdate,
  type SyncRequestOperation,
  type SyncOperationResult,
} from "./operation-sync.ts"

function createOperation(ownerId: string, operationId: string): OfflineOperation {
  return {
    ownerId,
    operationId,
    type: "sale.create",
    occurredAt: "2026-12-02T18:00:00.000Z",
    branchId: "branch-1",
    payload: { total: 25 },
    status: "pending",
    attempts: 0,
    lastError: null,
    serverResult: null,
    createdAt: "2026-12-02T18:00:00.000Z",
    updatedAt: "2026-12-02T18:00:00.000Z",
  }
}

class MemoryOperationStore implements OfflineOperationStore {
  readonly operations: OfflineOperation[] = []

  async insert(operation: OfflineOperation) {
    if (!this.operations.some((item) => item.ownerId === operation.ownerId && item.operationId === operation.operationId)) {
      this.operations.push(operation)
    }
  }

  async listForUser(ownerId: string, status?: OfflineOperationStatus) {
    return this.operations.filter(
      (operation) => operation.ownerId === ownerId && (!status || operation.status === status),
    )
  }

  async markSyncing(ownerId: string, operationId: string) {
    const operation = this.operations.find(
      (item) => item.ownerId === ownerId && item.operationId === operationId,
    )
    if (operation?.status === "pending") {
      operation.status = "syncing"
      operation.attempts += 1
    }
  }

  async updateOperation(ownerId: string, operationId: string, update: OfflineOperationUpdate) {
    const operation = this.operations.find(
      (item) => item.ownerId === ownerId && item.operationId === operationId,
    )
    if (operation) Object.assign(operation, update)
  }

  async retryFailed(ownerId: string, operationId: string) {
    const operation = this.operations.find(
      (item) => item.ownerId === ownerId && item.operationId === operationId,
    )
    if (operation && (operation.status === "conflict" || operation.status === "rejected")) {
      operation.status = "pending"
      operation.lastError = null
    }
  }

  async recoverInterrupted(ownerId: string) {
    for (const operation of this.operations) {
      if (operation.ownerId === ownerId && operation.status === "syncing") {
        operation.status = "pending"
      }
    }
  }
}

describe("mobile operation synchronization", () => {
  it("syncs only the active user's operations and preserves other users' queue", async () => {
    const store = new MemoryOperationStore()
    await store.insert(createOperation("user-1", "sale-1"))
    await store.insert(createOperation("user-2", "sale-2"))
    const sent: SyncRequestOperation[][] = []

    const summary = await syncPendingOperations(store, "user-1", async (operations) => {
      sent.push(operations)
      return operations.map(({ operationId }) => ({ operationId, status: "synced" as const }))
    })

    assert.equal(sent.length, 1)
    assert.deepEqual(sent[0].map(({ operationId }) => operationId), ["sale-1"])
    assert.deepEqual(summary, { synced: 1, conflicts: 0, rejected: 0, pending: 0 })
    assert.equal(store.operations.find((operation) => operation.ownerId === "user-1")?.status, "synced")
    assert.equal(store.operations.find((operation) => operation.ownerId === "user-2")?.status, "pending")
  })

  it("returns network failures to pending without changing their stable operation id", async () => {
    const store = new MemoryOperationStore()
    await store.insert(createOperation("user-1", "sale-stable-id"))

    await assert.rejects(
      syncPendingOperations(store, "user-1", async () => {
        throw new Error("offline")
      }),
      /offline/,
    )

    const operation = store.operations[0]
    assert.equal(operation.operationId, "sale-stable-id")
    assert.equal(operation.status, "pending")
    assert.equal(operation.attempts, 1)
    assert.equal(operation.lastError, "offline")
  })

  it("keeps conflicts visible and excludes them from automatic retry batches", async () => {
    const store = new MemoryOperationStore()
    await store.insert(createOperation("user-1", "sale-conflict"))
    let sendCount = 0

    const first = await syncPendingOperations(store, "user-1", async (operations) => {
      sendCount += 1
      return operations.map(({ operationId }) => ({
        operationId,
        status: "conflict" as const,
        message: "Stock insuficiente",
      }))
    })
    const second = await syncPendingOperations(store, "user-1", async () => {
      sendCount += 1
      return []
    })

    assert.equal(first.conflicts, 1)
    assert.equal(second.pending, 0)
    assert.equal(sendCount, 1)
    assert.equal(store.operations[0].status, "conflict")
    assert.equal(store.operations[0].lastError, "Stock insuficiente")
  })

  it("coalesces overlapping sync attempts for the same user", async () => {
    const store = new MemoryOperationStore()
    await store.insert(createOperation("user-1", "sale-once"))
    let releaseSend: (results: SyncOperationResult[]) => void = () => undefined
    let sendCount = 0
    const send = () => {
      sendCount += 1
      return new Promise<SyncOperationResult[]>((resolve) => {
        releaseSend = resolve
      })
    }

    const firstSync = syncPendingOperations(store, "user-1", send)
    const secondSync = syncPendingOperations(store, "user-1", send)
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(sendCount, 1)
    releaseSend([{ operationId: "sale-once", status: "synced" }])
    await Promise.all([firstSync, secondSync])
  })
})