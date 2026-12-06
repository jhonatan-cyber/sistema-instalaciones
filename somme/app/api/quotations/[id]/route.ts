import { NextRequest, NextResponse } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { QuotationSchema } from "@/modules/quotations/application/validations/quotation";
import {
  getQuotationWithPrisma,
  deleteQuotationWithPrisma,
  updateQuotationStatusWithPrisma,
} from "@/modules/quotations/interface/api/quotation-detail";
import { updateQuotationWithPrisma } from "@/modules/quotations/interface/api/quotation-update";
import { isQuotationDomainError } from "@/modules/quotations/domain/quotation";
import type { UpdateQuotationInput } from "@/modules/quotations/domain/quotation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function resolveParams(context: RouteContext) {
  const params = await context.params;
  return params.id;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "view");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const id = await resolveParams(context);
    const quotation = await getQuotationWithPrisma(id);

    if (!quotation) {
      return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
    }

    return NextResponse.json(quotation);
  } catch (error) {
    return NextResponse.json({ error: "Error al obtener cotización" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const id = await resolveParams(context);
    const body = await request.json();

    const validated = QuotationSchema.parse(body);
    const quotation = await updateQuotationWithPrisma(id, validated as unknown as UpdateQuotationInput);

    return NextResponse.json(quotation);
  } catch (error) {
    if (isQuotationDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Datos inválidos", details: error }, { status: 400 });
    }

    return NextResponse.json({ error: "Error al actualizar cotización" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "delete");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const id = await resolveParams(context);
    const result = await deleteQuotationWithPrisma(id);

    return NextResponse.json(result);
  } catch (error) {
    if (isQuotationDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Error al eliminar cotización" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const id = await resolveParams(context);
    const body = await request.json();

    if (typeof body.status !== "string") {
      return NextResponse.json({ error: "El campo 'status' es requerido" }, { status: 400 });
    }

    const validStatuses = ["activa", "vencida", "convertida"];
    if (!validStatuses.includes(body.status)) {
      return NextResponse.json(
        { error: `El status debe ser uno de: ${validStatuses.join(", ")}` },
        { status: 400 },
      );
    }

    const quotation = await updateQuotationStatusWithPrisma(id, body.status);

    return NextResponse.json(quotation);
  } catch (error) {
    if (isQuotationDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ error: "Error al actualizar estado de la cotización" }, { status: 500 });
  }
}
