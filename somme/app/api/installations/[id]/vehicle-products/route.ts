import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listInstallationVehicleProductsWithPrisma } from "@/modules/installations/interface/api/installations"
import { getCurrentUserForAuthWithPrisma } from "@/modules/users/interface/api/users"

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
    const vehicleProducts = await listInstallationVehicleProductsWithPrisma(id, {
      userId: permissionCheck.userId,
      isAdmin: currentUser.isAdmin,
    })

    return NextResponse.json(vehicleProducts)
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INSTALLATION_NOT_FOUND_OR_FORBIDDEN") {
        return NextResponse.json(
          { error: "Instalacion no encontrada o no tienes acceso a ella" },
          { status: 404 },
        )
      }
      if (error.message === "INSTALLATION_VEHICLE_NOT_RESOLVED") {
        return NextResponse.json(
          { error: "No se pudo determinar el vehiculo para obtener productos" },
          { status: 400 },
        )
      }
    }

    return NextResponse.json({ error: "Error al obtener productos del vehiculo" }, { status: 500 })
  }
}
