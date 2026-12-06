import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { logger } from "@/lib/server/logger";
import { isAdministratorRoleName } from "@/modules/roles/domain/permissions";

/**
 * Verifica si un usuario tiene un permiso específico
 * @param userId - ID del usuario
 * @param module - Módulo/recurso (ej: "categories", "products")
 * @param action - Acción (ej: "view", "create", "edit", "delete")
 * @returns true si tiene permiso, false si no
 */
export async function checkPermission(
  userId: string,
  module: string,
  action: string,
): Promise<boolean> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          select: {
            name: true,
            status: true,
            permissions: true,
          },
        },
      },
    });

    if (!user || user.status !== "active" || user.role?.status === "inactive") {
      return false;
    }

    if (isAdministratorRoleName(user.role?.name)) return true;

    const permissions = user.role?.permissions || [];
    const requiredPermission = `${module}:${action}`;

    return permissions.includes(requiredPermission);
  } catch (error) {
    logger.error("Error checking permission:", error);
    return false;
  }
}

/**
 * Middleware para verificar autenticación y permisos en una API route
 */
export async function requirePermission(
  request: Request,
  module: string,
  action: string,
): Promise<{ userId: string; userRole?: string } | NextResponse> {
  const session = await auth(
    request instanceof NextRequest
      ? request
      : new NextRequest(request.url, { headers: request.headers }),
  );
  const userId = session?.user?.id ?? null;

  if (!userId) {
    return NextResponse.json(
      {
        error: "Sesión expirada o inválida",
        code: "SESSION_EXPIRED",
        message: "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
      },
      { status: 401 },
    );
  }

  const hasPermission = await checkPermission(userId, module, action);

  if (!hasPermission) {
    return NextResponse.json(
      {
        error: "No tienes permiso para realizar esta acción",
        required: `${module}:${action}`,
      },
      { status: 403 },
    );
  }

  return { userId, userRole: session?.user?.role };
}

export function isPermissionError(
  response: { userId: string } | NextResponse,
): response is NextResponse {
  return response instanceof NextResponse;
}
