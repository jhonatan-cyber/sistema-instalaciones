import { EventEmitter } from "node:events"
import { PassThrough, Readable } from "node:stream"
import { afterEach, describe, expect, it, vi } from "vitest"

const { spawnMock, spawnSyncMock } = vi.hoisted(() => ({
  spawnMock: vi.fn(),
  spawnSyncMock: vi.fn(),
}))

vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>()
  const mocked = { ...actual, spawn: spawnMock, spawnSync: spawnSyncMock }
  return { ...mocked, default: mocked }
})

import { restoreDatabaseFromBackup } from "./DatabaseAdminService"

function createBackupFile() {
  const file = new File(["PGDMP backup content"], "backup.dump")
  Object.defineProperty(file, "stream", {
    value: () => Readable.toWeb(Readable.from(["PGDMP backup content"])),
  })
  Object.defineProperty(file, "slice", {
    value: () => ({ text: async () => "PGDMP backup content" }),
  })
  return file
}

describe("restoreDatabaseFromBackup", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("validates the archive before restoring it", async () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://restore-user:secret@localhost:5432/somme",
    )
    vi.stubEnv("PG_RESTORE_BIN", "mock-pg_restore")
    spawnSyncMock.mockReturnValue({ error: undefined, status: 0 })
    spawnMock.mockImplementation((command: string, args: string[]) => {
      const child = new EventEmitter()
      const stdout = new PassThrough()
      Object.assign(child, {
        stderr: new PassThrough(),
        stdout,
      })
      queueMicrotask(() => {
        if (command === "mock-pg_restore" && args.includes("--list")) {
          stdout.write("; Dumped from database version: 18.6\n")
        } else if (
          command === "psql" &&
          args.includes("SHOW server_version_num;")
        ) {
          stdout.write("180006\n")
        }
        child.emit("close", 0)
      })
      return child
    })

    await restoreDatabaseFromBackup({
      file: createBackupFile(),
      confirmationText: "RESTORE_DATABASE",
    })

    const calls = spawnMock.mock.calls as unknown as Array<[string, string[]]>
    const restoreCalls = calls.filter(
      ([command]) => command === "mock-pg_restore",
    )
    expect(restoreCalls).toHaveLength(2)
    expect(restoreCalls[0][1]).toContain("--list")
    expect(restoreCalls[1][1]).toContain("--clean")
    const psqlCalls = calls.filter(([command]) => command === "psql")
    expect(psqlCalls[0][1]).toContain("SHOW server_version_num;")
  })

  it("rejects a newer backup before restoring it to an older server", async () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://restore-user:secret@localhost:5432/somme",
    )
    vi.stubEnv("PG_RESTORE_BIN", "mock-pg_restore")
    spawnSyncMock.mockReturnValue({ error: undefined, status: 0 })
    spawnMock.mockImplementation((command: string, args: string[]) => {
      const child = new EventEmitter()
      const stdout = new PassThrough()
      Object.assign(child, {
        stderr: new PassThrough(),
        stdout,
      })
      queueMicrotask(() => {
        if (command === "mock-pg_restore" && args.includes("--list")) {
          stdout.write("; Dumped from database version: 18.6\n")
        } else if (
          command === "psql" &&
          args.includes("SHOW server_version_num;")
        ) {
          stdout.write("160015\n")
        }
        child.emit("close", 0)
      })
      return child
    })

    await expect(
      restoreDatabaseFromBackup({
        file: createBackupFile(),
        confirmationText: "RESTORE_DATABASE",
      }),
    ).rejects.toMatchObject({
      name: "DatabaseAdminError",
      code: "INCOMPATIBLE_BACKUP_VERSION",
      status: 422,
      message: expect.stringContaining(
        "La base actual no fue modificada.",
      ),
    })

    const calls = spawnMock.mock.calls as unknown as Array<[string, string[]]>
    expect(calls).toHaveLength(2)
    expect(calls[0][1]).toContain("--list")
    expect(calls[1][0]).toBe("psql")
    expect(calls[1][1]).toContain("SHOW server_version_num;")
    expect(
      calls.filter(([command]) => command === "mock-pg_restore"),
    ).toHaveLength(1)
  })

  it("rejects an unsupported archive before modifying the database", async () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://restore-user:secret@localhost:5432/somme",
    )
    vi.stubEnv("PG_RESTORE_BIN", "mock-pg_restore")
    spawnSyncMock.mockReturnValue({ error: undefined, status: 0 })
    spawnMock.mockImplementation((command: string, args: string[]) => {
      const child = new EventEmitter()
      const stderr = new PassThrough()
      Object.assign(child, { stderr, stdout: new PassThrough() })
      queueMicrotask(() => {
        if (command === "mock-pg_restore" && args.includes("--list")) {
          stderr.write(
            "pg_restore: error: unsupported version (1.16) in file header",
          )
          child.emit("close", 1)
          return
        }

        child.emit("close", 0)
      })
      return child
    })

    await expect(
      restoreDatabaseFromBackup({
        file: createBackupFile(),
        confirmationText: "RESTORE_DATABASE",
      }),
    ).rejects.toMatchObject({
      name: "DatabaseAdminError",
      code: "INCOMPATIBLE_BACKUP_VERSION",
      status: 422,
      message: expect.stringContaining("La base actual no fue modificada."),
    })

    const calls = spawnMock.mock.calls as unknown as Array<[string, string[]]>
    expect(calls.map(([command]) => command)).toEqual(["mock-pg_restore"])
  })
})
