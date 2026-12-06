import type { InstallerResponse } from "../../application/ports/installer-repository"
import {
  ListInstallersUseCase,
  GetInstallerUseCase,
} from "../../application/use-cases/installer-use-cases"
import {
  PrismaListInstallerRepository,
  PrismaGetInstallerRepository,
} from "../../infrastructure/prisma/prisma-installer-repository"

const listUseCase = new ListInstallersUseCase(new PrismaListInstallerRepository())
const getUseCase = new GetInstallerUseCase(new PrismaGetInstallerRepository())

export async function listInstallersWithPrisma(): Promise<InstallerResponse[]> {
  return listUseCase.execute()
}

export async function getInstallerWithPrisma(id: string): Promise<InstallerResponse | null> {
  return getUseCase.execute(id)
}