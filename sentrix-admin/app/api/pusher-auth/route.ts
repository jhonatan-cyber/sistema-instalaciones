import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import {
  InvalidRealtimeChannelParamsError,
  InvalidSessionError,
  UnauthorizedChannelError,
} from "@/modules/auth/domain/auth"
import { authorizePusherChannelWithPrisma } from "@/modules/auth/interface/api/auth"

function parsePusherAuthRequest(req: NextRequest) {
  return req.text().then((body) => {
    const bodyParams = new URLSearchParams(body)
    return {
      socketId: bodyParams.get("socket_id") || "",
      channelName: bodyParams.get("channel_name") || "",
    }
  })
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await auth(req)
    const sessionId = req.cookies.get("sessionId")?.value || ""

    if (!session?.user?.id || !sessionId) {
      throw new InvalidSessionError()
    }

    const input = await parsePusherAuthRequest(req)
    const authResponse = await authorizePusherChannelWithPrisma({
      ...input,
      sessionId,
    })

    return NextResponse.json(authResponse, { status: 200 })
  } catch (error) {
    if (error instanceof InvalidRealtimeChannelParamsError) {
      return NextResponse.json({ error: "Missing Parameters" }, { status: 400 })
    }
    if (error instanceof InvalidSessionError) {
      return NextResponse.json({ error: "Invalid Session" }, { status: 401 })
    }
    if (error instanceof UnauthorizedChannelError) {
      return NextResponse.json({ error: "Unauthorized Channel" }, { status: 403 })
    }

    const message = error instanceof Error ? error.message : "Error procesando la solicitud"
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: process.env.NODE_ENV === "development" ? message : undefined,
      },
      { status: 500 },
    )
  }
}
