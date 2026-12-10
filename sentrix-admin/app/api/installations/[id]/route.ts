import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  deleteInstallationWithPrisma,
  getInstallationWithPrisma,
  updateInstallationFromUnknownWithPrisma,
} from "@/modules/installations/interface/api/installations"
import { InstallationDomainError } from "@/modules/installations/domain/installation"
import { getCurrentUserForAuthWithPrisma } from "@/modules/users/interface/api/users"
import { logger } from "@/lib/server/logger"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "installations", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const currentUser = await getCurrentUserForAuthWithPrisma(permissionCheck.userId)

    if (!currentUser) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    const { id } = await params
    const installation = await getInstallationWithPrisma(id, {
      userId: permissionCheck.userId,
      isAdmin: currentUser.isAdmin,
    })

    if (!installation) {
      return NextResponse.json(
        { error: "Instalacion no encontrada o no tienes acceso a ella" },
        { status: 404 },
      )
    }

    return NextResponse.json(installation)
  } catch {
    return NextResponse.json({ error: "Error al obtener la instalacion" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "installations", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { id } = await params
    const body = await request.json()
    const installation = await updateInstallationFromUnknownWithPrisma(
      id,
      body,
      permissionCheck.userId,
    )

    return NextResponse.json({
      success: true,
      installation,
    })
  } catch (error) {
    if (error instanceof InstallationDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Error al actualizar la instalacion" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "installations", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { id } = await params
    await deleteInstallationWithPrisma(id)

    return NextResponse.json({
      success: true,
      message: "Instalacion eliminada correctamente",
    })
  } catch (error) {
    logger.error("Error deleting installation in API route:", error)
    const errorMessage = error instanceof Error ? error.message : "Error al eliminar la instalacion"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
