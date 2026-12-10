import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { StockEntrySchema } from "@/modules/stock-entries/application/validations/stock-entry"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listStockEntriesWithPrisma,
  createStockEntryWithPrisma,
} from "@/modules/stock-entries/interface/api/stock-entries"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")

    return listStockEntriesWithPrisma({ page, limit })
  } catch (error) {
    logger.error("Error fetching stock entries:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch stock entries",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const validated = StockEntrySchema.parse(body)

    if (!validated.branchId) {
      return NextResponse.json(
        { error: "Debes seleccionar una sucursal para registrar la entrada de stock" },
        { status: 400 },
      )
    }

    const result = await createStockEntryWithPrisma(validated)
    return NextResponse.json(result, { status: 201 })
} catch (error) {
    const err = error as { name?: string; code?: string; message?: string };
    if (err?.name === "ZodError") {
      return NextResponse.json(
        { error: "Datos inválidos", details: err },
        { status: 400 },
      )
    }

    // Handle domain errors
    if (err?.code && typeof err.code === "string") {
      const status = err.code === "PRODUCT_NOT_FOUND" ? 404 :
                    err.code === "INVALID_BRANCH" ? 400 :
                    err.code === "PRODUCT_BRANCH_MISMATCH" ? 400 :
                    err.code === "MISSING_ORIGIN_BRANCH" ? 400 :
                    err.code === "SAME_BRANCH" ? 400 :
                    err.code === "MISSING_CATALOG_PRODUCT" ? 400 : 500

      return NextResponse.json(
        {
          error: err.message || "Error al crear la entrada de stock",
          code: err.code,
        },

        { status },
      )
    }

    const errorMessage = err?.message || String(error)
    const status = errorMessage.includes("no encontrada") ? 404 :
                  errorMessage.includes("no puede ser la misma") ? 400 : 500

    return NextResponse.json(
      {
        error: "Error al crear la entrada de stock",
        details: errorMessage,
      },
      { status },
    )
  }
}
