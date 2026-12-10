import { NextResponse } from "next/server"
import { getProdHealthWithPrisma } from "@/modules/system-ops/interface/api/system-ops"
import { requirePermission, isPermissionError } from "@/lib/api-permissions";

export async function GET(request: Request) {
  const access = await requirePermission(request, "settings", "view");
  if (isPermissionError(access)) return access;
  const result = await getProdHealthWithPrisma()
  return NextResponse.json(result, { status: 200 })
}
