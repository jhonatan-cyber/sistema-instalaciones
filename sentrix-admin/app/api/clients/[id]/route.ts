import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getClientWithPrisma,
  updateClientWithPrisma,
  toggleClientWithPrisma,
  deleteClientWithPrisma,
} from "@/modules/clients/interface/api/clients"
import {
  ClientNotFoundError,
  ClientHasAssociationsError,
  ClientValidationError,
} from "@/modules/clients/domain/client";
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(_request, "clients", "view");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    const client = await getClientWithPrisma(id)
    if (!client) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 })
    return NextResponse.json(client)
  } catch (error) {
    logger.error("Error fetching client:", error)
    return NextResponse.json({ error: "Error al obtener cliente" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "clients", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    const body = await request.json()
    const client = await updateClientWithPrisma(id, body)
    return NextResponse.json(client)
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (error instanceof ClientValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: error }, { status: 400 })
    }
    logger.error("Error updating client:", error)
    return NextResponse.json({ error: "Error al actualizar cliente" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "clients", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    const body = await request.json()
    const { active } = body

    if (typeof active !== "boolean") {
      return NextResponse.json(
        { error: "Parámetro 'active' requerido y debe ser boolean" },
        { status: 400 },
      )
    }

    const client = await toggleClientWithPrisma(id, active)
    return NextResponse.json(client)
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    logger.error("Error toggling client active state:", error)
    return NextResponse.json({ error: "Error al actualizar estado del cliente" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(_request, "clients", "delete");
  if (isPermissionError(access)) return access;

  try {
    const { id } = await params
    await deleteClientWithPrisma(id)
    return NextResponse.json({ success: true, message: "Cliente eliminado" })
  } catch (error) {
    if (error instanceof ClientNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (error instanceof ClientHasAssociationsError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    logger.error("Error deleting client:", error)
    return NextResponse.json({ error: "Error al eliminar cliente" }, { status: 500 })
  }
}
