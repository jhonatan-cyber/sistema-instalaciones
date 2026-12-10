import { prisma } from "@/lib/prisma"
import type {
  ListInstallerRepository,
  GetInstallerRepository,
  InstallerResponse,
  BranchInfo,
} from "../../application/ports/installer-repository"

function transformInstaller(installer: {
  id: string
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  address: string | null
  image: string | null
  status: string
  roleId: string | null
  role: { name: string } | null
  branchId: string | null
  branch: BranchInfo | null
  createdAt: Date
}): InstallerResponse {
  return {
    id: installer.id,
    ci: installer.ci,
    firstName: installer.firstName,
    lastName: installer.lastName,
    email: installer.email,
    phone: installer.phone,
    address: installer.address,
    image: installer.image,
    status: installer.status,
    roleId: installer.roleId,
    role: installer.role?.name || null,
    branchId: installer.branchId,
    branch: installer.branch
      ? {
          id: installer.branch.id,
          name: installer.branch.name,
          address: installer.branch.address,
          phone: installer.branch.phone,
          email: installer.branch.email,
          active: installer.branch.active,
        }
      : null,
    createdAt: installer.createdAt.toISOString(),
  }
}

export class PrismaListInstallerRepository implements ListInstallerRepository {
  async list(): Promise<InstallerResponse[]> {
    const installers = await prisma.user.findMany({
      where: {
        status: "active",
        role: {
          name: {
            contains: "instalador",
            mode: "insensitive",
          },
        },
      },
      include: {
        role: true,
        branch: true,
      },
      orderBy: {
        firstName: "asc",
      },
    })
    return installers.map(transformInstaller)
  }
}

export class PrismaGetInstallerRepository implements GetInstallerRepository {
  async getById(id: string): Promise<InstallerResponse | null> {
    const installer = await prisma.user.findFirst({
      where: {
        id,
        status: "active",
        role: {
          name: {
            contains: "instalador",
            mode: "insensitive",
          },
        },
      },
      include: {
        role: true,
        branch: true,
      },
    })
    if (!installer) return null
    return transformInstaller(installer)
  }
}