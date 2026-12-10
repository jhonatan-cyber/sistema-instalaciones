import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const permission = await requirePermission(request, "suppliers", "view")
  if (isPermissionError(permission)) return permission
  const { id } = await params
  const { prisma } = await import("@/lib/prisma")
  const items = await prisma.purchaseItem.findMany({
    where: {
      purchase: { supplierId: id, status: { notIn: ["anulada", "cancelada", "borrador", "pendiente"] } },
    },
    select: {
      id: true,
      price: true,
      quantity: true,
      purchase: { select: { id: true, date: true, branch: { select: { name: true } } } },
      product: { select: { id: true, name: true, code: true } },
    },
    orderBy: { purchase: { date: "desc" } },
    take: 100,
  })
  return NextResponse.json(items.map((item) => ({
    id: item.id,
    purchaseId: item.purchase.id,
    date: item.purchase.date,
    branchName: item.purchase.branch.name,
    productId: item.product.id,
    productName: item.product.name,
    productCode: item.product.code,
    quantity: item.quantity,
    price: Number(item.price),
  })))
}
