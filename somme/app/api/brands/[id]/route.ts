import { logger } from "@/lib/server/logger";
import { Prisma } from "@prisma/client"
import { NextRequest, NextResponse } from "next/server"
import { ZodError } from "zod"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  getBrandWithPrisma,
  updateBrandWithPrisma,
  toggleBrandWithPrisma,
  deleteBrandWithPrisma,
} from "@/modules/brands/interface/api/brands"
import { BrandValidationError } from "@/modules/brands/domain/brand"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"
function handleError(error: unknown) {
  logger.error("Error en operacion de marca:", error)

  if (error instanceof BrandValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Datos invalidos",
        details: error.errors.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      },
      { status: 400 },
    )
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 })
    }
  }

  return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "brands", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params
    const body = await request.json()

    const brand = await updateBrandWithPrisma(id, body)

    notifyStorefrontSync("brands", { action: "updated", brandId: id })

    return NextResponse.json(brand, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { active } = body

    if (typeof active !== "boolean") {
      return NextResponse.json({ error: "El campo 'active' debe ser un valor booleano" }, { status: 400 })
    }

    const permissionCheck = await requirePermission(request, "brands", active ? "activate" : "deactivate")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const brand = await toggleBrandWithPrisma(id, active)

    notifyStorefrontSync("brands", { action: "toggled", brandId: id, active })

    return NextResponse.json(brand, { status: 200 })
  } catch (error) {
    return handleError(error)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "brands", "delete")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params

    await deleteBrandWithPrisma(id)

    notifyStorefrontSync("brands", { action: "deleted", brandId: id })

    return NextResponse.json(
      {
        success: true,
        message: "Marca eliminada correctamente",
        action: "deleted",
      },
      { status: 200 },
    )
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 })
      }
    }
    return handleError(error)
  }
}