import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access"

export async function resolveMobileBranchId(
  access: { userId: string; userRole?: string },
  requestedBranchId?: string | null,
): Promise<string | undefined> {
  const scope = await getBranchScope(access)

  if (scope.isAdmin) return requestedBranchId || undefined
  if (requestedBranchId && requestedBranchId !== scope.branchId) {
    throw new BranchAccessError("No tienes acceso a esta sucursal", 403)
  }

  return scope.branchId ?? undefined
}