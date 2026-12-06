import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const settings = await prisma.storefrontSetting.findUnique({ where: { id: "storefront" } })

    return NextResponse.json({
      data: {
        checkoutQrImageUrl: settings?.checkoutQrImageUrl ?? null,
        facebookUrl: settings?.facebookUrl ?? null,
        instagramUrl: settings?.instagramUrl ?? null,
        tiktokUrl: settings?.tiktokUrl ?? null,
        youtubeUrl: settings?.youtubeUrl ?? null,
      },
    })
  } catch {
    return NextResponse.json({ error: "No se pudo cargar la configuracion del storefront." }, { status: 500 })
  }
}
