import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  listAttendancesWithPrisma,
  createAttendanceWithPrisma
} from "@/modules/attendances/interface/api/attendances"
import {
  isAttendanceDomainError,

  AttendanceValidationError
} from "@/modules/attendances/domain/attendance"
import { getCurrentUserForAuthWithPrisma } from "@/modules/users/interface/api/users"
import { logger } from "@/lib/server/logger"










export async function GET(request: NextRequest) {
  try {

    const session = await auth(request);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }


    const currentUser = await getCurrentUserForAuthWithPrisma(session.user.id);

    if (!currentUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }


    const isAdmin = currentUser.isAdmin

    const { searchParams } = new URL(request.url)
    const params = {
      userId: searchParams.get("userId") || undefined,
      date: searchParams.get("date") || undefined,
      status: searchParams.get("status") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    }

    const attendances = await listAttendancesWithPrisma(params, currentUser.id, isAdmin)
    return NextResponse.json(attendances)
  } catch (error) {
    logger.error("Error fetching attendances:", error);
    return NextResponse.json(
      { error: "Failed to fetch attendances" },
      { status: 500 }
    )
  }
}





export async function POST(request: NextRequest) {
  try {

    const permissionCheck = await requirePermission(request, "attendance", "create");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const body = await request.json()

    try {
      const attendance = await createAttendanceWithPrisma(body)
      return NextResponse.json(attendance, { status: 201 })
    } catch (error) {
      if (error instanceof AttendanceValidationError) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      if (isAttendanceDomainError(error)) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      throw error
    }
  } catch (error) {
    logger.error("Error creating attendance:", error)


    if (error instanceof Error && error.message.includes("Foreign key constraint")) {
      return NextResponse.json(
        { error: "Invalid user ID or approver ID provided" },
        { status: 400 }
      )
    }


    if (error instanceof Error && error.message.includes("Ya existe un registro")) {
      return NextResponse.json(
        { error: error.message },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: "Failed to create attendance" },
      { status: 500 }
    )
  }
}
