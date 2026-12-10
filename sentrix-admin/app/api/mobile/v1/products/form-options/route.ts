import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCustomerPriceMultiplier } from "@/lib/server/product-pricing"
import { requireProductReadPermission } from "@/lib/server/product-access"
import { isPermissionError } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const access = await requireProductReadPermission(request)
    if (isPermissionError(access)) return access

    const [brands, suppliers, customerPriceMultiplier] = await Promise.all([
      prisma.brand.findMany({
        where: { active: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.supplier.findMany({
        where: { active: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      getCustomerPriceMultiplier(),
    ])

    return NextResponse.json({ brands, suppliers, customerPriceMultiplier })
  } catch (error) {
    logger.error("Failed to fetch mobile product form options:", error)
    return NextResponse.json({ error: "No se pudieron cargar las opciones del producto" }, { status: 500 })
  }
}