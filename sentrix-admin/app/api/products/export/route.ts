import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listProductsForExportWithPrisma } from "@/modules/products/interface/api/products"
import ExcelJS from "exceljs"
import fs from "node:fs"
import path from "node:path"
export const dynamic = "force-dynamic"

async function getImageBuffer(photoPath: string): Promise<Buffer | null> {
  try {
    if (
      photoPath.startsWith("/img/") ||
      photoPath.startsWith("/public/") ||
      photoPath.startsWith("img/") ||
      photoPath.startsWith("public/")
    ) {
      const relativePath = photoPath.replace(/^\/+/, "").replace(/^public\//, "")
      if (relativePath.split(/[\\/]+/).includes("..")) return null
      const publicRoot = path.join(process.cwd(), "public")
      const filePath = path.join(process.cwd(), "public", relativePath)
      if (!filePath.startsWith(publicRoot + path.sep)) return null

      if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath)
      }

      return null
    }

    if (photoPath.startsWith("http://") || photoPath.startsWith("https://")) {
      const response = await fetch(photoPath, {
        signal: AbortSignal.timeout(5000),
      })

      if (!response.ok) {
        return null
      }

      const arrayBuffer = await response.arrayBuffer()
      return Buffer.from(arrayBuffer)
    }

    return null
  } catch (error) {
    logger.error(`Error loading image ${photoPath}:`, error)
    return null
  }
}

function getImageExtension(url: string): "png" | "jpeg" {
  const lower = url.toLowerCase()
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return "jpeg"
  }
  return "png"
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "products", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get("categoryId")
    const supplierId = searchParams.get("supplierId")
    const branchId = searchParams.get("branchId")
    const search = searchParams.get("search") || ""

    const groupedProducts = await listProductsForExportWithPrisma({
      search,
      categoryId,
      supplierId,
      branchId,
    })

    const workbook = new ExcelJS.Workbook()
    workbook.creator = "SOMME Technology"
    workbook.created = new Date()

    const catalogSheet = workbook.addWorksheet("Catalogo", {
      views: [{ showGridLines: true }],
    })

    catalogSheet.columns = [
      { key: "codigo", width: 22 },
      { key: "fotografia", width: 20 },
      { key: "marca", width: 16 },
      { key: "modelo", width: 16 },
      { key: "categoria", width: 20 },
      { key: "descripcion", width: 70 },
      { key: "precio", width: 14 },
    ]

    catalogSheet.mergeCells("A1:G1")
    const titleCell = catalogSheet.getCell("A1")
    titleCell.value = "CATALOGO DE EQUIPOS SOMME TECHNOLOGY"
    titleCell.font = { bold: true, size: 14 }
    titleCell.alignment = { horizontal: "center", vertical: "middle" }
    catalogSheet.getRow(1).height = 25
    catalogSheet.getRow(2).height = 10

    const headerRow = catalogSheet.getRow(3)
    headerRow.values = ["CODIGO", "FOTOGRAFIA", "MARCA", "MODELO", "CATEGORIA", "DESCRIPCION", "PRECIO"]
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } }
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E3A5F" },
    }
    headerRow.alignment = { horizontal: "center", vertical: "middle" }
    headerRow.height = 20

    let currentRow = 4
    for (const product of groupedProducts) {
      const row = catalogSheet.getRow(currentRow)
      const price = product.salePrice > 0 ? `${product.salePrice} Bs` : "-"
      const description = [product.name, product.description].filter(Boolean).join(" - ")

      row.values = [
        product.code,
        "",
        product.brand ?? "-",
        product.model ?? "-",
        product.category?.name ?? "-",
        description,
        price,
      ]

      row.height = 80
      row.getCell(1).alignment = { vertical: "middle" }
      row.getCell(3).alignment = { vertical: "middle" }
      row.getCell(4).alignment = { vertical: "middle" }
      row.getCell(5).alignment = { vertical: "middle" }
      row.getCell(6).alignment = { vertical: "middle", wrapText: true }
      row.getCell(7).alignment = { vertical: "middle", horizontal: "right" }

      if (product.photo) {
        const imageBuffer = await getImageBuffer(product.photo)
        if (imageBuffer) {
          try {
            const imageId = workbook.addImage({
              buffer: imageBuffer,
              extension: getImageExtension(product.photo),
            } as unknown as ExcelJS.Image)

            catalogSheet.addImage(imageId, {
              tl: { col: 1, row: currentRow - 1 } as unknown as ExcelJS.Anchor,
              br: { col: 2, row: currentRow } as unknown as ExcelJS.Anchor,
              editAs: "oneCell",
            })
          } catch (error) {
            logger.error(`Error adding image to Excel for product ${product.code}:`, error)
          }
        }
      }

      currentRow++
    }

    const detailSheet = workbook.addWorksheet("Resumen Comercial")
    detailSheet.columns = [
      { key: "codigo", width: 22 },
      { key: "nombre", width: 30 },
      { key: "marca", width: 16 },
      { key: "modelo", width: 16 },
      { key: "categoria", width: 20 },
      { key: "proveedor", width: 22 },
      { key: "sucursales", width: 12 },
      { key: "precioCompra", width: 20 },
      { key: "precioVenta", width: 20 },
      { key: "stockTotal", width: 14 },
      { key: "stockMinimo", width: 14 },
      { key: "descripcion", width: 50 },
      { key: "fotoUrl", width: 50 },
    ]
    const canViewCost = ["admin", "administrador"].includes(permissionCheck.userRole?.toLowerCase() ?? "")
    detailSheet.getColumn("precioCompra").hidden = !canViewCost

    const detailHeaderRow = detailSheet.getRow(1)
    detailHeaderRow.values = [
      "CODIGO",
      "NOMBRE",
      "MARCA",
      "MODELO",
      "CATEGORIA",
      "PROVEEDOR",
      "SUCURSALES",
      "PRECIO COMPRA (Bs)",
      "PRECIO VENTA (Bs)",
      "STOCK TOTAL",
      "STOCK MINIMO",
      "DESCRIPCION",
      "FOTO URL",
    ]
    detailHeaderRow.font = { bold: true }
    detailHeaderRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0E0E0" },
    }

    groupedProducts.forEach((product) => {
      detailSheet.addRow({
        codigo: product.code,
        nombre: product.name,
        marca: product.brand ?? "",
        modelo: product.model ?? "",
        categoria: product.category?.name ?? "",
        proveedor: product.supplier?.name ?? "",
        sucursales: product.branchCount ?? product.branchProducts?.length ?? 1,
        precioCompra: canViewCost ? product.purchasePrice : undefined,
        precioVenta: product.salePrice,
        stockTotal: product.totalStock ?? product.stock,
        stockMinimo: product.minimumStock,
        descripcion: product.description ?? "",
        fotoUrl: product.photo ?? "",
      })
    })

    const branchSheet = workbook.addWorksheet("Stock por Sucursal")
    branchSheet.columns = [
      { key: "codigo", width: 22 },
      { key: "nombre", width: 30 },
      { key: "sucursal", width: 20 },
      { key: "estado", width: 12 },
      { key: "stock", width: 12 },
      { key: "stockMinimo", width: 14 },
      { key: "unidad", width: 14 },
      { key: "precioVenta", width: 18 },
    ]

    const branchHeaderRow = branchSheet.getRow(1)
    branchHeaderRow.values = [
      "CODIGO",
      "NOMBRE",
      "SUCURSAL",
      "ESTADO",
      "STOCK",
      "STOCK MINIMO",
      "UNIDAD",
      "PRECIO VENTA (Bs)",
    ]
    branchHeaderRow.font = { bold: true }
    branchHeaderRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0E0E0" },
    }

    groupedProducts.forEach((product) => {
      const branchProducts = product.branchProducts ?? [product]
      branchProducts.forEach((branchProduct) => {
        branchSheet.addRow({
          codigo: branchProduct.code,
          nombre: branchProduct.name,
          sucursal: branchProduct.branchName ?? "",
          estado: branchProduct.active ? "Activa" : "Inactiva",
          stock: branchProduct.stock,
          stockMinimo: branchProduct.minimumStock,
          unidad: branchProduct.unit,
          precioVenta: branchProduct.salePrice,
        })
      })
    })

    const buffer = await workbook.xlsx.writeBuffer()

    const date = new Date().toISOString().split("T")[0]
    const filename = `catalogo-productos-${date}.xlsx`

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    logger.error("Error exporting products:", error)
    return NextResponse.json(
      { error: "Error al exportar productos" },
      { status: 500 },
    )
  }
}
