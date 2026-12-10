import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { SQLiteOperationStore } from "./operation-store.ts"
import type { OfflineOperation } from "./operation-sync.ts"

type Row = Record<string, unknown>

class FakeSQLiteDatabase {
  private readonly rows = new Map<string, Row>()

  async runAsync(query: string, ...values: unknown[]) {
    if (query.includes("INSERT INTO mobile_operations")) {
      const [ownerId, operationId, operationType, occurredAt, branchId, payloadJson, status, attempts, lastError, resultJson, createdAt, updatedAt] = values
      const key = `${ownerId}:${operationId}`
      if (!this.rows.has(key)) {
        this.rows.set(key, {
          owner_id: ownerId,
          operation_id: operationId,
          operation_type: operationType,
          occurred_at: occurredAt,
          branch_id: branchId,
          payload_json: payloadJson,
          status,
          attempts,
          last_error: lastError,
          server_result_json: resultJson,
          created_at: createdAt,
          updated_at: updatedAt,
        })
      }
      return { changes: 1 }
    }

    if (query.includes("SET status = 'pending', last_error = 'Sincronización interrumpida")) {
      const ownerId = String(values[1])
      for (const row of this.rows.values()) {
        if (row.owner_id === ownerId && row.status === "syncing") {
          row.status = "pending"
          row.last_error = "Sincronización interrumpida; se reintentará."
          row.updated_at = values[0]
        }
      }
      return { changes: 1 }
    }

    const ownerId = String(values[values.length - 2])
    const operationId = String(values[values.length - 1])
    const row = this.rows.get(`${ownerId}:${operationId}`)
    if (!row) return { changes: 0 }

    if (query.includes("SET status = 'syncing'")) {
      row.status = "syncing"
      row.attempts = Number(row.attempts) + 1
      row.last_error = null
      row.updated_at = values[0]
    } else if (query.includes("SET status = 'pending', last_error = NULL")) {
      if (row.status === "conflict" || row.status === "rejected") {
        row.status = "pending"
        row.last_error = null
        row.updated_at = values[0]
      }
    } else if (query.startsWith("UPDATE mobile_operations SET ")) {
      const assignments = query.split(" SET ")[1].split(" WHERE ")[0].split(", ")
      assignments.forEach((assignment, index) => {
        const [column] = assignment.split(" = ")
        const value = values[index]
        if (column === "server_result_json") {
          row[column] = value === null ? null : JSON.stringify(value)
        } else {
          row[column] = value
        }
      })
    }

    return { changes: 1 }
  }

  async getAllAsync<T>(query: string, ...values: unknown[]): Promise<T[]> {
    const ownerId = String(values[0])
    const status = query.includes("AND status = ?") ? values[1] : undefined
    return [...this.rows.values()]
      .filter((row) => row.owner_id === ownerId && (!status || row.status === status))
      .sort((left, right) => String(left.created_at).localeCompare(String(right.created_at))) as T[]
  }
}

function makeOperation(ownerId: string, operationId: string): OfflineOperation {
  return {
    ownerId,
    operationId,
    type: "inventory.adjust",
    occurredAt: "2026-12-02T18:00:00.000Z",
    branchId: "branch-1",
    payload: { productId: "product-1", delta: -2 },
    status: "pending",
    attempts: 0,
    lastError: null,
    serverResult: null,
    createdAt: "2026-12-02T18:00:00.000Z",
    updatedAt: "2026-12-02T18:00:00.000Z",
  }
}

describe("SQLiteOperationStore", () => {
  it("persists payloads across store instances and isolates rows by owner", async () => {
    const database = new FakeSQLiteDatabase()
    const firstStore = new SQLiteOperationStore(async () => database as never)
    await firstStore.insert(makeOperation("user-1", "operation-1"))
    await firstStore.insert(makeOperation("user-1", "operation-1"))
    await firstStore.insert(makeOperation("user-2", "operation-1"))

    const reopenedStore = new SQLiteOperationStore(async () => database as never)
    const userOneOperations = await reopenedStore.listForUser("user-1")
    const userTwoOperations = await reopenedStore.listForUser("user-2")

    assert.equal(userOneOperations.length, 1)
    assert.deepEqual(userOneOperations[0].payload, { productId: "product-1", delta: -2 })
    assert.equal(userOneOperations[0].status, "pending")
    assert.equal(userTwoOperations.length, 1)
    assert.equal(userTwoOperations[0].ownerId, "user-2")
  })

  it("recovers interrupted sync state and preserves failed operations for explicit retry", async () => {
    const database = new FakeSQLiteDatabase()
    const store = new SQLiteOperationStore(async () => database as never)
    await store.insert(makeOperation("user-1", "operation-2"))
    await store.markSyncing("user-1", "operation-2")
    await store.recoverInterrupted("user-1")

    const [recovered] = await store.listForUser("user-1")
    assert.equal(recovered.status, "pending")
    assert.equal(recovered.attempts, 1)
    await store.updateOperation("user-1", "operation-2", {
      status: "conflict",
      lastError: "Stock insuficiente",
    })
    await store.retryFailed("user-1", "operation-2")

    const [retried] = await store.listForUser("user-1")
    assert.equal(retried.status, "pending")
    assert.equal(retried.lastError, null)
    assert.equal(retried.operationId, "operation-2")
  })
})