import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getSupplier,
  updateSupplier,
  toggleSupplierActive,
  deleteSupplier,
} from "@/modules/suppliers/interface/api/suppliers"
import {
  isSupplierNotFoundError,
  isSupplierValidationError,
  SupplierNotFoundError,
  SupplierValidationError,
} from "@/modules/suppliers/domain/supplier"
type RouteContext = {
  params: Promise<{ id: string }>
}

async function resolveParams(context: RouteContext) {
  const params = await context.params
  return params.id
}

export async function GET(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "suppliers", "view");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    const supplier = await getSupplier(id)
    return NextResponse.json(supplier)
  } catch (error) {
    logger.error("Error fetching supplier:", error)

    if (isSupplierNotFoundError(error)) {
      return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 })
    }

    return NextResponse.json({ error: "Failed to fetch supplier" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "suppliers", "edit");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    const body = await request.json()

    const supplier = await updateSupplier(id, body)
    return NextResponse.json(supplier)
  } catch (error) {
    logger.error("Error updating supplier:", error)

    if (isSupplierNotFoundError(error)) {
      return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 })
    }

    if (isSupplierValidationError(error)) {
      return NextResponse.json(
        { error: "Datos inválidos", code: error.code },
        { status: 400 },
      )
    }

    return NextResponse.json(
      { error: "Error al actualizar proveedor" },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "suppliers", "delete");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    await deleteSupplier(id)
    return NextResponse.json({ success: true, message: "Proveedor eliminado" })
  } catch (error) {
    logger.error("Error deleting supplier:", error)

    if (isSupplierNotFoundError(error)) {
      return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 })
    }

    if (isSupplierValidationError(error) && error.code === "HAS_DEPENDENCIES") {
      return NextResponse.json(
        { error: error.message },
        { status: 400 },
      )
    }

    return NextResponse.json(
      { error: "Error al eliminar proveedor" },
      { status: 500 },
    )
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "suppliers", "edit");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    const body = await request.json()

    if (typeof body.active !== "boolean") {
      return NextResponse.json(
        { error: "El estado 'active' es requerido" },
        { status: 400 },
      )
    }

    const supplier = await toggleSupplierActive(id, body.active)
    return NextResponse.json(supplier)
  } catch (error) {
    logger.error("Error toggling supplier:", error)

    if (isSupplierNotFoundError(error)) {
      return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 })
    }

    if (isSupplierValidationError(error)) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 },
      )
    }

    return NextResponse.json(
      { error: "Error al actualizar el estado del proveedor" },
      { status: 500 },
    )
  }
}
