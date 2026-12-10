import { logger } from "@/lib/server/logger";
import { NextResponse } from "next/server"
import { listStorefrontCategories } from "@/modules/storefront-products/interface/api/storefront-products"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const categories = await listStorefrontCategories()

    return NextResponse.json(categories, {
      headers: {
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    logger.error("Error fetching storefront categories:", error)
    return NextResponse.json(
      { error: "Failed to fetch storefront categories" },
      { status: 500 },
    )
  }
}
