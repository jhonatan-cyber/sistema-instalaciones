import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listClientsWithPrisma,
  createClientWithPrisma,
} from "@/modules/clients/interface/api/clients";
import { ClientValidationError } from "@/modules/clients/domain/client"
export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "clients", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""

    const clients = await listClientsWithPrisma(search || undefined)
    return NextResponse.json(clients)
  } catch (error) {
    logger.error("[CLIENTS_GET]", error)
    return NextResponse.json({ error: "Failed to fetch clients" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "clients", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const client = await createClientWithPrisma(body)
    return NextResponse.json(client, { status: 201 })
  } catch (error) {
    if (error instanceof ClientValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: error }, { status: 400 })
    }
    logger.error("[CLIENTS_POST]", error)
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 })
  }
}
