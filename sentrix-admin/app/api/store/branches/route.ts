import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const branches = await prisma.branch.findMany({
      where: {
        active: true,
        type: "branch",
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
      data: branches,
    })
  } catch {
    return NextResponse.json(
      { error: "No se pudieron consultar las sucursales del catalogo." },
      { status: 500 },
    )
  }
}
