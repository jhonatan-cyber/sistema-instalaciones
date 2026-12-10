import { NextRequest } from "next/server"
import { handleDeleteStoreAdminOrder } from "@/modules/orders/interface/api/orders"

export const dynamic = "force-dynamic"

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  const permissionCheck = await requirePermission(request, "sales", "edit")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  return handleDeleteStoreAdminOrder(request, context)
}
