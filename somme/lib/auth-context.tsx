"use client";

import type React from "react";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import type { User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import {
  validateAndCleanUserData,
  clearInvalidUserData,
} from "@/lib/user-validation";

interface RoleWithPermissions {
  id: string;
  name: string;
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  refreshPermissions: () => Promise<boolean>;
  hasPermission: (module: string, action?: string) => boolean;
  userPermissions: string[];
  expiresAt: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const validateSession = async () => {
        try {
          const storedUser = localStorage.getItem("currentUser");
          const validUser = validateAndCleanUserData(storedUser);

          if (!validUser) {
            clearInvalidUserData();
            setIsLoading(false);
            return;
          }

          if (storedUser && validUser.id !== JSON.parse(storedUser).id) {
            localStorage.setItem("currentUser", JSON.stringify(validUser));
          }

          const fullUser: User = {
            id: validUser.id,
            ci: "",
            firstName: validUser.firstName || "",
            lastName: validUser.lastName || "",
            email: validUser.email,
            roleId: validUser.roleId || null,
            role: validUser.role || null,
            address: null,
            phone: null,
            image: null,
            status: "active",
            branchId: validUser.branchId || null,
            createdAt: new Date(),
            payrollSettings: null,
          };

          setUser(fullUser);

          if (validUser.expiresAt) {
            setExpiresAt(validUser.expiresAt);

            if (new Date(validUser.expiresAt) < new Date()) {
              logout();
              return;
            }
          }

          // SOLO cargar permisos si hay roleId y no se han cargado ya
          if (validUser.roleId && userPermissions.length === 0) {
            try {
              const roleData = await apiFetchJson<RoleWithPermissions>(
                `/api/roles/${validUser.roleId}`,
              );
              setUserPermissions(roleData.permissions || []);
            } catch (error) {
              // Si el rol no existe, limpiar el roleId del usuario y continuar
              if (
                error instanceof Error &&
                error.message.includes("Rol no encontrado")
              ) {
                const userWithoutRole = { ...fullUser, roleId: null };
                setUser(userWithoutRole);
                localStorage.setItem(
                  "currentUser",
                  JSON.stringify(userWithoutRole),
                );
              }
              setUserPermissions([]);
            }
          }
        } catch (error) {
          localStorage.removeItem("currentUser");
          setUser(null);
          setUserPermissions([]);
          setExpiresAt(null);
        } finally {
          setIsLoading(false);
        }
      };

      // Solo ejecutar una vez
      validateSession();
    } else {
      setIsLoading(false);
    }
  }, []); // Dependencias vacías - solo ejecutar una vez

  const login = useCallback(async (email: string, password: string) => {
    try {
      const userData = await apiFetchJson<Partial<User> & { expiresAt?: string | null }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const validatedUser = validateAndCleanUserData(JSON.stringify(userData));
      if (validatedUser) {
        Object.assign(userData, validatedUser);
      }

      setUser(userData as User);

      if (userData.expiresAt) {
        setExpiresAt(userData.expiresAt);
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("currentUser", JSON.stringify(userData));
      }

      if (userData.roleId) {
        try {
          const roleData = await apiFetchJson<RoleWithPermissions>(
            `/api/roles/${userData.roleId}`,
          );
          setUserPermissions(roleData.permissions || []);
        } catch (error) {
          if (
            error instanceof Error &&
            error.message.includes("Rol no encontrado")
          ) {
            userData.roleId = null;
          }
          setUserPermissions([]);
        }
      }
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "Invalid credentials",
        { cause: error },
      );
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      // Logout error ignored - user already logged out locally
    }

    setUser(null);
    setUserPermissions([]);
    setExpiresAt(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("currentUser");
    }
  }, []);

  const updateUser = useCallback((userData: Partial<User>) => {
    setUser((prevUser) => {
      if (!prevUser) return prevUser;

      let correctedUserData = { ...userData };
      if (userData.id) {
        const tempUser = { ...prevUser, ...correctedUserData };
        const validatedUser = validateAndCleanUserData(
          JSON.stringify(tempUser),
        );
        if (validatedUser) {
          correctedUserData = validatedUser;
        }
      }

      const updatedUser = { ...prevUser, ...correctedUserData };

      if (typeof window !== "undefined") {
        localStorage.setItem("currentUser", JSON.stringify(updatedUser));
      }

      return updatedUser;
    });
  }, []);

  const refreshPermissions = useCallback(async () => {
    if (!user || !user.roleId) return false;

    try {
      const roleData = await apiFetchJson<RoleWithPermissions>(
        `/api/roles/${user.roleId}`,
      );
      setUserPermissions(roleData.permissions || []);

      // Actualizar el usuario en localStorage (role es string, no objeto)
      if (typeof window !== "undefined") {
        localStorage.setItem("currentUser", JSON.stringify(user));
      }

      return true;
    } catch (error) {
      return false;
    }
  }, [user]);

  const hasPermission = useCallback(
    (module: string, action?: string) => {
      if (!user) {
        return false;
      }

      // Si el usuario es admin, dar acceso completo
      const role = user.role?.toLowerCase();
      if (role === "admin" || role === "administrador") {
        return true;
      }

      const permissionToCheck = action
        ? `${module}:${action}`
        : `${module}:view`;

      return userPermissions.includes(permissionToCheck);
    },
    [user, userPermissions],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        updateUser,
        refreshPermissions,
        hasPermission,
        userPermissions,
        expiresAt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
