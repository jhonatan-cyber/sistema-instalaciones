import { NextRequest } from "next/server"
import { handleGetStorefrontOrder } from "@/modules/orders/interface/api/orders"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleGetStorefrontOrder(request, { params })
}