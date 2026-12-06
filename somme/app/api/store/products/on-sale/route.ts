import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  listOnSaleProducts,
  handleStorefrontProductError,
} from "@/modules/storefront-products/interface/api/storefront-products"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const result = await listOnSaleProducts()

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (error) {
    logger.error("Error fetching on-sale products:", error)

    const { error: message, status } = handleStorefrontProductError(error)
    return NextResponse.json({ error: message }, { status })
  }
}