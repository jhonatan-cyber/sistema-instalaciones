"use client";

import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  User as UserIcon,
  Shield,
  Calendar,
  CheckCircle2,
  Lock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";
import { User } from "@/lib/types";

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

const MODULE_ACTIONS: Record<string, Array<{ icon: LucideIcon; label: string }>> = {
  dashboard: [{ icon: CheckCircle2, label: "Ver" }],
  clients: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  suppliers: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  users: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  roles: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  permissions: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  inventory: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  quotations: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  purchases: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  sales: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  installations: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  commissions: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  expenses: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  reports: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  categories: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
  cash: [
    { icon: CheckCircle2, label: "Listar" },
    { icon: CheckCircle2, label: "Ver" },
    { icon: CheckCircle2, label: "Editar" },
    { icon: CheckCircle2, label: "Eliminar" },
    { icon: CheckCircle2, label: "Crear" },
  ],
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: [
    "dashboard", "clients", "suppliers", "users", "roles", "permissions",
    "inventory", "quotations", "purchases", "sales", "commissions",
    "expenses", "reports", "categories", "cash",
  ],
  administrador: [
    "dashboard", "clients", "suppliers", "users", "roles", "permissions",
    "inventory", "quotations", "purchases", "sales", "commissions",
    "expenses", "reports", "categories", "cash",
  ],
  gerente: [
    "dashboard", "clients", "suppliers", "users", "inventory",
    "quotations", "purchases", "sales", "commissions", "expenses",
    "reports", "categories", "cash",
  ],
  vendedor: ["dashboard", "clients", "inventory", "quotations", "sales", "reports"],
  instalador: ["dashboard", "installations", "inventory", "reports"],
  compras: ["dashboard", "suppliers", "inventory", "purchases", "reports"],
  supervisor: [
    "dashboard", "clients", "suppliers", "inventory", "quotations",
    "purchases", "sales", "commissions", "expenses", "reports", "cash",
  ],
  invitado: ["dashboard", "reports"],
  sin_acceso: [],
};

interface UserWithDetails extends User {
  roleDetails?: {
    id: string;
    name: string;
    description?: string | null;
  };
}

interface UserDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userDetails: UserWithDetails | null;
  isLoadingDetails: boolean;
}

export function UserDetailsDialog({
  open,
  onOpenChange,
  userDetails,
  isLoadingDetails,
}: UserDetailsDialogProps) {
  const getInitials = () => {
    if (!userDetails) return "U";
    return `${userDetails.firstName?.charAt(0) || ""}${userDetails.lastName?.charAt(0) || ""}`.toUpperCase();
  };

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={userDetails ? `${capitalizeWords(userDetails.firstName)} ${capitalizeWords(userDetails.lastName)}` : "Detalles del Usuario"}
      description={userDetails?.email || "Información completa del usuario"}
      icon={
        userDetails ? (
          <Avatar className="h-8 w-8">
            {userDetails.image && <AvatarImage src={userDetails.image} />}
            <AvatarFallback className="text-xs">{getInitials()}</AvatarFallback>
          </Avatar>
        ) : (
          <UserIcon className="h-5 w-5" />
        )
      }
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      actions={[
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          className: "min-w-[120px] bg-primary hover:bg-primary/90 rounded-full w-full sm:w-auto",
        },
      ]}
    >
      {isLoadingDetails ? (
        <div className="py-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
          <p className="text-sm text-muted-foreground">Cargando detalles...</p>
        </div>
      ) : userDetails ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4 pb-4">
          {/* Columna Izquierda - Información Personal */}
          <div className="lg:col-span-1 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <UserIcon className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Información Personal</h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">CI</p>
                  <p className="text-sm font-semibold text-foreground font-mono">{userDetails.ci}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Teléfono</p>
                  <p className="text-sm text-foreground">{userDetails.phone || "No especificado"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Dirección</p>
                  <p className="text-sm text-foreground">
                    {userDetails.address ? capitalizeFirst(userDetails.address) : "No especificada"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Rol y Estado</h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Rol</p>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                    <Shield className="mr-2 h-4 w-4" />
                    {userDetails.roleDetails
                      ? capitalizeWords(userDetails.roleDetails.name)
                      : userDetails.role
                        ? capitalizeWords(userDetails.role)
                        : "Sin rol"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Estado</p>
                  <Badge
                    variant={userDetails.status === "active" ? "default" : "secondary"}
                    className={`${userDetails.status === "active" ? "bg-green-500 hover:bg-green-600" : "bg-gray-500 hover:bg-gray-600"}`}
                  >
                    {userDetails.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Información del Sistema</h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Fecha de Creación</p>
                  <p className="text-sm text-foreground">
                    {new Date(userDetails.createdAt).toLocaleDateString("es-ES", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">ID del Usuario</p>
                  <p className="text-xs font-mono text-muted-foreground break-all bg-muted px-2 py-1 rounded">{userDetails.id}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Columna Derecha - Permisos */}
          <div className="lg:col-span-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Lock className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">
                  Permisos del Sistema
                  {(userDetails.roleDetails || userDetails.role) && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      {(() => {
                        const roleName = userDetails.roleDetails?.name?.toLowerCase() || userDetails.role?.toLowerCase() || "";
                        const isAdminRole = roleName === "admin" || roleName === "administrador";
                        if (isAdminRole) return "Acceso completo";
                        const permissions = ROLE_PERMISSIONS[roleName] || [];
                        return `${permissions.length} módulo${permissions.length !== 1 ? "s" : ""}`;
                      })()}
                    </Badge>
                  )}
                </h3>
              </div>
              <div className="pl-7">
                {(() => {
                  const roleName = userDetails.roleDetails?.name?.toLowerCase() || userDetails.role?.toLowerCase() || "";
                  const isAdminRole = roleName === "admin" || roleName === "administrador";

                  if (isAdminRole) {
                    return (
                      <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/10 border border-primary/20">
                        <CheckCircle2 className="h-6 w-6 text-primary flex-shrink-0" />
                        <div>
                          <p className="font-semibold text-primary text-lg">Acceso Completo</p>
                          <p className="text-sm text-muted-foreground">Este rol tiene acceso a todos los módulos del sistema</p>
                        </div>
                      </div>
                    );
                  }

                  const permissions = ROLE_PERMISSIONS[roleName] || [];

                  if (permissions.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground italic">Este rol no tiene permisos asignados</p>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {permissions.map((module) => {
                        const moduleName = MODULE_NAMES[module] || capitalizeWords(module);
                        const actions = MODULE_ACTIONS[module] || [];

                        return (
                          <div
                            key={module}
                            className="p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                              <span className="font-semibold text-sm">{moduleName}</span>
                            </div>
                            {actions.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {actions.map((action, idx) => {
                                  const Icon = action.icon;
                                  return (
                                    <Tooltip key={idx}>
                                      <TooltipTrigger asChild>
                                        <div className="flex items-center gap-1 px-2 py-1 rounded-md border border-border/30 hover:bg-background transition-colors">
                                          <Icon className="h-3 w-3 text-muted-foreground" />
                                          <span className="text-xs text-muted-foreground">{action.label}</span>
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>{action.label} en {moduleName}</p>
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
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </ModalLayout>
  );
}
