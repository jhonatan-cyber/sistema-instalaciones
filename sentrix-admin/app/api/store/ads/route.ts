import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { listPublicAssetsWithStorage } from "@/modules/uploads/interface/api/uploads"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.NEXTAUTH_URL?.trim() ||
      `${request.nextUrl.protocol}//${request.nextUrl.host}`
    const baseUrl = appUrl.replace(/\/$/, "")
    const files = await listPublicAssetsWithStorage("ads")

    const ads = files.map((file) => ({
      url: `${baseUrl}${file.path}`,
      alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
    }))

    return NextResponse.json(
      { data: ads },
      { headers: { "Cache-Control": "public, max-age=60" } },
    )
  } catch (error) {
    logger.error("Error fetching ads:", error)
    return NextResponse.json({ error: "Failed to fetch ads" }, { status: 500 })
  }
}
