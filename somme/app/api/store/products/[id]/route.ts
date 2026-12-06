import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getStorefrontProduct,
  handleStorefrontProductError,
} from "@/modules/storefront-products/interface/api/storefront-products"
export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params

    const result = await getStorefrontProduct({ id })

    if (!result.data) {
      return NextResponse.json(
        { error: "Producto no disponible" },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      )
    }

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    logger.error("Error fetching storefront product detail:", error)

    const { error: message, status } = handleStorefrontProductError(error)
    return NextResponse.json({ error: message }, { status })
  }
}