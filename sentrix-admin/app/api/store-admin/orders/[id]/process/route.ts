import { NextRequest } from "next/server"
import { handleProcessStoreAdminOrder } from "@/modules/orders/interface/api/orders"

export const dynamic = "force-dynamic"

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  const permissionCheck = await requirePermission(request, "sales", "edit")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  return handleProcessStoreAdminOrder(request, context)
}
