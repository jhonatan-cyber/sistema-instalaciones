import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format-utils"
import {
  DEFAULT_USER_SETTINGS,
  UserInvalidPasswordError,
  UserNotFoundError,
  type UserDataExport,
  type UserInput,
  type UserProfileUpdateInput,
  type UserPrivacySettings,
  type UserSettings,
  type UserSettingsUpdate,
} from "../../domain/user"
import type {
  ChangeUserPasswordRepository,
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
  ExportUserDataRepository,
  GetUserPrivacySettingsRepository,
  GetUserSettingsRepository,
  ResetUserSettingsRepository,
  UpdateUserPrivacySettingsRepository,
  UpdateUserSettingsRepository,
  UserResponse,
  GetUserByIdBasicRepository,
  GetCurrentUserAuthRepository,
  VerifyUserPasswordRepository,
  CountActiveAdminsRepository,
} from "../../application/ports/user-repository"

function transformUser(user: unknown): UserResponse {
  // ponytail: cast único — Prisma retorna Decimal en payrollSettings, el shape manual es number
  const u = user as {
  id: string
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  roleId: string | null
  role: { id: string; name: string; description: string | null } | null
  branch: { id: string; name: string } | null
  address: string | null
  image: string | null
  status: string
  branchId: string | null
  createdAt: Date
  payrollSettings: {
    salaryType: string
    baseSalary: number
    hourlyRate: number
    transportAllowance: number
    foodAllowance: number
  } | null
  }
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
  }
}

function parseStoredSettings<T>(value: unknown): Partial<T> {
  if (!value) return {}

  if (typeof value === "object") {
    return value as Partial<T>
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Partial<T>
    } catch {
      return {}
    }
  }

  return {}
}

function mergeUserSettings(
  privacySettings: Partial<UserSettings["privacy"]> = {},
  languageSettings: Partial<UserSettings["languageRegion"]> = {},
): UserSettings {
  return {
    ...DEFAULT_USER_SETTINGS,
    appearance: {
      ...DEFAULT_USER_SETTINGS.appearance,
      ...(privacySettings as Partial<UserSettings["appearance"]>),
    },
    notifications: {
      ...DEFAULT_USER_SETTINGS.notifications,
      ...(privacySettings as Partial<UserSettings["notifications"]>),
    },
    languageRegion: {
      ...DEFAULT_USER_SETTINGS.languageRegion,
      ...languageSettings,
    },
    privacy: { ...DEFAULT_USER_SETTINGS.privacy, ...privacySettings },
  };
}

export class PrismaListUserRepository implements ListUserRepository {
  async list(search?: string): Promise<UserResponse[]> {
    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { ci: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ]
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
    })
    return users.map(transformUser)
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
    })
    if (!user) return null
    return transformUser(user)
  }
}

export class PrismaGetUserByCiOrEmailRepository implements GetUserByCiOrEmailRepository {
  async getByCiOrEmail(ci: string, email: string): Promise<UserResponse | null> {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ ci }, { email }],
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    })
    if (!user) return null
    return transformUser(user)
  }
}

export class PrismaGetCurrentUserProfileRepository
  implements GetCurrentUserProfileRepository
{
  async getCurrentProfile(userId: string): Promise<UserResponse | null> {
    return new PrismaGetUserRepository().getById(userId)
  }
}

export class PrismaGetUserProfileConflictRepository
  implements GetUserProfileConflictRepository
{
  async getByCiOrEmail(ci: string, email: string): Promise<UserResponse | null> {
    if (!ci && !email) {
      return null
    }

    const conditions = []
    if (ci) conditions.push({ ci })
    if (email) conditions.push({ email })

    const user = await prisma.user.findFirst({
      where: {
        OR: conditions,
      },
      include: {
        role: true,
        branch: true,
        payrollSettings: true,
      },
    })

    if (!user) return null
    return transformUser(user)
  }
}

export class PrismaCreateUserRepository implements CreateUserRepository {
  async create(input: UserInput): Promise<UserResponse> {
    // Hash password using CI (as per original route behavior)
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
    })
    return transformUser(user)
  }
}

export class PrismaUpdateUserRepository implements UpdateUserRepository {
  async update(id: string, input: Partial<UserInput>): Promise<UserResponse> {
    const existing = await prisma.user.findUnique({
      where: { id },
      select: { ci: true, roleId: true, status: true },
    })
    const updateData: Record<string, unknown> = { ...input }
    // Editing identity documents must never change authentication credentials.
    if (input.password === "") delete updateData.password;
    // If password is explicitly provided, hash it
    if (input.password) {
      updateData.password = await bcrypt.hash(input.password, 10)
    }
    // Ensure null for empty strings
    if (updateData.roleId === "") delete updateData.roleId
    if (updateData.branchId === "") delete updateData.branchId

    const user = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data: updateData,
        include: {
          role: true,
          branch: true,
          payrollSettings: true,
        },
      })

      const roleChanged =
        existing &&
        input.roleId !== undefined &&
        (input.roleId || null) !== existing.roleId
      const statusChanged =
        existing &&
        input.status !== undefined &&
        input.status !== existing.status

      if (roleChanged || statusChanged || updateData.password !== undefined) {
        await tx.userSession.updateMany({
          where: { userId: id, isActive: true },
          data: { isActive: false },
        })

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

      return updatedUser
    });

    return transformUser(user)
  }
}

export class PrismaUpdateCurrentUserProfileRepository
  implements UpdateCurrentUserProfileRepository
{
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
    })

    return transformUser(user)
  }
}

export class PrismaDeleteUserRepository implements DeleteUserRepository {
  async delete(id: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      // Delete associated records
      await tx.payrollSettings.deleteMany({ where: { userId: id } })
      await tx.attendance.deleteMany({ where: { userId: id } })
      await tx.activityLog.deleteMany({ where: { userId: id } })
      await tx.userSession.deleteMany({ where: { userId: id } })
      await tx.pushSubscription.deleteMany({ where: { userId: id } })
      await tx.notification.deleteMany({ where: { userId: id } })
      await tx.commission.deleteMany({ where: { userId: id } })
      await tx.expense.deleteMany({ where: { responsibleUserId: id } })
      await tx.cashAudit.deleteMany({ where: { userId: id } })
      await tx.sale.deleteMany({ where: { sellerUserId: id } })
      await tx.purchase.deleteMany({ where: { buyerUserId: id } })
      await tx.quotation.deleteMany({ where: { sellerUserId: id } })
      await tx.installationInstaller.deleteMany({ where: { installerId: id } })
      await tx.installation.deleteMany({
        where: {
          OR: [{ startedBy: id }, { completedBy: id }],
        },
      })
      await tx.attendance.deleteMany({ where: { approvedBy: id } })
      await tx.cashRecord.deleteMany({
        where: {
          OR: [{ userId: id }, { closedByUserId: id }],
        },
      })
      await tx.stockEntry.deleteMany({ where: { userId: id } })
      await tx.vehicleMovement.deleteMany({ where: { userId: id } })
      await tx.vehicleProduct.deleteMany({
        where: {
          OR: [{ createdBy: id }, { updatedBy: id }],
        },
      })
      await tx.withdrawal.deleteMany({ where: { userId: id } })
      await tx.payroll.deleteMany({ where: { userId: id } })
      // Finally delete the user
      await tx.user.delete({ where: { id } })
    })
  }
}

export class PrismaDeleteOwnAccountRepository implements DeleteOwnAccountRepository {
  async deleteOwnAccount(userId: string, password: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    })

    if (!user) {
      throw new UserNotFoundError()
    }

    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      throw new UserInvalidPasswordError("Contrasena incorrecta")
    }

    if (user.role?.name === "administrador") {
      const adminCount = await prisma.user.count({
        where: {
          role: { name: "administrador" },
          status: "active",
          id: { not: userId },
        },
      })

      if (adminCount === 0) {
        throw new Error("No puedes eliminar el ultimo administrador del sistema")
      }
    }

    return new PrismaDeleteUserRepository().delete(userId)
  }
}

export class PrismaGetUserSettingsRepository implements GetUserSettingsRepository {
  async getSettings(userId: string): Promise<UserSettings> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        privacySettings: true,
        languageSettings: true,
      },
    })

    if (!user) {
      throw new UserNotFoundError()
    }

    const privacySettings = parseStoredSettings<UserSettings["privacy"]>(user.privacySettings)
    const languageSettings = parseStoredSettings<UserSettings["languageRegion"]>(
      user.languageSettings,
    )

    return mergeUserSettings(privacySettings, languageSettings)
  }
}

export class PrismaUpdateUserSettingsRepository implements UpdateUserSettingsRepository {
  async updateSettings(userId: string, settings: UserSettingsUpdate): Promise<UserSettings> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { privacySettings: true, languageSettings: true },
    })

    if (!user) {
      throw new UserNotFoundError()
    }

    const currentPrivacy = parseStoredSettings<Record<string, unknown>>(user.privacySettings)
    const currentLanguage = parseStoredSettings<Record<string, unknown>>(user.languageSettings)
    const updatedPrivacy = {
      ...currentPrivacy,
      ...settings.privacy,
      ...settings.appearance,
      ...settings.notifications,
    }
    const updatedLanguage = { ...currentLanguage, ...settings.languageRegion }

    await prisma.user.update({
      where: { id: userId },
      data: {
        privacySettings: updatedPrivacy,
        languageSettings: updatedLanguage,
      },
    })

    await prisma.activityLog.create({
      data: {
        userId,
        action: "SETTINGS_UPDATED",
        description: "Configuraciones de usuario actualizadas",
        metadata: JSON.stringify({
          updatedFields: Object.keys(settings),
          timestamp: new Date().toISOString(),
        }),
      },
    })

    return new PrismaGetUserSettingsRepository().getSettings(userId)
  }
}

export class PrismaResetUserSettingsRepository implements ResetUserSettingsRepository {
  async resetSettings(userId: string): Promise<UserSettings> {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      })

      if (!existing) {
        throw new UserNotFoundError()
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          privacySettings: undefined,
          languageSettings: undefined,
        },
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: "SETTINGS_RESET",
          description: "Configuraciones restablecidas a valores por defecto",
          metadata: JSON.stringify({
            timestamp: new Date().toISOString(),
          }),
        },
      })
    })

    return DEFAULT_USER_SETTINGS
  }
}

export class PrismaGetUserPrivacySettingsRepository
  implements GetUserPrivacySettingsRepository
{
  async getPrivacySettings(userId: string): Promise<UserPrivacySettings> {
    const settings = await new PrismaGetUserSettingsRepository().getSettings(userId)
    return settings.privacy
  }
}

export class PrismaUpdateUserPrivacySettingsRepository
  implements UpdateUserPrivacySettingsRepository
{
  async updatePrivacySettings(
    userId: string,
    privacy: Partial<UserPrivacySettings>,
  ): Promise<UserPrivacySettings> {
    const settings = await new PrismaUpdateUserSettingsRepository().updateSettings(userId, {
      privacy,
    })
    return settings.privacy
  }
}

export class PrismaChangeUserPasswordRepository implements ChangeUserPasswordRepository {
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    })

    if (!user) {
      throw new UserNotFoundError()
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password)
    if (!isCurrentPasswordValid) {
      throw new UserInvalidPasswordError()
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10)

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      })

      await tx.userSession.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      })

      await tx.activityLog.create({
        data: {
          userId,
          action: "PASSWORD_CHANGED",
          description: "Usuario cambio su contrasena",
          metadata: {
            sessionsRevoked: true,
            timestamp: new Date().toISOString(),
          },
        },
      })
    })
  }
}

export class PrismaExportUserDataRepository implements ExportUserDataRepository {
  async exportUserData(userId: string): Promise<UserDataExport> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          select: {
            name: true,
            permissions: true,
          },
        },
        branch: {
          select: {
            name: true,
            address: true,
            phone: true,
          },
        },
        sessions: {
          where: {
            isActive: true,
            expiresAt: { gt: new Date() },
          },
          select: {
            id: true,
            sessionId: true,
            deviceInfo: true,
            ipAddress: true,
            createdAt: true,
            lastSeenAt: true,
            expiresAt: true,
          },
        },
        activityLogs: {
          orderBy: { timestamp: "desc" },
          take: 100,
          select: {
            id: true,
            action: true,
            description: true,
            timestamp: true,
            ipAddress: true,
          },
        },
      },
    })

    if (!user) {
      throw new UserNotFoundError()
    }

    const [cashRecords, commissions, expenses, purchases, sales] = await Promise.all([
      prisma.cashRecord.findMany({
        where: { userId },
        select: {
          id: true,
          date: true,
          openingBalance: true,
          cashIncome: true,
          cashExpenses: true,
          closingBalance: true,
          notes: true,
          closedAt: true,
          closedByUserId: true,
          metadata: true,
          branchId: true,
        },
        take: 100,
      }),
      prisma.commission.findMany({
        where: { userId },
        select: {
          id: true,
          amount: true,
          percentage: true,
          saleId: true,
          type: true,
          date: true,
          status: true,
        },
        take: 100,
      }),
      prisma.expense.findMany({
        where: { responsibleUserId: userId },
        select: {
          id: true,
          amount: true,
          description: true,
          category: true,
          date: true,
          notes: true,
          createdAt: true,
        },
        take: 100,
      }),
      prisma.purchase.findMany({
        where: { buyerUserId: userId },
        select: {
          id: true,
          total: true,
          subtotal: true,
          tax: true,
          date: true,
          status: true,
          createdAt: true,
        },
        take: 100,
      }),
      prisma.sale.findMany({
        where: { sellerUserId: userId },
        select: {
          id: true,
          total: true,
          subtotal: true,
          tax: true,
          date: true,
          status: true,
          createdAt: true,
        },
        take: 100,
      }),
    ])

    const exportData: UserDataExport = {
      profile: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        ci: user.ci,
        address: user.address,
        phone: user.phone,
        image: user.image,
        status: user.status,
        createdAt: formatDateTime(user.createdAt),
        role: user.role,
        branch: user.branch,
      },
      security: {
        sessions: user.sessions.map((session) => ({
          ...session,
          createdAt: formatDateTime(session.createdAt),
          lastSeenAt: formatDateTime(session.lastSeenAt),
          expiresAt: formatDateTime(session.expiresAt),
        })),
        recentActivity: user.activityLogs.map((log) => ({
          ...log,
          timestamp: formatDateTime(log.timestamp),
        })),
      },
      data: {
        cashRecords: cashRecords.map((record) => ({
          ...record,
          openingBalance: formatCurrency(Number(record.openingBalance)),
          cashIncome: formatCurrency(Number(record.cashIncome)),
          cashExpenses: formatCurrency(Number(record.cashExpenses)),
          closingBalance: formatCurrency(Number(record.closingBalance)),
          date: formatDate(record.date),
          closedAt: record.closedAt ? formatDateTime(record.closedAt) : null,
          metadata: record.metadata,
        })),
        commissions: commissions.map((commission) => ({
          ...commission,
          amount: formatCurrency(Number(commission.amount)),
          date: formatDate(commission.date),
        })),
        expenses: expenses.map((expense) => ({
          ...expense,
          amount: formatCurrency(Number(expense.amount)),
          date: formatDate(expense.date),
          createdAt: formatDateTime(expense.createdAt),
        })),
        purchases: purchases.map((purchase) => ({
          ...purchase,
          total: formatCurrency(Number(purchase.total)),
          subtotal: formatCurrency(Number(purchase.subtotal)),
          tax: formatCurrency(Number(purchase.tax)),
          date: formatDate(purchase.date),
          createdAt: formatDateTime(purchase.createdAt),
        })),
        sales: sales.map((sale) => ({
          ...sale,
          total: formatCurrency(Number(sale.total)),
          subtotal: formatCurrency(Number(sale.subtotal)),
          tax: formatCurrency(Number(sale.tax)),
          date: formatDate(sale.date),
          createdAt: formatDateTime(sale.createdAt),
        })),
      },
      exportInfo: {
        exportDate: formatDateTime(new Date()),
        version: "1.0",
        totalRecords: {
          cashRecords: cashRecords.length,
          commissions: commissions.length,
          expenses: expenses.length,
          purchases: purchases.length,
          sales: sales.length,
          sessions: user.sessions.length,
          activities: user.activityLogs.length,
        },
      },
    }

    await prisma.activityLog.create({
      data: {
        userId,
        action: "DATA_EXPORT",
        description: "Usuario exporto sus datos personales",
        metadata: JSON.stringify({
          exportSize: JSON.stringify(exportData).length,
          recordCount: exportData.exportInfo.totalRecords,
        }),
      },
    })

    return exportData
  }
}

export class PrismaGetUserByIdBasicRepository implements GetUserByIdBasicRepository {
  async getByIdBasic(id: string): Promise<{ id: string; firstName: string; lastName: string } | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, firstName: true, lastName: true },
    })
    return user
  }
}

export class PrismaGetCurrentUserAuthRepository implements GetCurrentUserAuthRepository {
  async getCurrentUserAuth(id: string): Promise<{ id: string; roleName: string | null; isAdmin: boolean } | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { role: { select: { name: true } } },
    })

    if (!user) return null

    const roleName = user.role?.name?.toLowerCase() || null
    const isAdmin = roleName === "admin" || roleName === "administrador"

    return {
      id: user.id,
      roleName: user.role?.name || null,
      isAdmin,
    }
  }
}

export class PrismaVerifyUserPasswordRepository implements VerifyUserPasswordRepository {
  async verifyPassword(userId: string, password: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    })

    if (!user) return false
    return bcrypt.compare(password, user.password)
  }
}

export class PrismaCountActiveAdminsRepository implements CountActiveAdminsRepository {
  async countActiveAdmins(excludeUserId?: string): Promise<number> {
    const count = await prisma.user.count({
      where: {
        role: { name: "administrador" },
        status: "active",
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
    })
    return count
  }
}
