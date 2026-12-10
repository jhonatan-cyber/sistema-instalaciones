import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import {
  listActiveSessionsWithPrisma,
  revokeOtherSessionsWithPrisma,
  revokeSessionWithPrisma,
} from "@/modules/auth/interface/api/auth"
import {
  CurrentSessionRevokeError,
  SessionNotFoundError,
} from "@/modules/auth/domain/auth"

async function getSessionContext(request: NextRequest) {
  const session = await auth(request)
  const bearerSessionId = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  const currentSessionId = bearerSessionId || request.cookies.get("sessionId")?.value || null

  if (!session?.user?.id) {
    return null
  }

  return {
    userId: session.user.id,
    currentSessionId,
  }
}

export async function GET(request: NextRequest) {
  try {
    const sessionContext = await getSessionContext(request)
    if (!sessionContext?.userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const result = await listActiveSessionsWithPrisma({
      userId: sessionContext.userId,
      currentSessionId: sessionContext.currentSessionId,
    })

    return NextResponse.json(result)
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const sessionContext = await getSessionContext(request)
    if (!sessionContext?.userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const { sessionId } = await request.json()

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID es requerido" },
        { status: 400 },
      )
    }

    const result = await revokeSessionWithPrisma({
      userId: sessionContext.userId,
      sessionId,
      currentSessionId: sessionContext.currentSessionId,
    })

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof SessionNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (error instanceof CurrentSessionRevokeError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const sessionContext = await getSessionContext(request)
    if (!sessionContext?.userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    if (!sessionContext.currentSessionId) {
      return NextResponse.json(
        { error: "ID de sesion actual no encontrado" },
        { status: 400 },
      )
    }

    const result = await revokeOtherSessionsWithPrisma({
      userId: sessionContext.userId,
      currentSessionId: sessionContext.currentSessionId,
    })

    return NextResponse.json(result)
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}
