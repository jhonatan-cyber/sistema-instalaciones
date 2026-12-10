import { NextRequest, NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { InventoryImportSchema, validateInventoryImportRows } from "@/modules/inventory/domain/inventory-import"
import { applyInventoryStockAdjustment } from "@/modules/inventory/infrastructure/prisma/stock-adjustments"

export async function POST(request: NextRequest) {
  const permission = await requirePermission(request, "inventory", "edit")
  if (isPermissionError(permission)) return permission
  const parsed = InventoryImportSchema.safeParse(await request.json())
  if (!parsed.success) return NextResponse.json({ error: "Archivo de importación inválido" }, { status: 400 })
  const validation = validateInventoryImportRows(parsed.data.rows)
  const { prisma } = await import("@/lib/prisma")
  const resolved = [] as Array<{
    rowNumber: number; productId: string; productCatalogId: string | null; productName: string;
    branchId: string; branchName: string; currentStock: number; targetStock: number;
    purchasePrice?: number; salePrice?: number
  }>

  for (const row of validation.valid) {
    const branch = await prisma.branch.findFirst({
      where: { OR: [{ id: row.branch }, { name: { equals: row.branch, mode: "insensitive" } }], active: true },
      select: { id: true, name: true },
    })
    if (!branch) { validation.errors.push({ rowNumber: row.rowNumber, message: `Sucursal no encontrada: ${row.branch}` }); continue }
    const products = await prisma.product.findMany({
      where: { code: { equals: row.productCode, mode: "insensitive" }, branchId: branch.id, active: true },
      select: { id: true, name: true, stock: true, catalogProductId: true },
      take: 2,
    })
    if (products.length !== 1) {
      validation.errors.push({ rowNumber: row.rowNumber, message: products.length ? "Código ambiguo en la sucursal" : `Producto no encontrado: ${row.productCode}` })
      continue
    }
    const product = products[0]
    resolved.push({
      rowNumber: row.rowNumber, productId: product.id, productCatalogId: product.catalogProductId,
      productName: product.name, branchId: branch.id, branchName: branch.name,
      currentStock: product.stock, targetStock: row.stock,
      purchasePrice: row.purchasePrice, salePrice: row.salePrice,
    })
  }

  if (parsed.data.dryRun || validation.errors.length) {
    return NextResponse.json({ rows: resolved, errors: validation.errors, canApply: validation.errors.length === 0 })
  }

  const result = await prisma.$transaction(async (tx) => {
    const duplicate = await tx.inventoryImport.findUnique({ where: { id: parsed.data.importId } })
    if (duplicate) return { duplicate: true, applied: duplicate.rowCount }
    for (const row of resolved) {
      const delta = row.targetStock - row.currentStock
      if (delta !== 0 || row.purchasePrice || row.salePrice) {
        await applyInventoryStockAdjustment(tx, {
          productId: row.productId, delta, purchasePrice: row.purchasePrice, salePrice: row.salePrice,
        })
      }
      if (delta !== 0) await tx.stockEntry.create({ data: {
        productId: row.productId, productCatalogId: row.productCatalogId,
        quantity: delta, reason: "ajuste", branchId: row.branchId, userId: permission.userId,
        notes: `[inventory-import:${parsed.data.importId}] stock=${row.currentStock}->${row.targetStock}`,
      } })
    }
    await tx.inventoryImport.create({ data: {
      id: parsed.data.importId, userId: permission.userId, rowCount: resolved.length,
      summary: { adjustments: resolved.filter((row) => row.currentStock !== row.targetStock).length },
    } })
    return { duplicate: false, applied: resolved.length }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return NextResponse.json(result)
}
