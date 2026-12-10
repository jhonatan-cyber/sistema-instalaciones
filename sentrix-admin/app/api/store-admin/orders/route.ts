import { NextRequest } from "next/server"
import { handleListStoreAdminOrders } from "@/modules/orders/interface/api/orders"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  const permissionCheck = await requirePermission(request, "sales", "view")
  if (isPermissionError(permissionCheck)) {
    return permissionCheck
  }

  return handleListStoreAdminOrders(request)
}
