import { prisma } from "@/lib/prisma"
import type { AttendanceInput, AttendanceListParams, AttendanceUpdateInput } from "../../domain/attendance"
import type {
  ListAttendanceRepository,
  GetAttendanceRepository,
  CreateAttendanceRepository,
  UpdateAttendanceRepository,
  DeleteAttendanceRepository,
  CheckExistingAttendanceRepository,
  AttendanceResponse,
  CheckInRepository,
  CheckOutRepository,
  CheckInInput,
  CheckOutInput,
  AttendanceSummaryInput,
  AttendanceSummaryResponse,
  GetAttendanceSummaryRepository,
} from "../../application/ports/attendance-repository"
import {
  AttendanceConflictError,
  AttendanceNotFoundError,
  AttendanceUserNotFoundError,
} from "../../domain/attendance"

function transformAttendance(attendance: {
  id: string
  userId: string
  date: Date
  checkIn: Date | null
  checkOut: Date | null
  hoursWorked: number
  status: string
  notes: string | null
  location: string | null
  approvedBy: string | null
  approvedAt: Date | null
  createdAt: Date
  updatedAt: Date
  user: {
    firstName: string
    lastName: string
    ci: string | null
  }
  approver: { firstName: string; lastName: string } | null
}): AttendanceResponse {
  return {
    id: attendance.id,
    userId: attendance.userId,
    userName: `${attendance.user.firstName} ${attendance.user.lastName}`,
    userCi: attendance.user.ci,
    date: attendance.date.toISOString().split("T")[0],
    checkIn: attendance.checkIn?.toISOString() || null,
    checkOut: attendance.checkOut?.toISOString() || null,
    hoursWorked: attendance.hoursWorked,
    status: attendance.status,
    notes: attendance.notes,
    location: attendance.location,
    approvedBy: attendance.approvedBy,
    approvedAt: attendance.approvedAt?.toISOString() || null,
    approverName: attendance.approver
      ? `${attendance.approver.firstName} ${attendance.approver.lastName}`
      : null,
    createdAt: attendance.createdAt.toISOString(),
    updatedAt: attendance.updatedAt.toISOString(),
  }
}

function getAttendanceDay(date?: string, occurredAt?: string) {
  const eventTime = occurredAt ? new Date(occurredAt) : new Date()
  const localParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(eventTime)
    .reduce((parts, part) => {
      if (part.type !== "literal") parts[part.type] = part.value
      return parts
    }, {} as Record<string, string>)
  const dateKey = date || `${localParts.year}-${localParts.month}-${localParts.day}`
  const [year, month, day] = dateKey.split("-").map(Number)
  return {
    eventTime,
    date: new Date(year, month - 1, day, 0, 0, 0, 0),
    startOfDay: new Date(year, month - 1, day, 0, 0, 0, 0),
    endOfDay: new Date(year, month - 1, day, 23, 59, 59, 999),
  }
}

function buildWhereClause(params: AttendanceListParams, currentUserId: string, isAdmin: boolean): Record<string, unknown> {
  const where: Record<string, unknown> = {}

  // If not admin, only show own attendances
  if (!isAdmin) {
    where.userId = currentUserId
  } else if (params.userId) {
    where.userId = params.userId
  }

  // Date filter
  if (params.date) {
    const [year, month, day] = params.date.split("-").map(Number)
    const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0)
    const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999)
    where.date = {
      gte: startOfDay,
      lte: endOfDay,
    }
  }

  // Date range filter
  if (params.startDate && params.endDate) {
    const [sy, sm, sd] = params.startDate.split("-").map(Number)
    const [ey, em, ed] = params.endDate.split("-").map(Number)
    where.date = {
      gte: new Date(sy, sm - 1, sd, 0, 0, 0, 0),
      lte: new Date(ey, em - 1, ed, 23, 59, 59, 999),
    }
  }

  // Status filter
  if (params.status) {
    where.status = params.status
  }

  return where
}

export class PrismaListAttendanceRepository implements ListAttendanceRepository {
  async list(
    params: AttendanceListParams,
    currentUserId: string,
    isAdmin: boolean
  ): Promise<AttendanceResponse[]> {
    const where = buildWhereClause(params, currentUserId, isAdmin)

    const attendances = await prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { date: "desc" },
    })

    return attendances.map(transformAttendance)
  }
}

export class PrismaGetAttendanceRepository implements GetAttendanceRepository {
  async getById(id: string): Promise<AttendanceResponse | null> {
    const attendance = await prisma.attendance.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!attendance) return null
    return transformAttendance(attendance)
  }
}

export class PrismaCreateAttendanceRepository implements CreateAttendanceRepository {
  async create(input: AttendanceInput): Promise<AttendanceResponse> {
    // Calculate hours worked if checkIn and checkOut provided
    let hoursWorked = 0
    if (input.checkIn && input.checkOut) {
      const checkInTime = new Date(input.checkIn).getTime()
      const checkOutTime = new Date(input.checkOut).getTime()
      let totalHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)
      if (totalHours > 4) {
        totalHours -= 1.5 // Subtract lunch break
      }
      hoursWorked = Math.max(0, totalHours)
    }

    const attendanceDate = input.date ? new Date(input.date) : new Date()

    // Verify approver exists if provided
    let approvedBy = input.approvedBy
    if (approvedBy) {
      const approver = await prisma.user.findUnique({
        where: { id: approvedBy },
      })
      if (!approver) {
        approvedBy = null
      }
    }

    const attendance = await prisma.attendance.create({
      data: {
        userId: input.userId,
        date: attendanceDate,
        checkIn: input.checkIn ? new Date(input.checkIn) : null,
        checkOut: input.checkOut ? new Date(input.checkOut) : null,
        hoursWorked,
        status: input.status || "present",
        notes: input.notes ?? null,
        location: input.location ?? null,
        approvedBy,
        approvedAt: approvedBy ? new Date() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return transformAttendance(attendance)
  }
}

export class PrismaUpdateAttendanceRepository implements UpdateAttendanceRepository {
  async update(id: string, input: AttendanceUpdateInput): Promise<AttendanceResponse> {
    // Get existing attendance to calculate hours worked
    const existing = await prisma.attendance.findUnique({
      where: { id },
    })

    if (!existing) {
      throw new Error("Attendance not found")
    }

    let hoursWorked = existing.hoursWorked
    const newCheckIn = input.checkIn ? new Date(input.checkIn) : existing.checkIn
    const newCheckOut = input.checkOut ? new Date(input.checkOut) : existing.checkOut

    if (newCheckIn && newCheckOut) {
      const checkInTime = newCheckIn.getTime()
      const checkOutTime = newCheckOut.getTime()
      let totalHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)
      if (totalHours > 4) {
        totalHours -= 1.5
      }
      hoursWorked = Math.max(0, totalHours)
    }

    // Handle approvedBy
    let approvedBy = input.approvedBy
    let approvedAt = existing.approvedAt
    if (input.approvedBy !== undefined) {
      if (input.approvedBy) {
        const approver = await prisma.user.findUnique({
          where: { id: input.approvedBy },
        })
        if (approver) {
          approvedBy = input.approvedBy
          approvedAt = new Date()
        } else {
          approvedBy = null
          approvedAt = null
        }
      } else {
        approvedBy = null
        approvedAt = null
      }
    }

    const updated = await prisma.attendance.update({
      where: { id },
      data: {
        checkOut: input.checkOut ? new Date(input.checkOut) : undefined,
        hoursWorked,
        status: input.status || undefined,
        notes: input.notes !== undefined ? input.notes : undefined,
        location: input.location !== undefined ? input.location : undefined,
        approvedBy,
        approvedAt,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return transformAttendance(updated)
  }
}

export class PrismaDeleteAttendanceRepository implements DeleteAttendanceRepository {
  async delete(id: string): Promise<void> {
    await prisma.attendance.delete({
      where: { id },
    })
  }
}

export class PrismaCheckExistingAttendanceRepository implements CheckExistingAttendanceRepository {
  async checkExisting(userId: string, date: string): Promise<boolean> {
    const attendanceDate = new Date(date)
    const startOfDay = new Date(
      attendanceDate.getFullYear(),
      attendanceDate.getMonth(),
      attendanceDate.getDate(),
      0,
      0,
      0,
      0
    )
    const endOfDay = new Date(
      attendanceDate.getFullYear(),
      attendanceDate.getMonth(),
      attendanceDate.getDate(),
      23,
      59,
      59,
      999
    )

    const existing = await prisma.attendance.findFirst({
      where: {
        userId,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    })

    return !!existing
  }
}

export class PrismaCheckInAttendanceRepository implements CheckInRepository {
  async checkIn(input: CheckInInput): Promise<AttendanceResponse> {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: {
        id: true,
      },
    })

    if (!user) {
      throw new AttendanceUserNotFoundError()
    }

    const attendanceDay = getAttendanceDay(input.date, input.occurredAt)

    const existing = await prisma.attendance.findFirst({
      where: {
        userId: input.userId,
        date: {
          gte: attendanceDay.startOfDay,
          lte: attendanceDay.endOfDay,
        },
      },
    })

    const checkInTime = attendanceDay.eventTime
    let attendance

    if (existing) {
      if (existing.checkIn) {
        throw new AttendanceConflictError("Ya se registró el check-in para hoy")
      }

      attendance = await prisma.attendance.update({
        where: { id: existing.id },
        data: {
          checkIn: checkInTime,
          location: input.location || existing.location,
          status: existing.status === "absent" ? "present" : existing.status,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              ci: true,
            },
          },
          approver: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      })
    } else {
      attendance = await prisma.attendance.create({
        data: {
          userId: input.userId,
          date: attendanceDay.date,
          checkIn: checkInTime,
          status: "present",
          location: input.location || null,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              ci: true,
            },
          },
          approver: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      })
    }

    return transformAttendance(attendance)
  }
}

export class PrismaCheckOutAttendanceRepository implements CheckOutRepository {
  async checkOut(input: CheckOutInput): Promise<AttendanceResponse> {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true },
    })

    if (!user) {
      throw new AttendanceUserNotFoundError()
    }

    const attendanceDay = getAttendanceDay(input.date, input.occurredAt)

    const attendance = await prisma.attendance.findFirst({
      where: {
        userId: input.userId,
        date: {
          gte: attendanceDay.startOfDay,
          lte: attendanceDay.endOfDay,
        },
      },
    })

    if (!attendance) {
      throw new AttendanceNotFoundError()
    }

    if (attendance.checkOut) {
      throw new AttendanceConflictError("Ya se registró el check-out para hoy")
    }

    if (!attendance.checkIn) {
      throw new AttendanceConflictError("Debe registrar check-in antes del check-out")
    }

    const checkOutTime = attendanceDay.eventTime
    if (checkOutTime < attendance.checkIn) {
      throw new AttendanceConflictError("El check-out no puede ser anterior al check-in")
    }
    const hoursWorked =
      (checkOutTime.getTime() - attendance.checkIn.getTime()) / (1000 * 60 * 60)

    const userSettings = await prisma.payrollSettings.findUnique({
      where: { userId: input.userId },
      select: { standardHoursPerDay: true },
    })

    let status = attendance.status
    if (
      userSettings &&
      hoursWorked < userSettings.standardHoursPerDay &&
      status === "present"
    ) {
      status = "late"
    }

    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        checkOut: checkOutTime,
        hoursWorked,
        status,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            ci: true,
          },
        },
        approver: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return transformAttendance(updatedAttendance)
  }
}

export class PrismaAttendanceSummaryRepository implements GetAttendanceSummaryRepository {
  async getSummary(input: AttendanceSummaryInput): Promise<AttendanceSummaryResponse> {
    const where: Record<string, unknown> = {}

    if (input.startDate && input.endDate) {
      const [sy, sm, sd] = input.startDate.split("-").map(Number)
      const [ey, em, ed] = input.endDate.split("-").map(Number)
      where.date = {
        gte: new Date(sy, sm - 1, sd, 0, 0, 0, 0),
        lte: new Date(ey, em - 1, ed, 23, 59, 59, 999),
      }
    } else {
      const end = new Date()
      const start = new Date()
      start.setMonth(start.getMonth() - 1)
      where.date = {
        gte: start,
        lte: end,
      }
    }

    if (input.userId) {
      where.userId = input.userId
    }

    const attendances = await prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    const totalRecords = attendances.length
    const present = attendances.filter(
      (attendance) => attendance.status === "present" || attendance.status === "late",
    ).length
    const absent = attendances.filter((attendance) => attendance.status === "absent").length
    const late = attendances.filter((attendance) => attendance.status === "late").length
    const permissions = attendances.filter(
      (attendance) => attendance.status === "permission",
    ).length
    const sickLeave = attendances.filter(
      (attendance) => attendance.status === "sick_leave",
    ).length
    const totalHours = attendances.reduce(
      (sum, attendance) => sum + attendance.hoursWorked,
      0,
    )

    const userSummary = new Map<
      string,
      AttendanceSummaryResponse["byUser"][number]
    >()

    attendances.forEach((attendance) => {
      const entry =
        userSummary.get(attendance.userId) ??
        {
          userId: attendance.userId,
          userName: `${attendance.user.firstName} ${attendance.user.lastName}`,
          totalDays: 0,
          presentDays: 0,
          absentDays: 0,
          lateDays: 0,
          permissionDays: 0,
          sickLeaveDays: 0,
          totalHours: 0,
        }

      entry.totalDays += 1
      entry.totalHours += attendance.hoursWorked

      switch (attendance.status) {
        case "present":
          entry.presentDays += 1
          break
        case "late":
          entry.lateDays += 1
          entry.presentDays += 1
          break
        case "absent":
          entry.absentDays += 1
          break
        case "permission":
          entry.permissionDays += 1
          break
        case "sick_leave":
          entry.sickLeaveDays += 1
          break
      }

      userSummary.set(attendance.userId, entry)
    })

    return {
      period: {
        startDate:
          input.startDate ||
          (() => {
            const d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
          })(),
        endDate: input.endDate || (() => {
          const d = new Date()
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
        })(),
      },
      summary: {
        totalRecords,
        present,
        absent,
        late,
        permissions,
        sickLeave,
        totalHours: Math.round(totalHours * 100) / 100,
      },
      byUser: Array.from(userSummary.values()),
    }
  }
}
