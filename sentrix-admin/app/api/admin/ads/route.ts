import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { deleteStoredUpload, saveOptimizedAdBannerImage } from "@/lib/server/upload-storage"
import { pusherServer, PUSHER_CHANNELS, PUSHER_EVENTS } from "@/lib/pusher"
export const dynamic = "force-dynamic"
let adsRealtimeDisabled = false

async function notifyAdsUpdated(payload: Record<string, unknown>) {
  if (adsRealtimeDisabled) return

  try {
    await Promise.all([
      pusherServer.trigger(PUSHER_CHANNELS.STOREFRONT_ADS, PUSHER_EVENTS.ADS_UPDATED, payload),
      pusherServer.trigger(PUSHER_CHANNELS.STOREFRONT_SYNC, PUSHER_EVENTS.STOREFRONT_CONTENT_UPDATED, {
        resource: "ads",
        ...payload,
      }),
    ])
  } catch (error) {
    const status = (error as { status?: number } | undefined)?.status

    if (status === 401) {
      adsRealtimeDisabled = true
      logger.warn(
        "[ADS] Realtime deshabilitado por credenciales Pusher invÃ¡lidas (401). VerificÃ¡ PUSHER_APP_ID / NEXT_PUBLIC_PUSHER_KEY / PUSHER_SECRET / NEXT_PUBLIC_PUSHER_CLUSTER.",
      )
      return
    }

    logger.warn("[ADS] No se pudo emitir evento realtime:", error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "manage")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const form = await request.formData()
    const file = form.get("file") as unknown as File

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const saved = await saveOptimizedAdBannerImage({
      file,
      prefix: "ad",
      maxSizeMb: 5,
    })

    await notifyAdsUpdated({
      action: "created",
      filename: saved.filename,
      path: saved.publicPath,
      at: Date.now(),
    })

    return NextResponse.json({ path: saved.publicPath, filename: saved.filename }, { status: 201 })
  } catch (error) {
    logger.error("Error uploading ad:", error)
    return NextResponse.json(
      { error: `Upload failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "manage")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const filename = searchParams.get("filename")

    if (!filename) {
      return NextResponse.json({ error: "Filename required" }, { status: 400 })
    }

    const safeName = filename.split(/[\\/]/).pop() || ""
    if (!safeName || safeName !== filename) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 })
    }

    if (!(await deleteStoredUpload("ads", safeName))) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    await notifyAdsUpdated({
      action: "deleted",
      filename: safeName,
      at: Date.now(),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error("Error deleting ad:", error)
    return NextResponse.json(
      { error: `Delete failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    )
  }
}
