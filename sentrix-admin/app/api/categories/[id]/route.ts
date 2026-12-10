import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {  
  updateCategory,
  deleteCategory,
  toggleCategory,
} from "@/modules/categories/interface/api/categories"
import { CategoryNotFoundError, CategoryHasProductsError } from "@/modules/categories/domain/category"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
import { logger } from "@/lib/server/logger"function handleError(error: unknown) {
  const err = error as {
    name?: string;
    constructor?: { name?: string };
    errors?: Array<{ path?: Array<string | number>; message?: string }>;
  }
  logger.error("Error en operacion de categoria:", error)

  if (error instanceof CategoryNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  if (error instanceof CategoryHasProductsError) {
    return NextResponse.json({ error: error.message }, { status: 409 })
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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "categories", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const body = await request.json()
    const category = await updateCategory(id, body)

    notifyStorefrontSync("categories", { action: "updated", categoryId: id })

    return NextResponse.json(category, { status: 200 })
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
    const category = await toggleCategory(id, body)

    notifyStorefrontSync("categories", { action: "toggled", categoryId: id });

    return NextResponse.json(category, { status: 200 })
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
    const result = await deleteCategory(id)

    notifyStorefrontSync("categories", { action: "deleted", categoryId: id })

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}

