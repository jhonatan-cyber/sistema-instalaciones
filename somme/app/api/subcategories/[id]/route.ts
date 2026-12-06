import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  getSubcategory,
  updateSubcategory,
  deleteSubcategory,
  toggleSubcategory,
} from "@/modules/subcategories/interface/api/subcategories"
import {
  SubcategoryNotFoundError,
  SubcategoryDuplicateError,
  SubcategoryValidationError,
} from "@/modules/subcategories/domain/subcategory"
function handleError(error: unknown) {
  const err = error as {
    name?: string;
    constructor?: { name?: string };
    errors?: Array<{ path?: Array<string | number>; message?: string }>;
  }
  logger.error("Error en operacion de subcategoria:", error)

  if (error instanceof SubcategoryNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  if (error instanceof SubcategoryDuplicateError) {
    return NextResponse.json({ error: error.message }, { status: 409 })
  }

  if (error instanceof SubcategoryValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  if (err?.name === "ZodError" || err?.constructor?.name === "ZodError") {
    return NextResponse.json(
      {
        error: "Datos invalidos",
        details: err.errors?.map((item) => ({
          path: item.path?.join("."),
          message: item.message,
        })),
      },
      { status: 400 },
    )
  }

  return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const subcategory = await getSubcategory(id)

    return NextResponse.json(subcategory)
  } catch (error) {
    return handleError(error)
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const body = await request.json()
    const subcategory = await updateSubcategory(id, body)

    return NextResponse.json(subcategory)
  } catch (error) {
    return handleError(error)
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const body = await request.json()
    const subcategory = await toggleSubcategory(id, body)

    return NextResponse.json(subcategory)
  } catch (error) {
    return handleError(error)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "delete")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const result = await deleteSubcategory(id)

    return NextResponse.json(result)
  } catch (error) {
    return handleError(error)
  }
}