"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Shield,
  Calendar,
  Eye,
  Pencil,
  Power,
  PowerOff,
  Trash2,
} from "lucide-react";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";
import { useAuth } from "@/lib/auth-context";
import type { RoleWithCount } from "@/types/roles";

interface RolesMobileViewProps {
  roles: RoleWithCount[];
  isLoading: boolean;
  onViewDetails: (role: RoleWithCount) => void;
  onEditRole: (role: RoleWithCount) => void;
  onToggleRoleStatus: (role: RoleWithCount) => void;
  onDeleteRole: (role: RoleWithCount) => void;
}

export function RolesMobileView({
  roles,
  isLoading,
  onViewDetails,
  onEditRole,
  onToggleRoleStatus,
  onDeleteRole,
}: RolesMobileViewProps) {
  const { hasPermission } = useAuth();

  if (isLoading) {
    return (
      <div className="md:hidden space-y-3">
        <div className="rounded-md border bg-card p-6 text-center">
          <p className="text-muted-foreground">Cargando roles...</p>
        </div>
      </div>
    );
  }

  if (roles.length === 0) {
    return (
      <div className="md:hidden space-y-3">
        <div className="rounded-md border bg-card p-6 text-center">
          <p className="text-muted-foreground">No se encontraron roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="md:hidden space-y-3">
      {roles.map((role) => (
        <Card
          key={role.id}
          className="border-2 hover:shadow-md transition-shadow"
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="p-2 bg-primary/10 rounded-lg flex-shrink-0">
                  <Shield className="h-5 w-5 text-primary" />
                </div>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <span className="font-semibold text-base truncate">
                    {capitalizeWords(role.name)}
                  </span>
                  <Badge variant="outline" className="w-fit text-xs">
                    {role.userCount || 0} usuario
                    {(role.userCount || 0) !== 1 ? "s" : ""}
                  </Badge>
                </div>
              </div>
              <Badge
                variant={
                  (role.status || "active") === "active"
                    ? "default"
                    : "secondary"
                }
                className={`text-xs font-semibold flex-shrink-0 ${
                  (role.status || "active") === "active"
                    ? "bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/50 border-green-400"
                    : "bg-gray-500 hover:bg-gray-600 text-white shadow-lg shadow-gray-500/50 border-gray-400"
                }`}
              >
                {(role.status || "active") === "active"
                  ? "Activo"
                  : "Inactivo"}
              </Badge>
            </div>

            {role.description && (
              <div className="mb-3">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {capitalizeFirst(role.description)}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>
                  {new Date(role.createdAt || new Date()).toLocaleDateString("es-ES", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <div className="flex gap-1">
                {hasPermission("roles", "view") && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Ver detalles del rol"
                    onClick={() => onViewDetails(role)}
                    className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
                {hasPermission("roles", "update") && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Editar rol"
                    onClick={() => onEditRole(role)}
                    className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                {hasPermission("roles", "update") && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={(role.status || "active") === "active" ? "Desactivar rol" : "Activar rol"}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleRoleStatus(role);
                    }}
                    className={`h-8 w-8 ${
                      (role.status || "active") === "active"
                        ? "text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-900/20"
                        : "text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                    }`}
                  >
                    {(role.status || "active") === "active" ? (
                      <PowerOff className="h-4 w-4" />
                    ) : (
                      <Power className="h-4 w-4" />
                    )}
                  </Button>
                )}
                {hasPermission("roles", "delete") && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Eliminar rol"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDeleteRole(role);
                    }}
                    disabled={
                      role.name.toLowerCase() === "admin" ||
                      role.name.toLowerCase() === "administrador"
                    }
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
