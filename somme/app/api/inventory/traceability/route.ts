import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"

const CreateSchema = z.object({
  productId: z.string().min(1), branchId: z.string().min(1), lotCode: z.string().trim().min(1),
  quantity: z.number().int().positive(), expiresAt: z.string().nullable().optional(),
  serials: z.array(z.string().trim().min(1)).default([]),
})

export async function GET(request: NextRequest) {
  const permission = await requirePermission(request, "inventory", "view")
  if (isPermissionError(permission)) return permission
  const { prisma } = await import("@/lib/prisma")
  const expired = await prisma.stockReservation.findMany({
    where: { status: "active", expiresAt: { lte: new Date() } }, select: { orderId: true },
  })
  await prisma.stockReservation.updateMany({
    where: { status: "active", expiresAt: { lte: new Date() } }, data: { status: "expired" },
  })
  if (expired.length) await prisma.inventorySerial.updateMany({
    where: { status: "reserved", orderId: { in: [...new Set(expired.map((row) => row.orderId))] } },
    data: { status: "available", orderId: null },
  })
  const [lots, serials, reservations, branches, availableProducts] = await Promise.all([
    prisma.inventoryLot.findMany({ where: { status: "active" }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.inventorySerial.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.stockReservation.findMany({ where: { status: "active" }, orderBy: { expiresAt: "asc" }, take: 100 }),
    prisma.branch.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { active: true, branchId: { not: null } }, select: { id: true, name: true, code: true, branchId: true, stock: true }, orderBy: { name: "asc" }, take: 500 }),
  ])
  const productIds = [...new Set([...lots.map((row) => row.productId), ...serials.map((row) => row.productId)])]
  const products = await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, code: true } })
  const productMap = new Map(products.map((product) => [product.id, product]))
  return NextResponse.json({
    lots: lots.map((row) => ({ ...row, product: productMap.get(row.productId) })),
    serials: serials.map((row) => ({ ...row, product: productMap.get(row.productId) })),
    reservations, branches, availableProducts,
  })
}

export async function POST(request: NextRequest) {
  const permission = await requirePermission(request, "inventory", "edit")
  if (isPermissionError(permission)) return permission
  const parsed = CreateSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: "Datos de lote inválidos" }, { status: 400 })
  const { prisma } = await import("@/lib/prisma")
  const data = parsed.data
  if (new Set(data.serials).size !== data.serials.length || data.serials.length > data.quantity) {
    return NextResponse.json({ error: "Las series deben ser únicas y no exceder la cantidad del lote" }, { status: 400 })
  }
  try {
    const lot = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({ where: { id: data.productId, branchId: data.branchId, active: true } })
      if (!product) throw new Error("Producto no encontrado en la sucursal")
      const tracked = await tx.inventoryLot.aggregate({
        where: { productId: product.id, branchId: data.branchId, status: "active" }, _sum: { quantity: true },
      })
      if (Number(tracked._sum.quantity || 0) + data.quantity > product.stock) {
        throw new Error("La cantidad en lotes excede el stock físico disponible")
      }
      const created = await tx.inventoryLot.create({ data: {
        productId: product.id, branchId: data.branchId, code: data.lotCode,
        quantity: data.quantity, availableQuantity: data.quantity,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      } })
      if (data.serials.length) await tx.inventorySerial.createMany({ data: data.serials.map((serial) => ({
        productId: product.id, branchId: data.branchId, lotId: created.id, serial,
      })) })
      return created
    })
    return NextResponse.json(lot, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo crear el lote" }, { status: 400 })
  }
}
