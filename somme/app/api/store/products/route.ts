import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { parsePositiveInteger } from "@/lib/storefront/catalog"
import {
  listStorefrontProducts,
  handleStorefrontProductError,
} from "@/modules/storefront-products/interface/api/storefront-products"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const page = parsePositiveInteger(searchParams.get("page"), 1, {
      min: 1,
    })
    const limit = parsePositiveInteger(searchParams.get("limit"), 24, {
      min: 1,
      max: 100,
    })
    const search = searchParams.get("search") || ""
    const categoryId = searchParams.get("categoryId") || ""
    const subcategoryId = searchParams.get("subcategoryId") || ""
    const brandId = searchParams.get("brandId") || ""

    const result = await listStorefrontProducts({
      search,
      categoryId,
      subcategoryId,
      brandId,
      page,
      limit,
    })

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    logger.error("Error fetching storefront products:", error)

    const { error: message, status } = handleStorefrontProductError(error)
    return NextResponse.json({ error: message }, { status })
  }
}