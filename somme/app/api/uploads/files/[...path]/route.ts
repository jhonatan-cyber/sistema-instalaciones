import fs from "node:fs"
import { NextRequest, NextResponse } from "next/server"
import { resolveStoredUploadWithStorage } from "@/modules/uploads/interface/api/uploads"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const params = await context.params
  const resolved = await resolveStoredUploadWithStorage(params.path ?? [])

  if (!resolved || !fs.existsSync(resolved.filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 })
  }

  const file = await fs.promises.readFile(resolved.filePath)
  return new NextResponse(file, {
    headers: {
      "Content-Type": resolved.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
