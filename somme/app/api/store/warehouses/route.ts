import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const deposits = await prisma.branch.findMany({
      where: {
        active: true,
        type: "warehouse",
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        email: true,
        type: true,
      },
    })

    return NextResponse.json({
      data: deposits,
    })
  } catch {
    return NextResponse.json(
      { error: "No se pudieron consultar los depositos del catalogo." },
      { status: 500 },
    )
  }
}
