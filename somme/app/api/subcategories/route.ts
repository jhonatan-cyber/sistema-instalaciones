import { ZodError } from "zod";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listSubcategories, createSubcategory } from "@/modules/subcategories/interface/api/subcategories"
import {
  SubcategoryNotFoundError,
  SubcategoryDuplicateError,
  SubcategoryValidationError,
  SubcategoryParentNotFoundError,
} from "@/modules/subcategories/domain/subcategory"
function handleError(error: unknown, operation: string) {
  if (error instanceof SubcategoryNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  if (error instanceof SubcategoryDuplicateError) {
    return NextResponse.json({ error: error.message }, { status: 409 })
  }

  if (error instanceof SubcategoryParentNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  if (error instanceof SubcategoryValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 })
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
    const parentId = searchParams.get("parentId")
    const searchParam = searchParams.get("search")

    const params: { active?: boolean; parentId?: string; search?: string } = {}

    if (activeParam !== null) {
      params.active = activeParam === "true"
    }

    if (parentId) {
      params.parentId = parentId
    }

    if (searchParam) {
      params.search = searchParam
    }

    const result = await listSubcategories(params)

    return NextResponse.json(result)
  } catch (error) {
    return handleError(error, "obtener subcategorias")
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "create")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const subcategory = await createSubcategory(body)

    return NextResponse.json(subcategory, { status: 201 })
  } catch (error) {
    return handleError(error, "crear subcategoria")
  }
}