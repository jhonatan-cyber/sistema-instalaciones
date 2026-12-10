"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Eye,
  Pencil,
  Power,
  PowerOff,
  Trash2,
  MoreVertical,
  DollarSign,
  Building,
} from "lucide-react";
import { capitalizeWords, capitalizeFirst, formatNumber } from "@/lib/format-utils";
import { User } from "@/lib/types";

interface UsersMobileViewProps {
  users: User[];
  isLoading: boolean;
  onViewDetails: (user: User) => void;
  onEditUser: (user: User) => void;
  onToggleUserStatus: (user: User) => void;
  onDeleteUser: (user: User) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  canViewDetails?: boolean;
}

export function UsersMobileView({
  users,
  isLoading,
  onViewDetails,
  onEditUser,
  onToggleUserStatus,
  onDeleteUser,
  canEdit = true,
  canDelete = true,
  canToggleStatus = true,
  canViewDetails = true,
}: UsersMobileViewProps) {
  if (isLoading) {
    return (
      <div className="md:hidden space-y-3">
        <div className="rounded-md border bg-card p-6 text-center">
          <p className="text-muted-foreground">Cargando usuarios...</p>
        </div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="md:hidden space-y-3">
        <div className="rounded-md border bg-card p-6 text-center">
          <p className="text-muted-foreground">No se encontraron usuarios.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="md:hidden space-y-3">
      {users.map((user) => (
        <Card key={user.id} className="border-2 hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Avatar className="h-10 w-10 border flex-shrink-0">
                  <AvatarImage src={user.image || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary font-medium">
                    {capitalizeWords(user.firstName).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-base truncate">
                      {capitalizeWords(user.firstName)} {capitalizeWords(user.lastName)}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Más acciones"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canViewDetails && (
                          <DropdownMenuItem 
                            onClick={() => onViewDetails(user)}
                            className="text-purple-600 focus:text-purple-700 focus:bg-purple-50 dark:focus:bg-purple-900/20"
                          >
                            <Eye className="h-4 w-4 mr-2 text-purple-600" />
                            Ver detalles
                          </DropdownMenuItem>
                        )}
                        {canEdit && (
                          <DropdownMenuItem 
                            onClick={() => onEditUser(user)}
                            className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                          >
                            <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                            Editar
                          </DropdownMenuItem>
                        )}
                        {canToggleStatus && (
                          <DropdownMenuItem 
                            onClick={() => onToggleUserStatus(user)}
                            className={user.status === "active" 
                              ? "text-orange-600 focus:text-orange-700 focus:bg-orange-50 dark:focus:bg-orange-900/20"
                              : "text-green-600 focus:text-green-700 focus:bg-green-50 dark:focus:bg-green-900/20"
                            }
                          >
                            {user.status === "active" ? (
                              <>
                                <PowerOff className="h-4 w-4 mr-2 text-orange-600" />
                                Desactivar
                              </>
                            ) : (
                              <>
                                <Power className="h-4 w-4 mr-2 text-green-600" />
                                Activar
                              </>
                            )}
                          </DropdownMenuItem>
                        )}
                        {canDelete && (
                          <DropdownMenuItem
                            onClick={() => onDeleteUser(user)}
                            variant="destructive"
                            className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                          >
                            <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                            Eliminar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <Badge
                    variant={user.status === "active" ? "default" : "secondary"}
                    className={`text-xs font-semibold w-fit ${
                      user.status === "active"
                        ? "bg-green-500 hover:bg-green-600 text-white"
                        : "bg-gray-500 hover:bg-gray-600 text-white"
                    }`}
                  >
                    {user.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-2 mb-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <CreditCard className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="font-mono text-muted-foreground truncate">{user.ci}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground truncate">{user.email}</span>
                </div>
              </div>
              {(user.address || user.phone) && (
                <div className="grid grid-cols-2 gap-2">
                  {user.address && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-muted-foreground truncate" title={user.address}>
                        {capitalizeFirst(user.address)}
                      </span>
                    </div>
                  )}
                  {user.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-muted-foreground truncate">{user.phone}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                  {user.role ? capitalizeWords(user.role) : "Sin rol"}
                </Badge>
                <div className="flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                  {user.payrollSettings?.baseSalary ? (
                    <span className="font-medium text-green-600 text-sm">
                      {formatNumber(user.payrollSettings.baseSalary)}
                    </span>
                  ) : (
                    <Badge variant="outline" className="text-xs text-orange-600 border-orange-200">
                      Sin sueldo
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Building className={`h-4 w-4 flex-shrink-0 ${
                  user.role?.toLowerCase() === "admin" || user.role?.toLowerCase() === "administrador" 
                    ? "text-green-600" 
                    : "text-muted-foreground"
                }`} />
                {user.role?.toLowerCase() === "admin" || user.role?.toLowerCase() === "administrador" ? (
                  <Badge variant="outline" className="text-xs text-green-600 border-green-200 bg-green-50">
                    Todas
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">
                  Sucursal: {user.branch ? user.branch.name : (user.branchId ? `Sucursal ID: ${user.branchId}` : "Sin asignar")}
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
