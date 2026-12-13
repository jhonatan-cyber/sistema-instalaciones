import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CheckCircle2, Lock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { capitalizeWords } from "@/lib/format-utils";

const MODULE_NAMES: Record<string, string> = {
  dashboard: "Dashboard",
  clients: "Clientes",
  suppliers: "Proveedores",
  users: "Usuarios",
  roles: "Roles",
  permissions: "Permisos",
  inventory: "Inventario",
  quotations: "Cotizaciones",
  purchases: "Compras",
  sales: "Ventas",
  installations: "Instalaciones",
  commissions: "Comisiones",
  expenses: "Gastos",
  reports: "Reportes",
  categories: "Categorías",
  cash: "Caja Diaria",
};

const CRUD_ACTIONS: Array<{ icon: LucideIcon; label: string }> = [
  { icon: CheckCircle2, label: "Listar" },
  { icon: CheckCircle2, label: "Ver" },
  { icon: CheckCircle2, label: "Editar" },
  { icon: CheckCircle2, label: "Eliminar" },
  { icon: CheckCircle2, label: "Crear" },
];

const MODULE_ACTIONS: Record<
  string,
  Array<{ icon: LucideIcon; label: string }>
> = {
  dashboard: [{ icon: CheckCircle2, label: "Ver" }],
  clients: CRUD_ACTIONS,
  suppliers: CRUD_ACTIONS,
  users: CRUD_ACTIONS,
  roles: CRUD_ACTIONS,
  permissions: CRUD_ACTIONS,
  inventory: CRUD_ACTIONS,
  quotations: CRUD_ACTIONS,
  purchases: CRUD_ACTIONS,
  sales: CRUD_ACTIONS,
  installations: CRUD_ACTIONS,
  commissions: CRUD_ACTIONS,
  expenses: CRUD_ACTIONS,
  reports: CRUD_ACTIONS,
  categories: CRUD_ACTIONS,
  cash: CRUD_ACTIONS,
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: [
    "dashboard",
    "clients",
    "suppliers",
    "users",
    "roles",
    "permissions",
    "inventory",
    "quotations",
    "purchases",
    "sales",
    "commissions",
    "expenses",
    "reports",
    "categories",
    "cash",
  ],
  administrador: [
    "dashboard",
    "clients",
    "suppliers",
    "users",
    "roles",
    "permissions",
    "inventory",
    "quotations",
    "purchases",
    "sales",
    "commissions",
    "expenses",
    "reports",
    "categories",
    "cash",
  ],
  gerente: [
    "dashboard",
    "clients",
    "suppliers",
    "users",
    "inventory",
    "quotations",
    "purchases",
    "sales",
    "commissions",
    "expenses",
    "reports",
    "categories",
    "cash",
  ],
  vendedor: [
    "dashboard",
    "clients",
    "inventory",
    "quotations",
    "sales",
    "reports",
  ],
  instalador: ["dashboard", "installations", "inventory", "reports"],
  compras: ["dashboard", "suppliers", "inventory", "purchases", "reports"],
  supervisor: [
    "dashboard",
    "clients",
    "suppliers",
    "inventory",
    "quotations",
    "purchases",
    "sales",
    "commissions",
    "expenses",
    "reports",
    "cash",
  ],
  invitado: ["dashboard", "reports"],
  sin_acceso: [],
};

interface UserPermissionsSectionProps {
  role?: string | null;
  roleDetails?: { name: string } | null;
}

export function UserPermissionsSection({
  role,
  roleDetails,
}: UserPermissionsSectionProps) {
  const roleName =
    roleDetails?.name?.toLowerCase() || role?.toLowerCase() || "";
  const isAdminRole = roleName === "admin" || roleName === "administrador";
  const permissions = ROLE_PERMISSIONS[roleName] || [];

  return (
    <div className="lg:col-span-2">
      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-3">
          <Lock className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">
            Permisos del Sistema
            {(roleDetails || role) && (
              <Badge variant="outline" className="ml-2 text-xs">
                {isAdminRole
                  ? "Acceso completo"
                  : `${permissions.length} módulo${permissions.length !== 1 ? "s" : ""}`}
              </Badge>
            )}
          </h3>
        </div>
        <div className="pl-7">
          {isAdminRole ? (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/10 border border-primary/20">
              <CheckCircle2 className="h-6 w-6 text-primary flex-shrink-0" />
              <div>
                <p className="font-semibold text-primary text-lg">
                  Acceso Completo
                </p>
                <p className="text-sm text-muted-foreground">
                  Este rol tiene acceso a todos los módulos del sistema
                </p>
              </div>
            </div>
          ) : permissions.length === 0 ? (
            <div className="text-center py-8">
              <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground italic">
                Este rol no tiene permisos asignados
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {permissions.map((module) => {
                const moduleName =
                  MODULE_NAMES[module] || capitalizeWords(module);
                const actions = MODULE_ACTIONS[module] || [];

                return (
                  <div
                    key={module}
                    className="p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                      <span className="font-semibold text-sm">
                        {moduleName}
                      </span>
                    </div>
                    {actions.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {actions.map((action, index) => {
                          const Icon = action.icon;
                          return (
                            <Tooltip key={index}>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-1 px-2 py-1 rounded-md border border-border/30 hover:bg-background transition-colors">
                                  <Icon className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">
                                    {action.label}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>
                                  {action.label} en {moduleName}
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
