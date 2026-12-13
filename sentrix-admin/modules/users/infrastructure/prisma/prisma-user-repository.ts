import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import {
  UserInvalidPasswordError,
  UserNotFoundError,
  type UserInput,
  type UserProfileUpdateInput,
} from "../../domain/user";
import type {
  DeleteOwnAccountRepository,
  ListUserRepository,
  GetUserRepository,
  GetCurrentUserProfileRepository,
  GetUserByCiOrEmailRepository,
  GetUserProfileConflictRepository,
  CreateUserRepository,
  UpdateUserRepository,
  UpdateCurrentUserProfileRepository,
  DeleteUserRepository,
  UserResponse,
} from "../../application/ports/user-repository";

export { PrismaExportUserDataRepository } from "./prisma-user-data-export-repository";
export {
  PrismaGetUserPrivacySettingsRepository,
  PrismaGetUserSettingsRepository,
  PrismaResetUserSettingsRepository,
  PrismaUpdateUserPrivacySettingsRepository,
  PrismaUpdateUserSettingsRepository,
} from "./prisma-user-settings-repository";
export {
  PrismaChangeUserPasswordRepository,
  PrismaCountActiveAdminsRepository,
  PrismaGetCurrentUserAuthRepository,
  PrismaGetUserByIdBasicRepository,
  PrismaVerifyUserPasswordRepository,
} from "./prisma-user-security-repository";

function transformUser(user: unknown): UserResponse {
  const u = user as {
    id: string;
    ci: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    roleId: string | null;
    role: { id: string; name: string; description: string | null } | null;
    branch: { id: string; name: string } | null;
    address: string | null;
    image: string | null;
    status: string;
    branchId: string | null;
    createdAt: Date;
    payrollSettings: {
      salaryType: string;
      baseSalary: number;
      hourlyRate: number;
      transportAllowance: number;
      foodAllowance: number;
    } | null;
  };
  return {
    id: u.id,
    ci: u.ci,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    phone: u.phone,
    roleId: u.roleId,
    role: u.role?.name || null,
    roleDetails: u.role
      ? {
          id: u.role.id,
          name: u.role.name,
          description: u.role.description,
        }
      : null,
    branchId: u.branchId,
    branch: u.branch
      ? {
          id: u.branch.id,
          name: u.branch.name,
        }
      : null,
    address: u.address,
    image: u.image,
    status: u.status,
    createdAt: u.createdAt.toISOString(),
    payrollSettings: u.payrollSettings
      ? {
          salaryType: u.payrollSettings.salaryType,
          baseSalary: Number(u.payrollSettings.baseSalary),
          hourlyRate: Number(u.payrollSettings.hourlyRate),
          transportAllowance: Number(u.payrollSettings.transportAllowance),
          foodAllowance: Number(u.payrollSettings.foodAllowance),
        }
      : null,
  };
}

export class PrismaListUserRepository implements ListUserRepository {
  async list(search?: string): Promise<UserResponse[]> {
    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { ci: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }
    const users = await prisma.user.findMany({
      where,
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    return users.map(transformUser);
  }
}

export class PrismaGetUserRepository implements GetUserRepository {
  async getById(id: string): Promise<UserResponse | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    });
    if (!user) return null;
    return transformUser(user);
  }
}

export class PrismaGetUserByCiOrEmailRepository implements GetUserByCiOrEmailRepository {
  async getByCiOrEmail(
    ci: string,
    email: string,
  ): Promise<UserResponse | null> {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ ci }, { email }],
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    });
    if (!user) return null;
    return transformUser(user);
  }
}

export class PrismaGetCurrentUserProfileRepository implements GetCurrentUserProfileRepository {
  async getCurrentProfile(userId: string): Promise<UserResponse | null> {
    return new PrismaGetUserRepository().getById(userId);
  }
}

export class PrismaGetUserProfileConflictRepository implements GetUserProfileConflictRepository {
  async getByCiOrEmail(
    ci: string,
    email: string,
  ): Promise<UserResponse | null> {
    if (!ci && !email) {
      return null;
    }

    const conditions = [];
    if (ci) conditions.push({ ci });
    if (email) conditions.push({ email });

    const user = await prisma.user.findFirst({
      where: {
        OR: conditions,
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    });

    if (!user) return null;
    return transformUser(user);
  }
}

export class PrismaCreateUserRepository implements CreateUserRepository {
  async create(input: UserInput): Promise<UserResponse> {
    const hashedPassword = await bcrypt.hash(input.password || input.ci, 10);
    const user = await prisma.user.create({
      data: {
        ci: input.ci,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        password: hashedPassword,
        roleId: input.roleId ?? null,
        branchId: input.branchId ?? null,
        address: input.address ?? null,
        phone: input.phone ?? null,
        image: input.image ?? null,
        status: input.status || "active",
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    });
    return transformUser(user);
  }
}

export class PrismaUpdateUserRepository implements UpdateUserRepository {
  async update(id: string, input: Partial<UserInput>): Promise<UserResponse> {
    const existing = await prisma.user.findUnique({
      where: { id },
      select: { ci: true, roleId: true, status: true },
    });
    const updateData: Record<string, unknown> = { ...input };

    if (input.password === "") delete updateData.password;

    if (input.password) {
      updateData.password = await bcrypt.hash(input.password, 10);
    }

    if (updateData.roleId === "") delete updateData.roleId;
    if (updateData.branchId === "") delete updateData.branchId;

    const user = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: updateData,
        include: {
          role: true,
          branch: true,
          payrollSettings: true,
        },
      });

      const roleChanged =
        existing &&
        input.roleId !== undefined &&
        (input.roleId || null) !== existing.roleId;
      const statusChanged =
        existing &&
        input.status !== undefined &&
        input.status !== existing.status;

      if (roleChanged || statusChanged || updateData.password !== undefined) {
        await tx.userSession.updateMany({
          where: { userId: id, isActive: true },
          data: { isActive: false },
        });

        await tx.activityLog.create({
          data: {
            userId: id,
            action: "SESSIONS_REVOKED_SECURITY_CHANGE",
            description:
              "Sesiones revocadas por cambio de credenciales o permisos",
            metadata: {
              roleChanged,
              statusChanged,
              passwordChanged: updateData.password !== undefined,
              timestamp: new Date().toISOString(),
            },
          },
        });
      }

      return updatedUser;
    });

    return transformUser(user);
  }
}

export class PrismaUpdateCurrentUserProfileRepository implements UpdateCurrentUserProfileRepository {
  async updateCurrentProfile(
    userId: string,
    input: UserProfileUpdateInput,
  ): Promise<UserResponse> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ci: input.ci ?? undefined,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone ?? null,
        address: input.address ?? null,
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    });

    return transformUser(user);
  }
}

export class PrismaDeleteUserRepository implements DeleteUserRepository {
  async delete(id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.payrollSettings.deleteMany({ where: { userId: id } });
      await tx.attendance.deleteMany({ where: { userId: id } });
      await tx.activityLog.deleteMany({ where: { userId: id } });
      await tx.userSession.deleteMany({ where: { userId: id } });
      await tx.pushSubscription.deleteMany({ where: { userId: id } });
      await tx.notification.deleteMany({ where: { userId: id } });
      await tx.commission.deleteMany({ where: { userId: id } });
      await tx.expense.deleteMany({ where: { responsibleUserId: id } });
      await tx.cashAudit.deleteMany({ where: { userId: id } });
      await tx.sale.deleteMany({ where: { sellerUserId: id } });
      await tx.purchase.deleteMany({ where: { buyerUserId: id } });
      await tx.quotation.deleteMany({ where: { sellerUserId: id } });
      await tx.installationInstaller.deleteMany({ where: { installerId: id } });
      await tx.installation.deleteMany({
        where: {
          OR: [{ startedBy: id }, { completedBy: id }],
        },
      });
      await tx.attendance.deleteMany({ where: { approvedBy: id } });
      await tx.cashRecord.deleteMany({
        where: {
          OR: [{ userId: id }, { closedByUserId: id }],
        },
      });
      await tx.stockEntry.deleteMany({ where: { userId: id } });
      await tx.vehicleMovement.deleteMany({ where: { userId: id } });
      await tx.vehicleProduct.deleteMany({
        where: {
          OR: [{ createdBy: id }, { updatedBy: id }],
        },
      });
      await tx.withdrawal.deleteMany({ where: { userId: id } });
      await tx.payroll.deleteMany({ where: { userId: id } });

      await tx.user.delete({ where: { id } });
    });
  }
}

export class PrismaDeleteOwnAccountRepository implements DeleteOwnAccountRepository {
  async deleteOwnAccount(userId: string, password: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new UserInvalidPasswordError("Contrasena incorrecta");
    }

    if (user.role?.name === "administrador") {
      const adminCount = await prisma.user.count({
        where: {
          role: { name: "administrador" },
          status: "active",
          id: { not: userId },
        },
      });

      if (adminCount === 0) {
        throw new Error(
          "No puedes eliminar el ultimo administrador del sistema",
        );
      }
    }

    return new PrismaDeleteUserRepository().delete(userId);
  }
}
