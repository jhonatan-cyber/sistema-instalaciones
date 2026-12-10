import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { prisma } from "@/lib/prisma";
import { getCustomerPriceMultiplier } from "@/lib/server/product-pricing";
import { notifyStorefrontSync } from "@/modules/storefront-products/infrastructure/services/StorefrontSyncService";

export const dynamic = "force-dynamic";
const pricingSchema = z.object({
  customerPriceMultiplier: z
    .number()
    .finite()
    .positive()
    .max(9999.9999)
    .refine(
      (value) => Math.abs(value * 10000 - Math.round(value * 10000)) < 0.000001,
      "Usa como máximo cuatro decimales",
    ),
});

export async function GET(request: NextRequest) {
  if (!(await auth(request))?.user?.id)
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    return NextResponse.json({
      data: { customerPriceMultiplier: await getCustomerPriceMultiplier() },
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo cargar la configuración de precios" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const permission = await requirePermission(request, "settings", "edit");
  if (isPermissionError(permission)) return permission;
  try {
    const data = pricingSchema.parse(await request.json());
    const settings = await prisma.productPricingSetting.upsert({
      where: { id: "global" },
      create: { id: "global", ...data },
      update: data,
    });
    notifyStorefrontSync("products", { action: "updated" });
    return NextResponse.json({
      data: {
        customerPriceMultiplier: Number(settings.customerPriceMultiplier),
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return NextResponse.json(
        {
          error: "Ingresa un multiplicador positivo con hasta cuatro decimales",
        },
        { status: 400 },
      );
    return NextResponse.json(
      { error: "No se pudo guardar la configuración de precios" },
      { status: 500 },
    );
  }
}
