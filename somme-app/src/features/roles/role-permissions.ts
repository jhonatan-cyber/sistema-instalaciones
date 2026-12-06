export type RolePermissionAction = "view" | "create" | "edit" | "delete" | "activate" | "deactivate" | "details"

type RolePermissionModule = {
  id: string
  label: string
  actions: readonly RolePermissionAction[]
}

export const ROLE_PERMISSION_ACTION_LABELS: Record<RolePermissionAction, string> = {
  view: "Ver",
  create: "Crear",
  edit: "Editar",
  delete: "Eliminar",
  activate: "Activar",
  deactivate: "Desactivar",
  details: "Ver detalles",
}

export const ROLE_PERMISSION_GROUPS = [
  { id: "dashboard", label: "Panel de control", actions: ["view"] },
  { id: "clients", label: "Clientes", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "suppliers", label: "Proveedores", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "users", label: "Usuarios", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "roles", label: "Roles", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "permissions", label: "Permisos", actions: ["view", "edit"] },
  { id: "inventory", label: "Inventario", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "products", label: "Productos", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "quotations", label: "Cotizaciones", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "purchases", label: "Compras", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "sales", label: "Ventas", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "installations", label: "Instalaciones", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "vehiculos", label: "Vehículos", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "commissions", label: "Comisiones", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "expenses", label: "Gastos", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "attendance", label: "Asistencia", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "reports", label: "Reportes", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "categories", label: "Categorías", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "cash", label: "Caja", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "payrolls", label: "Nómina", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "branches", label: "Sucursales", actions: ["view", "create", "edit", "delete", "activate", "deactivate", "details"] },
  { id: "installation_kits", label: "Kits de instalación", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "withdrawals", label: "Retiros", actions: ["view", "create", "edit", "delete", "details"] },
  { id: "settings", label: "Configuración", actions: ["view", "edit"] },
] as const satisfies readonly RolePermissionModule[]

export const ROLE_PERMISSION_OPTIONS = ROLE_PERMISSION_GROUPS.flatMap((module) =>
  module.actions.map((action) => ({
    id: `${module.id}:${action}`,
    label: ROLE_PERMISSION_ACTION_LABELS[action],
    moduleId: module.id,
    moduleLabel: module.label,
    action,
  })),
)

export function getRolePermissionLabel(permission: string): string {
  const [moduleId, action] = permission.split(":")
  const module = ROLE_PERMISSION_GROUPS.find(({ id }) => id === moduleId)

  if (!module || !action || !Object.hasOwn(ROLE_PERMISSION_ACTION_LABELS, action)) return permission

  return `${ROLE_PERMISSION_ACTION_LABELS[action as RolePermissionAction]} · ${module.label}`
}

export function getRoleManagementAccess(
  roles: { name: string; permissions?: string[] | null }[],
  userRole: string | null,
) {
  const roleName = userRole?.trim().toLocaleLowerCase()
  const role = roleName ? roles.find(({ name }) => name.trim().toLocaleLowerCase() === roleName) : null

  if (roleName === "admin" || roleName === "administrador") {
    return { view: true, create: true, edit: true, delete: true }
  }

  const permissions = new Set(role?.permissions ?? [])
  return {
    view: permissions.has("roles:view"),
    create: permissions.has("roles:create"),
    edit: permissions.has("roles:edit"),
    delete: permissions.has("roles:delete"),
  }
}