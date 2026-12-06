import { NextRequest, NextResponse } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { listQuotationsWithPrisma, createQuotationWithPrisma } from "@/modules/quotations/interface/api/quotations";

export async function GET(request: NextRequest) {
  try {
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(
      request,
      "quotations",
      "view",
    );
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const dateFilter = searchParams.get("dateFilter") || "";
    const branchId = searchParams.get("branchId") || "";

    const filters = {
      search: search || undefined,
      status: status || undefined,
      dateFilter: dateFilter || undefined,
      branchId: branchId || undefined,
    };

    const quotations = await listQuotationsWithPrisma(filters);

    return NextResponse.json(quotations);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch quotations" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "quotations", "create");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de cotización inválidos" }, { status: 400 });
    }

    const quotation = await createQuotationWithPrisma({
      ...(body as Record<string, unknown>),
      sellerUserId: permissionCheck.userId,
    });

    return NextResponse.json(quotation, { status: 201 });
  } catch (error) {
    // Handle domain errors
    if (error && typeof error === "object" && "code" in error) {
      const domainError = error as { code: string; message: string };
      if (domainError.code.startsWith("INVALID_")) {
        return NextResponse.json(
          { error: domainError.message },
          { status: 400 },
        );
      }
      if (domainError.code === "ALREADY_CONVERTED") {
        return NextResponse.json(
          { error: domainError.message },
          { status: 400 },
        );
      }
    }

    // Handle Prisma constraint errors
    if (error && typeof error === "object" && "code" in error) {
      const prismaError = error as { code: string; meta?: Record<string, unknown> };
      if (prismaError.code === "P2003") {
        return NextResponse.json(
          {
            error: "Foreign key constraint violated",
            details: prismaError.meta,
          },
          { status: 400 },
        );
      }
    }

    return NextResponse.json(
      {
        error: "Failed to create quotation",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
