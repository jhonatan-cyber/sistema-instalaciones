import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { type NextRequest, NextResponse } from "next/server"
import { toggleUserStatusWithPrisma } from "@/modules/users/interface/api/users"
import {
  isUserDomainError,
  isUserNotFoundError,
} from "@/modules/users/domain/user";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  const access = await requirePermission(request, "users", "edit");
  if (isPermissionError(access)) return access;

  try {
    const resolvedParams = params instanceof Promise ? await params : params
    const id = resolvedParams.id

    const body = await request.json()
    const updatedUser = await toggleUserStatusWithPrisma(id, body.status)

    return NextResponse.json({
      message: `Usuario ${body.status === "active" ? "activado" : "desactivado"} exitosamente`,
      user: updatedUser,
    })
  } catch (error) {
    if (isUserDomainError(error)) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }
    return NextResponse.json(
      {
        error: "Internal server error",
      },
      { status: 500 },
    )
  }
}
