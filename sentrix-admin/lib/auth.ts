import { NextRequest } from "next/server";
import { logger } from "@/lib/server/logger";


export async function auth(request?: NextRequest) {
  try {
    if (!request) {
      return null;
    }


    const authHeader = request.headers.get("authorization");
    const sessionId =
      authHeader?.replace("Bearer ", "") ||
      request.cookies.get("sessionId")?.value;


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

        return null;
      }

      if (!session.user) {

        return null;
      }


      if (session.user.status !== "active") {
      return null;
    }
      if (session.user.role?.status === "inactive") return null;


      const now = new Date();
      const timeUntilExpiry = session.expiresAt.getTime() - now.getTime();
      if (timeUntilExpiry < 0) {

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
  } catch  {

    return null;
  }
}
