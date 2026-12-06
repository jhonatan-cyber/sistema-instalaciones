import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Role } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { logger } from "@/lib/server/logger";
interface Module {
  id: string;
  name: string;
  description: string;
}

interface Action {
  id: string;
  name: string;
  icon: null;
  color: string;
}

export const ACTIONS: Action[] = [
  { id: "view", name: "Ver", icon: null, color: "text-blue-600" },
  { id: "create", name: "Crear", icon: null, color: "text-green-600" },
  { id: "edit", name: "Editar", icon: null, color: "text-yellow-600" },
  { id: "delete", name: "Eliminar", icon: null, color: "text-red-600" },
  { id: "activate", name: "Activar", icon: null, color: "text-emerald-600" },
  { id: "deactivate", name: "Desactivar", icon: null, color: "text-orange-600" },
  { id: "details", name: "Ver Detalles", icon: null, color: "text-purple-600" },
];

export const MODULES: Module[] = [
  { id: "dashboard", name: "Dashboard", description: "Panel de control principal" },
  { id: "clients", name: "Clientes", description: "Gestión de clientes" },
  { id: "branches", name: "Sucursales", description: "Gestión de sucursales" },
  { id: "suppliers", name: "Proveedores", description: "Gestión de proveedores" },
  { id: "users", name: "Usuarios", description: "Gestión de usuarios" },
  { id: "roles", name: "Roles", description: "Gestión de roles" },
  { id: "permissions", name: "Permisos", description: "Gestión de permisos" },
  { id: "inventory", name: "Inventario", description: "Gestión de inventario" },
  { id: "products", name: "Productos", description: "Gestión de productos" },
  { id: "categories", name: "Categorías", description: "Gestión de categorías" },
  { id: "quotations", name: "Cotizaciones", description: "Gestión de cotizaciones" },
  { id: "purchases", name: "Compras", description: "Gestión de compras" },
  { id: "sales", name: "Ventas", description: "Gestión de ventas" },
  { id: "installations", name: "Instalaciones", description: "Programación y seguimiento de instalaciones" },
  { id: "vehiculos", name: "Vehículos", description: "Gestión de vehículos y asignación de productos" },
  { id: "commissions", name: "Comisiones", description: "Gestión de comisiones" },
  { id: "expenses", name: "Gastos", description: "Gestión de gastos" },
  { id: "attendance", name: "Asistencia", description: "Gestión de asistencia de empleados" },
  { id: "payrolls", name: "Planillas", description: "Gestión de planillas" },
  { id: "reports", name: "Reportes", description: "Visualización de reportes" },
  { id: "cash", name: "Caja", description: "Gestión de caja diaria" },
];

export function usePermissionsManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [moduleActions, setModuleActions] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchRoles();
    fetchModuleActions();
  }, []);

  useEffect(() => {
    if (selectedRole) {
      fetchRolePermissions(selectedRole);
    } else {
      setPermissions([]);
    }
  }, [selectedRole]);

  // Inicializar módulos expandidos por defecto
  useEffect(() => {
    const initialExpanded: Record<string, boolean> = {};
    MODULES.forEach((module) => {
      initialExpanded[module.id] = true; // Todos expandidos por defecto
    });
    setExpandedModules(initialExpanded);
  }, []);

  const fetchRoles = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetchJson<Role[] | { data: Role[] }>("/api/roles");
      const data = Array.isArray(response) ? response : (response.data || []);
      setRoles(data);
      if (data.length > 0 && !selectedRole) {
        setSelectedRole(data[0].name);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error de conexión");
      setRoles([]); // Ensure roles is always an array
    } finally {
      setIsLoading(false);
    }
  };

  const fetchModuleActions = async () => {
    try {
      const data = await apiFetchJson<{ moduleActions?: Record<string, string[]> }>("/api/permissions");
      setModuleActions(data.moduleActions || {});
    } catch (error) {
      // Error fetching module actions - silent fail
    }
  };

  const fetchRolePermissions = async (roleName: string) => {
    try {
      // Codificar el nombre del rol para la URL
      const encodedRoleName = encodeURIComponent(roleName);
      const data = await apiFetchJson<{ permissions?: string[] }>(`/api/permissions/${encodedRoleName}`);
      setPermissions(data.permissions || []);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error("Error loading permissions for role", { roleName, errorMessage });
      toast.error(`Error al cargar permisos del rol "${roleName}"`, {
        description: errorMessage,
      });
    }
  };

  const handleTogglePermission = useCallback((moduleId: string, actionId: string) => {
    const permission = `${moduleId}:${actionId}`;
    setPermissions((prev) =>
      prev.includes(permission)
        ? prev.filter((p) => p !== permission)
        : [...prev, permission],
    );
  }, []);

  const handleToggleModule = useCallback((moduleId: string) => {
    const availableActions = moduleActions[moduleId] || [];
    const modulePermissions = availableActions.map(
      (action) => `${moduleId}:${action}`,
    );
    const allSelected = modulePermissions.every((p) => permissions.includes(p));

    if (allSelected) {
      // Deseleccionar todos
      setPermissions((prev) =>
        prev.filter((p) => !p.startsWith(`${moduleId}:`)),
      );
    } else {
      // Seleccionar todos
      setPermissions((prev) => {
        const filtered = prev.filter((p) => !p.startsWith(`${moduleId}:`));
        return [...filtered, ...modulePermissions];
      });
    }
  }, [permissions, moduleActions]);

  const handleSelectAll = useCallback(() => {
    const allPermissions: string[] = [];
    MODULES.forEach((module) => {
      const availableActions = moduleActions[module.id] || [];
      availableActions.forEach((action) => {
        allPermissions.push(`${module.id}:${action}`);
      });
    });

    if (permissions.length === allPermissions.length) {
      setPermissions([]);
    } else {
      setPermissions(allPermissions);
    }
  }, [permissions, moduleActions]);

  const toggleModuleExpansion = useCallback((moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  }, []);

  const handleSave = useCallback(async () => {
    if (!selectedRole) {
      toast.error("Selecciona un rol primero");
      return;
    }

    setIsSaving(true);
    try {
      // Codificar el nombre del rol para la URL
      const encodedRoleName = encodeURIComponent(selectedRole);
      const response = await apiFetchJson(`/api/permissions/${encodedRoleName}`, {
        method: "PUT",
        body: JSON.stringify({ permissions }),
      });

      toast.success("Permisos actualizados exitosamente", {
        description: `Rol: ${selectedRole}`,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error("Error saving permissions for role", { selectedRole, errorMessage });
      toast.error("Error al guardar permisos", {
        description: errorMessage,
      });
    } finally {
      setIsSaving(false);
    }
  }, [selectedRole, permissions]);

  const selectedRoleData = roles?.find((r) => r.name === selectedRole) || null;
  const totalPossiblePermissions = MODULES.reduce((acc, module) => {
    return acc + (moduleActions[module.id]?.length || 0);
  }, 0);

  return {
    // Data
    roles,
    selectedRole,
    setSelectedRole,
    permissions,
    moduleActions,
    isLoading,
    isSaving,
    expandedModules,
    selectedRoleData,
    totalPossiblePermissions,
    
    // Actions
    handleTogglePermission,
    handleToggleModule,
    handleSelectAll,
    toggleModuleExpansion,
    handleSave,
    
    // Constants
    MODULES,
    ACTIONS,
  };
}

