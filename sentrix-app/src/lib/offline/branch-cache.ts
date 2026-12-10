import type { SQLiteDatabase } from "expo-sqlite"
import { getMobileDatabase } from "./database"
import type { MobileBranch, MobileBranchPermissions } from "../../types/mobile"

type BranchCacheRow = { branch_id: string; branch_name: string; branch_json: string }
type PendingBranchOperation = {
  operation_type: string
  branch_id: string | null
  payload_json: string
}

async function withDatabase<T>(callback: (database: SQLiteDatabase) => Promise<T>): Promise<T> {
  return callback(await getMobileDatabase())
}

function parseBranch(row: BranchCacheRow): MobileBranch {
  try {
    const branch = JSON.parse(row.branch_json) as MobileBranch
    if (branch && typeof branch.id === "string" && typeof branch.name === "string") return branch
  } catch {
    // Older installs only stored the branch id and name.
  }
  return { id: row.branch_id, name: row.branch_name }
}

async function upsertBranch(
  database: Pick<SQLiteDatabase, "runAsync" | "getFirstAsync">,
  ownerId: string,
  branch: MobileBranch,
  updatedAt: string,
): Promise<void> {
  const existing = await database.getFirstAsync<BranchCacheRow>(
    "SELECT branch_id, branch_name, branch_json FROM mobile_branches_cache WHERE owner_id = ? AND branch_id = ?",
    ownerId,
    branch.id,
  )
  const mergedBranch = existing ? { ...parseBranch(existing), ...branch } : branch
  await database.runAsync(
    `INSERT INTO mobile_branches_cache (owner_id, branch_id, branch_name, branch_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(owner_id, branch_id) DO UPDATE SET
      branch_name = excluded.branch_name,
      branch_json = excluded.branch_json,
      updated_at = excluded.updated_at`,
    ownerId,
    branch.id,
    branch.name,
    JSON.stringify(mergedBranch),
    updatedAt,
  )
}

export async function cacheBranches(ownerId: string, branches: MobileBranch[]): Promise<void> {
  if (!branches.length) return
  const updatedAt = new Date().toISOString()
  await withDatabase(async (database) => {
    await database.withExclusiveTransactionAsync(async (transaction) => {
      for (const branch of branches) await upsertBranch(transaction, ownerId, branch, updatedAt)
    })
  })
}

export async function cacheManagedBranches(ownerId: string, branches: MobileBranch[]): Promise<void> {
  const updatedAt = new Date().toISOString()
  await withDatabase(async (database) => {
    const pendingOperations = await database.getAllAsync<PendingBranchOperation>(
      `SELECT operation_type, branch_id, payload_json FROM mobile_operations
      WHERE owner_id = ? AND operation_type LIKE 'branch.%' AND status != 'synced'`,
      ownerId,
    )
    const protectedBranchIds = new Set<string>()
    for (const operation of pendingOperations) {
      let payload: Record<string, unknown> = {}
      try {
        payload = JSON.parse(operation.payload_json) as Record<string, unknown>
      } catch {
        // Ignore invalid legacy queue payloads and keep reconciling the remaining cache.
      }
      if (operation.operation_type === "branch.create" && typeof payload.id === "string") {
        protectedBranchIds.add(payload.id)
      } else if (operation.branch_id) {
        protectedBranchIds.add(operation.branch_id)
      }
    }

    await database.withExclusiveTransactionAsync(async (transaction) => {
      const existing = await transaction.getAllAsync<BranchCacheRow>(
        "SELECT branch_id, branch_name, branch_json FROM mobile_branches_cache WHERE owner_id = ?",
        ownerId,
      )
      const incomingIds = new Set(branches.map(({ id }) => id))
      for (const branch of branches) {
        if (!protectedBranchIds.has(branch.id)) {
          await upsertBranch(transaction, ownerId, branch, updatedAt)
        }
      }
      for (const row of existing) {
        if (!incomingIds.has(row.branch_id) && !protectedBranchIds.has(row.branch_id)) {
          await transaction.runAsync(
            "DELETE FROM mobile_branches_cache WHERE owner_id = ? AND branch_id = ?",
            ownerId,
            row.branch_id,
          )
        }
      }
    })
  })
}

export async function upsertCachedBranch(ownerId: string, branch: MobileBranch): Promise<void> {
  await withDatabase(async (database) => {
    await upsertBranch(database, ownerId, branch, new Date().toISOString())
  })
}

export async function removeCachedBranch(ownerId: string, branchId: string): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync(
      "DELETE FROM mobile_branches_cache WHERE owner_id = ? AND branch_id = ?",
      ownerId,
      branchId,
    )
  })
}

export async function getCachedBranches(ownerId: string): Promise<MobileBranch[]> {
  return withDatabase(async (database) => {
    const rows = await database.getAllAsync<BranchCacheRow>(
      `SELECT branch_id, branch_name, branch_json FROM mobile_branches_cache
      WHERE owner_id = ? ORDER BY branch_name ASC`,
      ownerId,
    )
    return rows.map(parseBranch)
  })
}

export async function cacheBranchPermissions(
  ownerId: string,
  permissions: MobileBranchPermissions,
): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync(
      `INSERT INTO mobile_branch_permissions_cache (owner_id, permissions_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(owner_id) DO UPDATE SET
        permissions_json = excluded.permissions_json,
        updated_at = excluded.updated_at`,
      ownerId,
      JSON.stringify(permissions),
      new Date().toISOString(),
    )
  })
}

export async function getCachedBranchPermissions(
  ownerId: string,
): Promise<MobileBranchPermissions | null> {
  return withDatabase(async (database) => {
    const row = await database.getFirstAsync<{ permissions_json: string }>(
      "SELECT permissions_json FROM mobile_branch_permissions_cache WHERE owner_id = ?",
      ownerId,
    )
    if (!row) return null
    try {
      const permissions = JSON.parse(row.permissions_json) as MobileBranchPermissions
      if (
        typeof permissions.create === "boolean" &&
        typeof permissions.edit === "boolean" &&
        typeof permissions.delete === "boolean"
      ) return permissions
    } catch {
      return null
    }
    return null
  })
}

export async function clearCachedBranchPermissions(ownerId: string): Promise<void> {
  await withDatabase(async (database) => {
    await database.runAsync(
      "DELETE FROM mobile_branch_permissions_cache WHERE owner_id = ?",
      ownerId,
    )
  })
}