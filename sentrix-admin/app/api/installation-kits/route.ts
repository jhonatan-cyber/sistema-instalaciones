import { NextRequest, NextResponse } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { InstallationKitSchema } from "@/modules/installation-kits/application/validations/installation-kit";
import {  listInstallationKitsWithPrisma,
  createInstallationKitWithPrisma,
} from "@/modules/installation-kits/interface/api/installation-kits";
import { logger } from "@/lib/server/logger";

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(
      request,
      "installation_kits",
      "view",
    );
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const pageInput = parseInt(searchParams.get("page") || "1", 10);
    const limitInput = parseInt(searchParams.get("limit") || "10", 10);
    const page = isNaN(pageInput) ? 1 : Math.max(1, pageInput);
    const limit = isNaN(limitInput) ? 10 : Math.max(1, limitInput);

    const result = await listInstallationKitsWithPrisma({
      status: status || undefined,
      search: search || undefined,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error) {
    logger.error("Error fetching installation kits:", error);
    return NextResponse.json(
      {
        error: "Error al obtener los kits de instalaciÃ³n",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(
      request,
      "installation_kits",
      "create",
    );
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const body = await request.json();
    const validatedData = InstallationKitSchema.parse(body);

    const kit = await createInstallationKitWithPrisma(validatedData);

    return NextResponse.json(kit, { status: 201 });
  } catch (error) {
    logger.error("Error creating installation kit:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Datos invÃ¡lidos", details: error },
        { status: 400 },
      );
    }
    return NextResponse.json(
      {
        error: "Error al crear el kit de instalaciÃ³n",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
