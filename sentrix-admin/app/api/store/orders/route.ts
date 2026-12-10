import { NextRequest } from "next/server"
import { handleCreateStorefrontOrder } from "@/modules/orders/interface/api/orders"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  return handleCreateStorefrontOrder(request)
}