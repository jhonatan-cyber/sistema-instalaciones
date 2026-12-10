import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  buildInstallationListFilters,
  createInstallationFromUnknownWithPrisma,
  listInstallationsWithPrisma,
} from "@/modules/installations/interface/api/installations"
import { InstallationDomainError } from "@/modules/installations/domain/installation"
import { getCurrentUserForAuthWithPrisma } from "@/modules/users/interface/api/users"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "installations", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const currentUser = await getCurrentUserForAuthWithPrisma(permissionCheck.userId)

    if (!currentUser) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    const { searchParams } = new URL(request.url)
    const filters = buildInstallationListFilters(
      {
        status: searchParams.get("status"),
        installerId: searchParams.get("installerId"),
      },
      {
        userId: permissionCheck.userId,
        isAdmin: currentUser.isAdmin,
      },
    )

    const installations = await listInstallationsWithPrisma(filters)
    return NextResponse.json(installations)
  } catch (error) {
    if (error instanceof InstallationDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Error al obtener instalaciones" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()
    const isTechnicalVisitSync = Boolean(
      body && typeof body === "object" && !Array.isArray(body) &&
      (body as Record<string, unknown>).serviceType === "technical_visit" &&
      typeof (body as Record<string, unknown>).id === "string",
    )
    const permissionCheck = await requirePermission(
      request,
      "installations",
      isTechnicalVisitSync ? "edit" : "create",
    )
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const installation = await createInstallationFromUnknownWithPrisma(body, permissionCheck.userId)

    return NextResponse.json(installation, { status: 201 })
  } catch (error) {
    if (error instanceof InstallationDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    let errorMessage = "Error al crear instalacion"
    if (error instanceof Error) {
      if (error.message.includes("Unique constraint")) {
        errorMessage = "Esta venta ya tiene una instalacion programada"
      } else {
        errorMessage = error.message
      }
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
