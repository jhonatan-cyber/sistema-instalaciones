import { ZodError } from "zod";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listCategories, createCategory } from "@/modules/categories/interface/api/categories"
import { CategoryNotFoundError, CategoryHasProductsError } from "@/modules/categories/domain/category"import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"function handleError(error: unknown, operation: string) {

  if (error instanceof CategoryNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  if (error instanceof CategoryHasProductsError) {
    return NextResponse.json({ error: error.message }, { status: 409 })
  }

if (
    error instanceof ZodError ||
    (error instanceof Error && error.constructor?.name === "ZodError")
  ) {
    const zodError = error instanceof ZodError ? error : (error as { errors?: Array<{ path?: Array<string | number>; message: string }> });
    return NextResponse.json(
      {
        error: "Datos invalidos",
        details: zodError.errors?.map((item) => ({
          path: item.path?.join("."),
          message: item.message,
        })),
      },
      { status: 400 },
    )
  }

  logger.error(`Error al ${operation}:`, error)

  return NextResponse.json(
    { error: `Error interno del servidor al ${operation}` },
    { status: 500 },
  )
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const activeParam = searchParams.get("active")
    const searchParam = searchParams.get("search")
    const parentOnlyParam = searchParams.get("parentOnly")

    const params: { active?: boolean; search?: string; parentOnly?: boolean } = {}

    if (activeParam !== null) {
      params.active = activeParam === "true"
    }

    if (searchParam) {
      params.search = searchParam
    }

    if (parentOnlyParam !== null) {
      params.parentOnly = parentOnlyParam === "true"
    }

    const result = await listCategories(params)

    return NextResponse.json(result)
  } catch (error) {
    return handleError(error, "obtener categorias")
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "create")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const category = await createCategory(body)

    notifyStorefrontSync("categories", { action: "created", categoryId: category.id })

    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    return handleError(error, "crear categoria")
  }
}