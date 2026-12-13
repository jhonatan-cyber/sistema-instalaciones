import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type {
  ChangeUserPasswordRepository,
  CountActiveAdminsRepository,
  GetCurrentUserAuthRepository,
  GetUserByIdBasicRepository,
  VerifyUserPasswordRepository,
} from "../../application/ports/user-repository";
import { UserInvalidPasswordError, UserNotFoundError } from "../../domain/user";

export class PrismaChangeUserPasswordRepository implements ChangeUserPasswordRepository {
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    if (!user) {
      throw new UserNotFoundError();
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new UserInvalidPasswordError();
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      });

      await tx.userSession.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });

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
      });
    });
  }
}

export class PrismaGetUserByIdBasicRepository implements GetUserByIdBasicRepository {
  async getByIdBasic(
    id: string,
  ): Promise<{ id: string; firstName: string; lastName: string } | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, firstName: true, lastName: true },
    });
    return user;
  }
}

export class PrismaGetCurrentUserAuthRepository implements GetCurrentUserAuthRepository {
  async getCurrentUserAuth(
    id: string,
  ): Promise<{ id: string; roleName: string | null; isAdmin: boolean } | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { role: { select: { name: true } } },
    });

    if (!user) return null;

    const roleName = user.role?.name?.toLowerCase() || null;
    const isAdmin = roleName === "admin" || roleName === "administrador";

    return {
      id: user.id,
      roleName: user.role?.name || null,
      isAdmin,
    };
  }
}

export class PrismaVerifyUserPasswordRepository implements VerifyUserPasswordRepository {
  async verifyPassword(userId: string, password: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });

    if (!user) return false;
    return bcrypt.compare(password, user.password);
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
    });
    return count;
  }
}
