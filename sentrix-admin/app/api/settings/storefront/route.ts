import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import path from "node:path"
import { unlink } from "node:fs/promises"
import sharp from "sharp"
import { saveUploadBuffer } from "@/lib/server/upload-storage"

export const dynamic = "force-dynamic"

const storefrontSettingsSchema = z.object({
  checkoutQrImageUrl: z
    .string()
    .trim()
    .url("La URL del QR no es valida")
    .or(z.literal(""))
    .optional(),
  facebookUrl: z
    .string()
    .trim()
    .url("La URL de Facebook no es valida")
    .or(z.literal(""))
    .optional(),
  instagramUrl: z
    .string()
    .trim()
    .url("La URL de Instagram no es valida")
    .or(z.literal(""))
    .optional(),
  tiktokUrl: z
    .string()
    .trim()
    .url("La URL de TikTok no es valida")
    .or(z.literal(""))
    .optional(),
  youtubeUrl: z
    .string()
    .trim()
    .url("La URL de YouTube no es valida")
    .or(z.literal(""))
    .optional(),
});

async function ensureAuthorized(request: NextRequest) {
  const session = await auth(request)
  return Boolean(session?.user?.id)
}

export async function GET(request: NextRequest) {
  if (!(await ensureAuthorized(request))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const settings = await prisma.storefrontSetting.findUnique({
    where: { id: "storefront" },
  });

  return NextResponse.json({
    success: true,
    data: {
      checkoutQrImageUrl: settings?.checkoutQrImageUrl ?? "",
      facebookUrl: settings?.facebookUrl ?? "",
      instagramUrl: settings?.instagramUrl ?? "",
      tiktokUrl: settings?.tiktokUrl ?? "",
      youtubeUrl: settings?.youtubeUrl ?? "",
    },
  })
}

export async function PATCH(request: NextRequest) {
  const access = await requirePermission(request, "settings", "edit");
  if (isPermissionError(access)) return access;
  if (!(await ensureAuthorized(request))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const contentType = request.headers.get("content-type") || ""

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData()
      const file = formData.get("qrImage")

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No se recibio ninguna imagen QR" }, { status: 400 })
      }

      if (!file.type.startsWith("image/")) {
        return NextResponse.json({ error: "El archivo debe ser una imagen" }, { status: 400 })
      }

      if (file.size <= 0) {
        return NextResponse.json({ error: "La imagen esta vacia" }, { status: 400 })
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      const previousSettings = await prisma.storefrontSetting.findUnique({
        where: { id: "storefront" },
      });

      if (previousSettings?.checkoutQrImageUrl) {
        try {
          const previousUrl = new URL(previousSettings.checkoutQrImageUrl)
          const previousPathname = previousUrl.pathname

          if (previousPathname.startsWith("/api/uploads/files/storefront/")) {
            const previousFilename = path.basename(previousPathname)
            const previousFilePath = path.join(process.cwd(), "public", "img", "storefront", previousFilename)
            await unlink(previousFilePath).catch(() => undefined)
          } else if (previousPathname.startsWith("/img/")) {
            const previousFilename = path.basename(previousPathname)
            const previousFilePath = path.join(process.cwd(), "public", "img", previousFilename)
            await unlink(previousFilePath).catch(() => undefined)
          }
        } catch {
          // Ignore malformed previous URL values.
        }
      }

      const webpBuffer = await sharp(buffer)
        .rotate()
        .webp({ quality: 92, effort: 5 })
        .toBuffer()
      const saved = await saveUploadBuffer({
        buffer: webpBuffer,
        bucket: "storefront",
        extension: "webp",
        prefix: "checkout-qr",
      })
      const publicUrl = `${saved.publicPath}?v=${Date.now()}`

      const settings = await prisma.storefrontSetting.upsert({
        where: { id: "storefront" },
        create: { id: "storefront", checkoutQrImageUrl: publicUrl },
        update: { checkoutQrImageUrl: publicUrl },
      })

      return NextResponse.json({
        success: true,
        message: "QR de storefront actualizado correctamente",
        data: {
          checkoutQrImageUrl: settings.checkoutQrImageUrl ?? "",
        },
      })
    }

    const payload = storefrontSettingsSchema.parse(await request.json())
    const updates = {
      ...(payload.checkoutQrImageUrl !== undefined
        ? { checkoutQrImageUrl: payload.checkoutQrImageUrl.trim() || null }
        : {}),
      ...(payload.facebookUrl !== undefined
        ? { facebookUrl: payload.facebookUrl.trim() || null }
        : {}),
      ...(payload.instagramUrl !== undefined
        ? { instagramUrl: payload.instagramUrl.trim() || null }
        : {}),
      ...(payload.tiktokUrl !== undefined
        ? { tiktokUrl: payload.tiktokUrl.trim() || null }
        : {}),
      ...(payload.youtubeUrl !== undefined
        ? { youtubeUrl: payload.youtubeUrl.trim() || null }
        : {}),
    };
    const settings = await prisma.storefrontSetting.upsert({
      where: { id: "storefront" },
      create: { id: "storefront", ...updates },
      update: updates,
    });

    return NextResponse.json({
      success: true,
      message: "Configuracion de storefront actualizada correctamente",
      data: {
        checkoutQrImageUrl: settings.checkoutQrImageUrl ?? "",
        facebookUrl: settings.facebookUrl ?? "",
        instagramUrl: settings.instagramUrl ?? "",
        tiktokUrl: settings.tiktokUrl ?? "",
        youtubeUrl: settings.youtubeUrl ?? "",
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Datos invalidos", details: error.errors }, { status: 400 })
    }

    return NextResponse.json({ error: "No se pudo guardar la configuracion" }, { status: 500 })
  }
}
