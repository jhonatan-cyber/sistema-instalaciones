import type { SQLiteDatabase } from "expo-sqlite"
import type {
  OfflineOperation,
  OfflineOperationStatus,
  OfflineOperationStore,
  OfflineOperationUpdate,
} from "./operation-sync"

type StoredOperation = {
  owner_id: string
  operation_id: string
  operation_type: OfflineOperation["type"]
  occurred_at: string
  branch_id: string | null
  payload_json: string
  status: OfflineOperationStatus
  attempts: number
  last_error: string | null
  server_result_json: string | null
  created_at: string
  updated_at: string
}

function parseJson(value: string | null): unknown | null {
  return value === null ? null : JSON.parse(value)
}

function toOperation(row: StoredOperation): OfflineOperation {
  return {
    ownerId: row.owner_id,
    operationId: row.operation_id,
    type: row.operation_type,
    occurredAt: row.occurred_at,
    branchId: row.branch_id,
    payload: JSON.parse(row.payload_json) as Record<string, unknown>,
    status: row.status,
    attempts: row.attempts,
    lastError: row.last_error,
    serverResult: parseJson(row.server_result_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export class SQLiteOperationStore implements OfflineOperationStore {
  private readonly openDatabase: () => Promise<SQLiteDatabase>

  constructor(openDatabase: () => Promise<SQLiteDatabase>) {
    this.openDatabase = openDatabase
  }

  private async withDatabase<T>(callback: (database: SQLiteDatabase) => Promise<T>): Promise<T> {
    return callback(await this.openDatabase())
  }

  async insert(operation: OfflineOperation): Promise<void> {
    await this.withDatabase(async (database) => {
      await database.runAsync(
        `INSERT INTO mobile_operations (
          owner_id, operation_id, operation_type, occurred_at, branch_id,
          payload_json, status, attempts, last_error, server_result_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(owner_id, operation_id) DO NOTHING`,
        operation.ownerId,
        operation.operationId,
        operation.type,
        operation.occurredAt,
        operation.branchId,
        JSON.stringify(operation.payload),
        operation.status,
        operation.attempts,
        operation.lastError,
        operation.serverResult === null ? null : JSON.stringify(operation.serverResult),
        operation.createdAt,
        operation.updatedAt,
      )
    })
  }

  async listForUser(ownerId: string, status?: OfflineOperationStatus): Promise<OfflineOperation[]> {
    return this.withDatabase(async (database) => {
      const rows = status
        ? await database.getAllAsync<StoredOperation>(
            "SELECT * FROM mobile_operations WHERE owner_id = ? AND status = ? ORDER BY created_at ASC, id ASC",
            ownerId,
            status,
          )
        : await database.getAllAsync<StoredOperation>(
            "SELECT * FROM mobile_operations WHERE owner_id = ? ORDER BY created_at ASC, id ASC",
            ownerId,
          )
      return rows.map(toOperation)
    })
  }

  async markSyncing(ownerId: string, operationId: string): Promise<void> {
    await this.withDatabase(async (database) => {
      await database.runAsync(
        `UPDATE mobile_operations
        SET status = 'syncing', attempts = attempts + 1, last_error = NULL, updated_at = ?
        WHERE owner_id = ? AND operation_id = ? AND status = 'pending'`,
        new Date().toISOString(),
        ownerId,
        operationId,
      )
    })
  }

  async updateOperation(
    ownerId: string,
    operationId: string,
    update: OfflineOperationUpdate,
  ): Promise<void> {
    await this.withDatabase(async (database) => {
      const fields: string[] = []
      const values: (string | null)[] = []

      if (update.status !== undefined) {
        fields.push("status = ?")
        values.push(update.status)
      }
      if (update.lastError !== undefined) {
        fields.push("last_error = ?")
        values.push(update.lastError)
      }
      if (update.serverResult !== undefined) {
        fields.push("server_result_json = ?")
        values.push(update.serverResult === null ? null : JSON.stringify(update.serverResult))
      }
      if (!fields.length) return

      fields.push("updated_at = ?")
      values.push(new Date().toISOString(), ownerId, operationId)
      await database.runAsync(
        `UPDATE mobile_operations SET ${fields.join(", ")} WHERE owner_id = ? AND operation_id = ?`,
        ...values,
      )
    })
  }

  async retryFailed(ownerId: string, operationId: string): Promise<void> {
    await this.withDatabase(async (database) => {
      await database.runAsync(
        `UPDATE mobile_operations
        SET status = 'pending', last_error = NULL, updated_at = ?
        WHERE owner_id = ? AND operation_id = ? AND status IN ('conflict', 'rejected')`,
        new Date().toISOString(),
        ownerId,
        operationId,
      )
    })
  }

  async recoverInterrupted(ownerId: string): Promise<void> {
    await this.withDatabase(async (database) => {
      await database.runAsync(
        `UPDATE mobile_operations
        SET status = 'pending', last_error = 'Sincronización interrumpida; se reintentará.', updated_at = ?
        WHERE owner_id = ? AND status = 'syncing'`,
        new Date().toISOString(),
        ownerId,
      )
    })
  }
}