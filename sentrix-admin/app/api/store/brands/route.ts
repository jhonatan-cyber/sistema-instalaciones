import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { listStorefrontBrands } from "@/modules/storefront-products/interface/api/storefront-products"
import { getStorefrontBaseUrl } from "@/modules/storefront-products/application/use-cases/storefront-base-url"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const baseUrl = getStorefrontBaseUrl(`${request.nextUrl.protocol}//${request.nextUrl.host}`)
    const brands = await listStorefrontBrands(baseUrl)

    return NextResponse.json(brands, {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    })
  } catch (error) {
    logger.error("Error fetching storefront brands:", error)
    return NextResponse.json(
      { error: "Failed to fetch storefront brands" },
      { status: 500 },
    )
  }
}
