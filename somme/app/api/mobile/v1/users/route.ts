import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { listUsersWithPrisma, type UserResponse } from "@/modules/users/interface/api/users"

export const dynamic = "force-dynamic"

function toMobileUser(user: UserResponse) {
  return {
    id: user.id,
    ci: user.ci,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    roleId: user.roleId,
    role: user.role,
    roleDetails: user.roleDetails,
    branchId: user.branchId,
    branch: user.branch,
    address: user.address,
    status: user.status,
    createdAt: user.createdAt,
  }
}

export async function GET(request: NextRequest) {
  try {
    const [viewPermission, createPermission, editPermission, deletePermission] = await Promise.all([
      requirePermission(request, "users", "view"),
      requirePermission(request, "users", "create"),
      requirePermission(request, "users", "edit"),
      requirePermission(request, "users", "delete"),
    ])
    if (isPermissionError(viewPermission)) return viewPermission

    const search = new URL(request.url).searchParams.get("search")?.trim() || undefined
    const users = await listUsersWithPrisma(search)

    return NextResponse.json({
      users: users.map(toMobileUser),
      permissions: {
        create: !isPermissionError(createPermission),
        edit: !isPermissionError(editPermission),
        delete: !isPermissionError(deletePermission),
      },
    })
  } catch (error) {
    logger.error("Failed to fetch mobile users:", error)
    return NextResponse.json({ error: "No se pudieron cargar los usuarios" }, { status: 500 })
  }
}