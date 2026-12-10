import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { isPermissionError } from "@/lib/api-permissions";
import { requireProductReadPermission } from "@/lib/server/product-access";
import { logger } from "@/lib/server/logger";
import { isAiDomainError } from "@/modules/ai/domain/ai";
import {
  suggestProductFeaturesWithAi,
  suggestProductImagesWithAi,
} from "@/modules/ai/interface/api/ai";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const access = await requireProductReadPermission(request);
    if (isPermissionError(access)) return access;

    const body = await request.json();
    if (body?.action === "description") {
      const { features } = await suggestProductFeaturesWithAi(body);
      return NextResponse.json({ description: features.join("\n") });
    }
    if (body?.action === "features") {
      return NextResponse.json(await suggestProductFeaturesWithAi(body));
    }
    if (body?.action === "images") {
      return NextResponse.json(await suggestProductImagesWithAi(body));
    }

    return NextResponse.json(
      { error: "Tipo de sugerencia inválido" },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Datos inválidos" },
        { status: 400 },
      );
    }
    if (isAiDomainError(error)) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      );
    }

    logger.error("Failed to generate mobile product content:", error);
    return NextResponse.json(
      { error: "No se pudo generar contenido para el producto" },
      { status: 500 },
    );
  }
}
