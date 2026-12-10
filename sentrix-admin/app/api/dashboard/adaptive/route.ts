import { NextRequest } from "next/server"
import { auth } from "@/lib/auth"
import { getAdaptiveDashboardWithPrisma } from "@/modules/reports/interface/api/get-adaptive-dashboard"

export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    const { searchParams } = new URL(request.url)
    const modulesParam = searchParams.get("modules")

    if (!modulesParam) {
      return Response.json({})
    }

    const { prisma } = await import("@/lib/prisma")
    const stats = await getAdaptiveDashboardWithPrisma(prisma, {
      modules: modulesParam.split(","),
      userId: session?.user?.id ?? null,
    })

    return Response.json(stats)
  } catch {
    return Response.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}
