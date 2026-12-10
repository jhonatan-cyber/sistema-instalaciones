import { NextRequest, NextResponse } from "next/server";

import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { getProductHistoryWithPrisma } from "@/modules/products/interface/api/products";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "inventory", "view");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const { id } = await context.params;
    const history = await getProductHistoryWithPrisma(id);

    if (!history) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ data: history });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch product history",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
