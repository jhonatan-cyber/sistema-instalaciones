import { logger } from "@/lib/server/logger";
import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { logoutWithPrisma } from "@/modules/auth/interface/api/auth"
function createLogoutResponse() {
  const response = NextResponse.json({ success: true })
  response.cookies.set("sessionId", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(0),
    path: "/",
  })
  return response
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth(request)

    if (session?.user) {
      const sessionCookie = request.cookies.get("sessionId")?.value

      if (sessionCookie) {
        await logoutWithPrisma({
          userId: session.user.id,
          sessionId: sessionCookie,
        })
      }
    }

    return createLogoutResponse()
  } catch (error) {
    logger.error("Error en logout:", error)
    return createLogoutResponse()
  }
}
