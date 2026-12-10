import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { isAdministratorRoleName } from "@/modules/roles/domain/permissions"

export type DashboardSession = {
  userId: string
  isAdmin: boolean
  canViewDashboard: boolean
}

/**
 * Resuelve la sesión actual desde la cookie httpOnly `sessionId` para usarla en
 * Server Components. Replica las comprobaciones de `lib/auth.ts` (sesión
 * activa, no expirada, usuario activo y rol activo).
 */
export async function getDashboardSession(): Promise<DashboardSession | null> {
  const sessionId = (await cookies()).get("sessionId")?.value
  if (!sessionId) return null

  const session = await prisma.userSession.findFirst({
    where: {
      sessionId,
      isActive: true,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: {
        include: {
          role: true,
        },
      },
    },
  })

  const user = session?.user
  if (!user) return null
  if (user.status !== "active") return null
  if (user.role?.status === "inactive") return null

  const permissions = user.role?.permissions ?? []
  const isAdmin = isAdministratorRoleName(user.role?.name)

  return {
    userId: user.id,
    isAdmin,
    canViewDashboard: isAdmin || permissions.includes("dashboard:view"),
  }
}
