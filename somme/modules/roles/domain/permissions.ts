export const AVAILABLE_ACTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
] as const

export type Action = (typeof AVAILABLE_ACTIONS)[number]

export const AVAILABLE_MODULES = [
  "dashboard",
  "clients",
  "suppliers",
  "users",
  "roles",
  "permissions",
  "inventory",
  "products",
  "quotations",
  "purchases",
  "sales",
  "installations",
  "vehiculos",
  "commissions",
  "expenses",
  "attendance",
  "reports",
  "categories",
  "cash",
  "payrolls",
  "branches",
  "installation_kits",
  "withdrawals",
  "settings",
  "audit",
] as const;

export type Module = (typeof AVAILABLE_MODULES)[number]

export const MODULE_ACTIONS: Record<Module, Action[]> = {
  dashboard: ["view"],
  clients: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  suppliers: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  users: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  roles: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  permissions: ["view", "edit"],
  inventory: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  products: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  quotations: ["view", "create", "edit", "delete", "details"],
  purchases: ["view", "create", "edit", "delete", "details"],
  sales: ["view", "create", "edit", "delete", "details"],
  installations: ["view", "create", "edit", "delete", "details"],
  vehiculos: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  commissions: ["view", "create", "edit", "delete", "details"],
  expenses: ["view", "create", "edit", "delete", "details"],
  attendance: ["view", "create", "edit", "delete", "details"],
  reports: ["view", "details"],
  categories: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  cash: ["view", "create", "edit", "delete", "details"],
  payrolls: ["view", "create", "edit", "delete", "details"],
  branches: [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
],
  installation_kits: ["view", "create", "edit", "delete", "details"],
  withdrawals: ["view", "create", "edit", "delete", "details"],
  settings: ["view", "edit"],
  audit: ["view"],
};

export type Permission = `${Module}:${Action}`

export function isAdministratorRoleName(name: string | null | undefined): boolean {
  const normalizedName = name?.trim().toLocaleLowerCase()
  return normalizedName === "admin" || normalizedName === "administrador"
}

export function createPermission(module: Module, action: Action): Permission {
  return `${module}:${action}`
}

export function parsePermission(
  permission: string,
): { module: Module; action: Action } | null {
  const parts = permission.split(":")
  if (parts.length !== 2) return null

  const [module, action] = parts
  if (!AVAILABLE_MODULES.includes(module as Module)) return null
  if (!AVAILABLE_ACTIONS.includes(action as Action)) return null

  return { module: module as Module, action: action as Action }
}

export const DEFAULT_PERMISSIONS: Record<string, Permission[]> = {
  admin: AVAILABLE_MODULES.flatMap((module) =>
    MODULE_ACTIONS[module].map((action) => createPermission(module, action)),
  ),
  vendedor: [
    "dashboard:view",
    "clients:view",
    "clients:create",
    "clients:edit",
    "inventory:view",
    "quotations:view",
    "quotations:create",
    "quotations:edit",
    "sales:view",
    "sales:create",
    "sales:edit",
    "installations:view",
    "installations:edit",
    "reports:view",
  ],
  compras: [
    "dashboard:view",
    "suppliers:view",
    "suppliers:create",
    "suppliers:edit",
    "inventory:view",
    "inventory:create",
    "inventory:edit",
    "purchases:view",
    "purchases:create",
    "purchases:edit",
    "reports:view",
  ],
  supervisor: [
    "dashboard:view",
    "clients:view",
    "clients:create",
    "clients:edit",
    "suppliers:view",
    "suppliers:create",
    "suppliers:edit",
    "inventory:view",
    "inventory:create",
    "inventory:edit",
    "quotations:view",
    "quotations:create",
    "quotations:edit",
    "purchases:view",
    "purchases:create",
    "purchases:edit",
    "sales:view",
    "sales:create",
    "sales:edit",
    "installations:view",
    "installations:create",
    "installations:edit",
    "vehiculos:view",
    "vehiculos:create",
    "vehiculos:edit",
    "commissions:view",
    "commissions:create",
    "commissions:edit",
    "expenses:view",
    "expenses:create",
    "expenses:edit",
    "attendance:view",
    "attendance:create",
    "attendance:edit",
    "reports:view",
    "cash:view",
    "cash:create",
    "cash:edit",
  ],
  invitado: ["dashboard:view", "reports:view"],
  "tecnico instalador": [
    "dashboard:view",
    "installations:view",
    "installations:edit",
    "vehiculos:view",
    "attendance:view",
    "attendance:create",
    "reports:view",
  ],
}

export class RolePermissionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = "RolePermissionError"
  }
}

export function synchronizeInventoryProductsPermissions(
  permissions: string[],
): string[] {
  const result = [...permissions]
  const syncActions = [
  "view",
  "create",
  "edit",
  "delete",
  "activate",
  "deactivate",
  "details",
];

  permissions.forEach((permission) => {
    const parsed = parsePermission(permission)
    if (
      parsed &&
      parsed.module === "inventory" &&
      syncActions.includes(parsed.action)
    ) {
      const productPermission = `products:${parsed.action}`
      if (!result.includes(productPermission)) {
        result.push(productPermission)
      }
    }
  });

  permissions.forEach((permission) => {
    const parsed = parsePermission(permission)
    if (
      parsed &&
      parsed.module === "products" &&
      syncActions.includes(parsed.action)
    ) {
      const inventoryPermission = `inventory:${parsed.action}`
      if (!result.includes(inventoryPermission)) {
        result.push(inventoryPermission)
      }
    }
  });

  return result
}

export function validateRolePermissions(permissions: string[]): string[] {
  const invalidPermissions = permissions.filter((permission) => {
    const parsed = parsePermission(permission)
    if (!parsed) return true

    const availableActions = MODULE_ACTIONS[parsed.module]
    return !availableActions || !availableActions.includes(parsed.action)
  })

  if (invalidPermissions.length > 0) {
    throw new RolePermissionError(
      "INVALID_PERMISSIONS",
      `Permisos invalidos: ${invalidPermissions.join(", ")}`,
    )
  }

  return permissions
}
