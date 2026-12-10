import { NextRequest, NextResponse } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { InstallationKitSchema } from "@/modules/installation-kits/application/validations/installation-kit";
import {  getInstallationKitWithPrisma,
  updateInstallationKitWithPrisma,
  deleteInstallationKitWithPrisma,
  canDeleteInstallationKitWithPrisma,
} from "@/modules/installation-kits/interface/api/installation-kits";
import {
  
  
  InstallationKitNotFoundError,
} from "@/modules/installation-kits/domain/installation-kit";
import { logger } from "@/lib/server/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(
      request,
      "installation_kits",
      "view",
    );
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const { id } = await params;
    const kit = await getInstallationKitWithPrisma(id);

    if (!kit) {
      return NextResponse.json(
        { error: "Kit de instalaciÃ³n no encontrado" },
        { status: 404 },
      );
    }

    return NextResponse.json(kit);
  } catch (error) {
    logger.error("Error fetching installation kit:", error);
    return NextResponse.json(
      { error: "Error al obtener el kit de instalaciÃ³n" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(
      request,
      "installation_kits",
      "edit",
    );
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const { id } = await params;
    const body = await request.json();
    const validatedData = InstallationKitSchema.parse(body);

    const kit = await updateInstallationKitWithPrisma(id, validatedData);

    return NextResponse.json(kit);
  } catch (error) {
    logger.error("Error updating installation kit:", error);
    if (error instanceof InstallationKitNotFoundError) {
      return NextResponse.json(
        { error: "Kit de instalaciÃ³n no encontrado" },
        { status: 404 },
      );
    }
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Datos invÃ¡lidos", details: error },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Error al actualizar el kit de instalaciÃ³n" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(
      request,
      "installation_kits",
      "delete",
    );
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const { id } = await params;

    // Check if the kit has associated installations
    const { canDelete, usageCount } = await canDeleteInstallationKitWithPrisma(id);
    if (!canDelete) {
      return NextResponse.json(
        {
          error: `No se puede eliminar el kit porque tiene ${usageCount} instalaciones asociadas`,
        },
        { status: 400 },
      );
    }

    await deleteInstallationKitWithPrisma(id);

    return NextResponse.json({ message: "Kit eliminado exitosamente" });
  } catch (error) {
    logger.error("Error deleting installation kit:", error);
    if (error instanceof InstallationKitNotFoundError) {
      return NextResponse.json(
        { error: "Kit de instalaciÃ³n no encontrado" },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { error: "Error al eliminar el kit de instalaciÃ³n" },
      { status: 500 },
    );
  }
}
