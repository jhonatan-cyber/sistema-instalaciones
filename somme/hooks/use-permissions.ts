import { useMemo, useCallback, useRef } from "react";
import { useAuth } from "@/lib/auth-context";

export function usePermissions() {
  const { hasPermission, userPermissions, user, refreshPermissions } =
    useAuth();

  const hasPermissionRef = useRef(hasPermission);
  const userPermissionsRef = useRef(userPermissions);
  const userRef = useRef(user);

  hasPermissionRef.current = hasPermission;
  userPermissionsRef.current = userPermissions;
  userRef.current = user;

  const can = useCallback((module: string, action: string = "view") => {
    return hasPermissionRef.current(module, action);
  }, []);

  const canView = useCallback((module: string) => {
    return hasPermissionRef.current(module, "view");
  }, []);

  const canCreate = useCallback((module: string) => {
    return hasPermissionRef.current(module, "create");
  }, []);

  const canEdit = useCallback((module: string) => {
    return hasPermissionRef.current(module, "edit");
  }, []);

  const canDelete = useCallback((module: string) => {
    return hasPermissionRef.current(module, "delete");
  }, []);

  const canActivate = useCallback((module: string) => {
    return hasPermissionRef.current(module, "activate");
  }, []);

  const canDeactivate = useCallback((module: string) => {
    return hasPermissionRef.current(module, "deactivate");
  }, []);

  const canViewDetails = useCallback((module: string) => {
    return hasPermissionRef.current(module, "details");
  }, []);

  const canToggleStatus = useCallback((module: string) => {
    return (
      hasPermissionRef.current(module, "activate") ||
      hasPermissionRef.current(module, "deactivate")
    );
  }, []);

  const isAdmin = useCallback(() => {
    const role = userRef.current?.role?.toLowerCase();
    return role === "admin" || role === "administrador";
  }, []);

  const getAllPermissions = useCallback(() => {
    return userPermissionsRef.current;
  }, []);

  const hasAnyPermission = useCallback((permissions: string[]) => {
    return permissions.some((permission) => {
      const [module, action] = permission.split(":");
      return hasPermissionRef.current(module, action);
    });
  }, []);

  const hasAllPermissions = useCallback((permissions: string[]) => {
    return permissions.every((permission) => {
      const [module, action] = permission.split(":");
      return hasPermissionRef.current(module, action);
    });
  }, []);

  return useMemo(
    () => ({
      can,
      canView,
      canCreate,
      canEdit,
      canDelete,
      canActivate,
      canDeactivate,
      canViewDetails,
      canToggleStatus,
      isAdmin,
      getAllPermissions,
      hasAnyPermission,
      hasAllPermissions,
      refreshPermissions,
      hasPermission,
      userPermissions,
    }),
    [
      can,
      canView,
      canCreate,
      canEdit,
      canDelete,
      canActivate,
      canDeactivate,
      canViewDetails,
      canToggleStatus,
      isAdmin,
      getAllPermissions,
      hasAnyPermission,
      hasAllPermissions,
      refreshPermissions,
      hasPermission,
      userPermissions,
    ],
  );
}
