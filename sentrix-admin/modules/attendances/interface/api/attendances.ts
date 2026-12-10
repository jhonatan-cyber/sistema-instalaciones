import type {
  AttendanceResponse,
  AttendanceListParams,


} from "../../application/ports/attendance-repository"
import {
  ListAttendancesUseCase,
  GetAttendanceUseCase,
  CreateAttendanceUseCase,
  UpdateAttendanceUseCase,
  DeleteAttendanceUseCase,
  CheckInAttendanceUseCase,
  CheckOutAttendanceUseCase,
  GetAttendanceSummaryUseCase,
} from "../../application/use-cases/attendance-use-cases"
import {
  PrismaListAttendanceRepository,
  PrismaGetAttendanceRepository,
  PrismaCreateAttendanceRepository,
  PrismaUpdateAttendanceRepository,
  PrismaDeleteAttendanceRepository,
  PrismaCheckExistingAttendanceRepository,
  PrismaCheckInAttendanceRepository,
  PrismaCheckOutAttendanceRepository,
  PrismaAttendanceSummaryRepository,
} from "../../infrastructure/prisma/prisma-attendance-repository"
import type {
  AttendanceSummaryInput,
  AttendanceSummaryResponse,
} from "../../application/ports/attendance-repository"


const listRepository = new PrismaListAttendanceRepository()
const getRepository = new PrismaGetAttendanceRepository()
const createRepository = new PrismaCreateAttendanceRepository()
const updateRepository = new PrismaUpdateAttendanceRepository()
const deleteRepository = new PrismaDeleteAttendanceRepository()
const checkExistingRepository = new PrismaCheckExistingAttendanceRepository()
const checkInRepository = new PrismaCheckInAttendanceRepository()
const checkOutRepository = new PrismaCheckOutAttendanceRepository()
const summaryRepository = new PrismaAttendanceSummaryRepository()


const listUseCase = new ListAttendancesUseCase(listRepository)
const getUseCase = new GetAttendanceUseCase(getRepository)
const createUseCase = new CreateAttendanceUseCase(createRepository, checkExistingRepository)
const updateUseCase = new UpdateAttendanceUseCase(updateRepository)
const deleteUseCase = new DeleteAttendanceUseCase(deleteRepository)
const checkInUseCase = new CheckInAttendanceUseCase(checkInRepository)
const checkOutUseCase = new CheckOutAttendanceUseCase(checkOutRepository)
const summaryUseCase = new GetAttendanceSummaryUseCase(summaryRepository)






export async function listAttendancesWithPrisma(
  params: AttendanceListParams,
  currentUserId: string,
  isAdmin: boolean
): Promise<AttendanceResponse[]> {
  return listUseCase.execute(params, currentUserId, isAdmin)
}




export async function getAttendanceWithPrisma(id: string): Promise<AttendanceResponse | null> {
  return getUseCase.execute(id)
}




export async function createAttendanceWithPrisma(input: unknown): Promise<AttendanceResponse> {
  return createUseCase.execute(input)
}




export async function updateAttendanceWithPrisma(
  id: string,
  input: unknown
): Promise<AttendanceResponse> {
  return updateUseCase.execute(id, input)
}




export async function deleteAttendanceWithPrisma(id: string): Promise<void> {
  return deleteUseCase.execute(id)
}

export async function checkInAttendanceWithPrisma(input: unknown): Promise<AttendanceResponse> {
  return checkInUseCase.execute(input)
}

export async function checkOutAttendanceWithPrisma(input: unknown): Promise<AttendanceResponse> {
  return checkOutUseCase.execute(input)
}

export async function getAttendanceSummaryWithPrisma(
  input: AttendanceSummaryInput,
): Promise<AttendanceSummaryResponse> {
  return summaryUseCase.execute(input)
}
