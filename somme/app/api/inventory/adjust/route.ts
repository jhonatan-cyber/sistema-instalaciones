import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  const { requirePermission, isPermissionError } = await import("@/lib/api-permissions")

  try {
    const permissionCheck = await requirePermission(request, "sales", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const { branchId, type, reference, items } = body as {
      branchId: string
      type: string
      reference: string
      items?: Array<{
        productCatalogId: string
        quantity: number
      }>
    }

    if (!branchId) {
      return NextResponse.json(
        { error: "Se requiere branchId" },
        { status: 400 },
      )
    }

    // Si hay items, descontar stock
    if (items && items.length > 0) {
      for (const item of items) {
        // Buscar inventario existente
        const existing = await prisma.productBranchInventory.findFirst({
          where: {
            productCatalogId: item.productCatalogId,
            branchId,
            status: "active",
          },
        })

        if (existing) {
          // Atualizar stock existente
          await prisma.productBranchInventory.update({
            where: { id: existing.id },
            data: {
              stock: existing.stock - item.quantity,
            },
          })
        } else {
          // Criar novo inventario con stock negativo
          await prisma.productBranchInventory.create({
            data: {
              productCatalogId: item.productCatalogId,
              branchId,
              stock: -item.quantity,
              status: "active",
            },
          })
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error("Error adjusting inventory:", error)
    return NextResponse.json(
      { error: "No se pudo ajustar el inventario" },
      { status: 500 },
    )
  }
}