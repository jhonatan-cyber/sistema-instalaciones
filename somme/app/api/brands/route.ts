import { NextRequest, NextResponse } from "next/server"
import { ZodError } from "zod"
import { Prisma } from "@prisma/client"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listBrandsWithPrisma, createBrandWithPrisma } from "@/modules/brands/interface/api/brands"
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService"

function handleError(error: unknown, operation: string) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Datos inválidos",
        details: error.errors.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      },
      { status: 400 },
    )
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Ya existe una marca con ese nombre" }, { status: 409 })
    }
    if (error.code === "P1001") {
      return NextResponse.json({ error: "No se pudo conectar a la base de datos" }, { status: 503 })
    }
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    return NextResponse.json({ error: "Error de validación en los datos proporcionados" }, { status: 400 })
  }
  return NextResponse.json({ error: `Error interno del servidor al ${operation}` }, { status: 500 })
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "brands", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const activeParam = searchParams.get("active")
    const searchParam = searchParams.get("search")

    const active = activeParam !== null ? activeParam === "true" : undefined
    const brands = await listBrandsWithPrisma(active, searchParam ?? undefined)

    return NextResponse.json({ data: brands, count: brands.length })
  } catch (error) {
    return handleError(error, "obtener marcas")
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "brands", "create")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const body = await request.json()
    const brand = await createBrandWithPrisma(body)

    notifyStorefrontSync("brands", { action: "created", brandId: brand.id })

    return NextResponse.json(brand, { status: 201 })
  } catch (error) {
    if (error instanceof ZodError) {
      return handleError(error, "crear marca")
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json({ error: "Ya existe una marca con ese nombre" }, { status: 409 })
      }
    }
    return handleError(error, "crear marca")
  }
}