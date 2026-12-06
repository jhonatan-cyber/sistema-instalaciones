import { NextRequest } from "next/server";
import { logger } from "@/lib/server/logger";

// Versión simple para desarrollo/producción sin NextAuth
export async function auth(request?: NextRequest) {
  try {
    if (!request) {
      return null;
    }

    // Obtener sessionId del header Authorization o de cookies
    const authHeader = request.headers.get("authorization");
    const sessionId =
      authHeader?.replace("Bearer ", "") ||
      request.cookies.get("sessionId")?.value;

    // Verificar sesión en la base de datos
    try {
      const { prisma } = await import("@/lib/prisma")
      if (!sessionId) {
      return null;
    }

      const session = await prisma.userSession.findFirst({
        where: {
          sessionId: sessionId,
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
      });

      if (!session) {
        // Session no encontrada (probablemente expirada o inválida)
        return null;
      }

      if (!session.user) {
        // Session encontrada pero sin usuario (datos corruptos)
        return null;
      }

      // Verificar que el usuario esté activo
      if (session.user.status !== "active") {
      return null;
    }
      if (session.user.role?.status === "inactive") return null;

      // Verificar si la sesión está por expirar (opcional: para logging)
      const now = new Date();
      const timeUntilExpiry = session.expiresAt.getTime() - now.getTime();
      if (timeUntilExpiry < 0) {
        // Sesion expirada
        return null;
      }

      const shouldRefreshLastSeen =
        !session.lastSeenAt ||
        now.getTime() - session.lastSeenAt.getTime() > 5 * 60 * 1000;

      if (shouldRefreshLastSeen) {
        void prisma.userSession
          .update({
            where: { id: session.id },
            data: { lastSeenAt: now },
          })
          .catch((updateError) => {
            logger.error("Database error updating session lastSeenAt:", updateError);
          });
      }

      return {
        user: {
          id: session.user.id,
          email: session.user.email,
          name: `${session.user.firstName} ${session.user.lastName}`,
          firstName: session.user.firstName,
          lastName: session.user.lastName,
          role: session.user.role?.name || "user",
        },
      };
    } catch (dbError) {
      logger.error("Database error in auth:", dbError);
      return null;
    }
  } catch (error) {

    return null;
  }
}
