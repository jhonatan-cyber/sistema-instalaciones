import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { BranchSchema } from "@/modules/branches/application/validations/branch"
import { isBranchValidationError, isBranchNotFoundError } from "@/modules/branches/domain/branch"
import {
  listBranches,
  createBranch,
} from "@/modules/branches/interface/api/branches"
export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "branches", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const type = searchParams.get("type") || ""

    const result = await listBranches({ search, type })

    // Return the data array directly to match existing behavior
    return NextResponse.json(result.data)
  } catch (error) {
    logger.error("Failed to fetch branches:", error)
    return NextResponse.json({ error: "Failed to fetch branches" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "branches", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const parsed = BranchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.issues[0]?.message },
        { status: 400 },
      )
    }

    const branch = await createBranch(parsed.data)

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

    return NextResponse.json(transformed, { status: 201 })
  } catch (error) {
    logger.error("Failed to create branch:", error)

    if (isBranchValidationError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Handle Prisma unique constraint error
    if (error instanceof Error && error.message.includes("Unique")) {
      return NextResponse.json({ error: "Ya existe una sucursal con ese nombre" }, { status: 409 })
    }

    return NextResponse.json({ error: "Failed to create branch" }, { status: 500 })
  }
}