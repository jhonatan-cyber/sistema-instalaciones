import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listSuppliers,
  createSupplier,
} from "@/modules/suppliers/interface/api/suppliers";
import {
  isSupplierNotFoundError,
  isSupplierValidationError,
  SupplierNotFoundError,
  SupplierValidationError,
} from "@/modules/suppliers/domain/supplier";
export async function GET(request: NextRequest) {
  try {
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(request, "suppliers", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || undefined

    const suppliers = await listSuppliers({ search })
    return NextResponse.json(suppliers)
  } catch (error) {
    logger.error("Error fetching suppliers:", error)
    return NextResponse.json({ error: "Failed to fetch suppliers" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "suppliers", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const supplier = await createSupplier(body)
    return NextResponse.json(supplier, { status: 201 })
  } catch (error) {
    logger.error("Error creating supplier:", error)

    if (isSupplierValidationError(error)) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 400 },
      )
    }

    return NextResponse.json({ error: "Failed to create supplier" }, { status: 500 })
  }
}
