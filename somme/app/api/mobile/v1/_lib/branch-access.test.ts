import { beforeEach, describe, expect, it, vi } from "vitest"

const getBranchScopeMock = vi.fn()

vi.mock("@/lib/server/branch-access", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/server/branch-access")>()
  return { ...original, getBranchScope: getBranchScopeMock }
})

describe("resolveMobileBranchId", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("locks non-admin users to their assigned branch", async () => {
    getBranchScopeMock.mockResolvedValueOnce({ isAdmin: false, branchId: "branch-1" })
    const { resolveMobileBranchId } = await import("./branch-access")

    await expect(resolveMobileBranchId({ userId: "user-1" })).resolves.toBe("branch-1")
    expect(getBranchScopeMock).toHaveBeenCalledWith({ userId: "user-1" })
  })

  it("rejects a request for a branch outside the user's assignment", async () => {
    getBranchScopeMock.mockResolvedValueOnce({ isAdmin: false, branchId: "branch-1" })
    const { resolveMobileBranchId } = await import("./branch-access")

    await expect(
      resolveMobileBranchId({ userId: "user-1" }, "branch-2"),
    ).rejects.toMatchObject({ message: "No tienes acceso a esta sucursal", statusCode: 403 })
  })

  it("allows admins to select a branch or request the global summary", async () => {
    getBranchScopeMock.mockResolvedValue({ isAdmin: true, branchId: null })
    const { resolveMobileBranchId } = await import("./branch-access")

    await expect(
      resolveMobileBranchId({ userId: "admin-1", userRole: "admin" }, "branch-2"),
    ).resolves.toBe("branch-2")
    await expect(
      resolveMobileBranchId({ userId: "admin-1", userRole: "admin" }),
    ).resolves.toBeUndefined()
  })
})