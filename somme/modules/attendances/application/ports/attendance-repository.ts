import type { AttendanceInput, AttendanceListParams, AttendanceUpdateInput } from "../../domain/attendance"

export type { AttendanceInput, AttendanceListParams, AttendanceUpdateInput }

export interface AttendanceResponse {
  id: string
  userId: string
  userName: string
  userCi: string | null
  date: string
  checkIn: string | null
  checkOut: string | null
  hoursWorked: number
  status: string
  notes: string | null
  location: string | null
  approvedBy: string | null
  approvedAt: string | null
  approverName: string | null
  createdAt: string
  updatedAt: string
}

export interface ListAttendanceRepository {
  list(params: AttendanceListParams, currentUserId: string, isAdmin: boolean): Promise<AttendanceResponse[]>
}

export interface GetAttendanceRepository {
  getById(id: string): Promise<AttendanceResponse | null>
}

export interface CreateAttendanceRepository {
  create(input: AttendanceInput): Promise<AttendanceResponse>
}

export interface UpdateAttendanceRepository {
  update(id: string, input: AttendanceUpdateInput): Promise<AttendanceResponse>
}

export interface DeleteAttendanceRepository {
  delete(id: string): Promise<void>
}

export interface CheckExistingAttendanceRepository {
  checkExisting(userId: string, date: string): Promise<boolean>
}

export interface CheckInInput {
  userId: string
  location?: string | null
  date?: string
  occurredAt?: string
}

export interface CheckOutInput {
  userId: string
  date?: string
  occurredAt?: string
}

export interface AttendanceSummaryInput {
  startDate?: string
  endDate?: string
  userId?: string
}

export interface AttendanceSummaryResponse {
  period: {
    startDate: string
    endDate: string
  }
  summary: {
    totalRecords: number
    present: number
    absent: number
    late: number
    permissions: number
    sickLeave: number
    totalHours: number
  }
  byUser: Array<{
    userId: string
    userName: string
    totalDays: number
    presentDays: number
    absentDays: number
    lateDays: number
    permissionDays: number
    sickLeaveDays: number
    totalHours: number
  }>
}

export interface CheckInRepository {
  checkIn(input: CheckInInput): Promise<AttendanceResponse>
}

export interface CheckOutRepository {
  checkOut(input: CheckOutInput): Promise<AttendanceResponse>
}

export interface GetAttendanceSummaryRepository {
  getSummary(input: AttendanceSummaryInput): Promise<AttendanceSummaryResponse>
}