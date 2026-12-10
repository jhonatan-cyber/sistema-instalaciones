import { NextRequest, NextResponse } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import {
  toggleInstallationKitStatusWithPrisma,
  getInstallationKitWithPrisma,
} from "@/modules/installation-kits/interface/api/installation-kits";
import { InstallationKitNotFoundError } from "@/modules/installation-kits/domain/installation-kit";
import { logger } from "@/lib/server/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const permissionCheck = await requirePermission(request, "installation_kits", "edit");
    if (isPermissionError(permissionCheck)) return permissionCheck;

    const { id } = await params;

    // Verify the kit exists
    const kit = await getInstallationKitWithPrisma(id);
    if (!kit) {
      return NextResponse.json(
        { error: "Kit de instalaciÃ³n no encontrado" },
        { status: 404 }
      );
    }

    // Toggle the status
    const updatedKit = await toggleInstallationKitStatusWithPrisma(id);

    return NextResponse.json(updatedKit);
  } catch (error) {
    logger.error("Error toggling installation kit status:", error);
    if (error instanceof InstallationKitNotFoundError) {
      return NextResponse.json(
        { error: "Kit de instalaciÃ³n no encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Error al cambiar el estado del kit de instalaciÃ³n" },
      { status: 500 }
    );
  }
}
