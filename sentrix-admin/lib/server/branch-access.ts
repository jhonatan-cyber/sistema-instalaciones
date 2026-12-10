import { prisma } from "@/lib/prisma";

export class BranchAccessError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
  }
}

export async function getBranchScope(access: {
  userId: string;
  userRole?: string;
}) {
  if (["admin", "administrador"].includes(access.userRole?.toLowerCase() ?? ""))
    return { isAdmin: true, branchId: null };
  const user = await prisma.user.findUnique({
    where: { id: access.userId },
    select: { branchId: true, role: { select: { name: true } } },
  });
  const isAdmin = ["admin", "administrador"].includes(
    user?.role?.name?.toLowerCase() ?? "",
  );
  if (!isAdmin && !user?.branchId)
    throw new BranchAccessError("No tienes una sucursal asignada", 403);
  return { isAdmin, branchId: user?.branchId ?? null };
}

export async function requireResourceBranchAccess(
  access: { userId: string; userRole?: string },
  resource: "sale" | "purchase",
  id: string,
) {
  const scope = await getBranchScope(access);
  if (scope.isAdmin) return;
  const record =
    resource === "sale"
      ? await prisma.sale.findUnique({
          where: { id },
          select: { branchId: true },
        })
      : await prisma.purchase.findUnique({
          where: { id },
          select: { branchId: true },
        });
  if (!record) throw new BranchAccessError("Registro no encontrado", 404);
  if (record.branchId !== scope.branchId)
    throw new BranchAccessError(
      "No tienes acceso a la sucursal de este registro",
      403,
    );
}
