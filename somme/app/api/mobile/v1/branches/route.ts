import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { auth } from "@/lib/auth"
import { BranchAccessError, getBranchScope } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const session = await auth(request)
    if (!session?.user) {
      return NextResponse.json({ error: "Sesión inválida o expirada" }, { status: 401 })
    }

    const access = { userId: session.user.id, userRole: session.user.role }
    const scope = await getBranchScope(access)
    const manage = new URL(request.url).searchParams.get("manage") === "true"

    if (manage) {
      const [viewPermission, createPermission, editPermission, deletePermission] = await Promise.all([
        requirePermission(request, "branches", "view"),
        requirePermission(request, "branches", "create"),
        requirePermission(request, "branches", "edit"),
        requirePermission(request, "branches", "delete"),
      ])
      if (isPermissionError(viewPermission)) return viewPermission

      const branches = await prisma.branch.findMany({
        where: scope.isAdmin ? {} : { id: scope.branchId || "__no_assigned_branch__" },
        orderBy: { name: "asc" },
      })

      return NextResponse.json({
        branches,
        permissions: {
          create: !isPermissionError(createPermission),
          edit: !isPermissionError(editPermission),
          delete: !isPermissionError(deletePermission),
        },
      })
    }

    if (scope.isAdmin) {
      const permissions = await Promise.all([
        requirePermission(request, "dashboard", "view"),
        requirePermission(request, "sales", "view"),
        requirePermission(request, "inventory", "view"),
        requirePermission(request, "cash", "view"),
        requirePermission(request, "expenses", "view"),
      ])
      const authorized = permissions.find((result) => !isPermissionError(result))
      if (!authorized) return permissions[0]
    }

    const branches = scope.isAdmin
      ? await prisma.branch.findMany({
          where: { active: true },
          orderBy: { name: "asc" },
        })
      : scope.branchId
        ? await prisma.branch.findMany({
            where: { id: scope.branchId, active: true },
            orderBy: { name: "asc" },
          })
        : []

    return NextResponse.json(branches)
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile branches:", error)
    return NextResponse.json({ error: "No se pudieron cargar las sucursales" }, { status: 500 })
  }
}