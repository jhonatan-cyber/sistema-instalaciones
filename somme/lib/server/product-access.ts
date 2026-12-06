import { NextRequest } from "next/server";
import { requirePermission, isPermissionError } from "@/lib/api-permissions";

export async function requireProductReadPermission(request: NextRequest) {
  for (const resource of ["inventory", "products", "sales"]) {
    const access = await requirePermission(request, resource, "view");
    if (!isPermissionError(access))
      return {
        ...access,
        restrictToAssignedBranch: resource === "sales",
        canViewCost: ["admin", "administrador"].includes(
          access.userRole?.toLowerCase() ?? "",
        ),
      };
    if (access.status === 401 || resource === "sales") return access;
  }
  throw new Error("Product permission check failed");
}
