import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { BranchSchema } from "@/modules/branches/application/validations/branch"
import {
  isBranchValidationError,
  isBranchNotFoundError,
} from "@/modules/branches/domain/branch";
import {
  getBranch,
  updateBranch,
  toggleBranchActive,
  deleteBranch,
} from "@/modules/branches/interface/api/branches"
type RouteContext = {
  params: Promise<{ id: string }>
}

async function resolveParams(context: RouteContext) {
  const params = await context.params
  return (await params).id
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "branches", "edit");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    const body = await request.json()

    const parsed = BranchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.issues[0]?.message },
        { status: 400 },
      )
    }

    try {
      const branch = await updateBranch(id, parsed.data)

      const transformed = {
        id: branch.id,
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        email: branch.email,
        type: branch.type,
        active: branch.active,
        createdAt: branch.createdAt,
      }

      return NextResponse.json(transformed)
    } catch (error) {
      if (isBranchNotFoundError(error)) {
        return NextResponse.json({ error: "Sucursal no encontrada" }, { status: 404 })
      }
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2003"
      ) {
        return NextResponse.json(
          { error: "No se puede actualizar la sucursal porque tiene datos asociados" },
          { status: 409 },
        )
      }
      throw error
    }
  } catch (error) {
    logger.error("Error updating branch:", error)

    if (isBranchValidationError(error)) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Error al actualizar sucursal" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "branches", "delete");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)

    try {
      await deleteBranch(id)
      return NextResponse.json({
        success: true,
        message: "Sucursal eliminada",
      });
    } catch (error) {
      if (isBranchNotFoundError(error)) {
        return NextResponse.json({ error: "Sucursal no encontrada" }, { status: 404 })
      }
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2003"
      ) {
        return NextResponse.json(
          { error: "No se puede eliminar la sucursal porque tiene datos asociados" },
          { status: 409 },
        )
      }
      throw error
    }
  } catch (error) {
    logger.error("Error deleting branch:", error)
    return NextResponse.json(
      { error: "Error al eliminar sucursal" },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const access = await requirePermission(request, "branches", "edit");
  if (isPermissionError(access)) return access;

  try {
    const id = await resolveParams(context)
    const body = await request.json()

    if (typeof body.active !== "boolean") {
      return NextResponse.json(
        { error: "El campo 'active' es requerido y debe ser un booleano" },
        { status: 400 }
      )
    }

    try {
      const branch = await toggleBranchActive(id, body.active)

      const transformed = {
        id: branch.id,
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        email: branch.email,
        type: branch.type,
        active: branch.active,
        createdAt: branch.createdAt,
      }

      return NextResponse.json(transformed)
    } catch (error) {
      if (isBranchNotFoundError(error)) {
        return NextResponse.json({ error: "Sucursal no encontrada" }, { status: 404 })
      }
      logger.error("Error toggling branch:", error)
      return NextResponse.json(
        { error: "Error al actualizar estado de la sucursal" },
        { status: 500 }
      )
    }
  } catch (error) {
    logger.error("Error toggling branch:", error)
    return NextResponse.json(
      { error: "Error al actualizar estado de la sucursal" },
      { status: 500 }
    )
  }
}
